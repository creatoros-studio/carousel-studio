import fs from "node:fs";
import path from "node:path";
import { BRAND } from "../brand.config.mjs";
import { launchBrowser, startAssetServer } from "./browser.mjs";

/**
 * Inspects every visible `.slide` for content overflow in real browser layout.
 */
async function checkSlideOverflows(page) {
  return page.evaluate(() => {
    const slides = Array.from(document.querySelectorAll(".slide")).filter(
      (el) => getComputedStyle(el).display !== "none"
    );

    const issues = [];
    slides.forEach((slide, idx) => {
      const slideNum = idx + 1;
      const slideRect = slide.getBoundingClientRect();

      // 1. Check .slide-body vertical overflow
      const body = slide.querySelector(".slide-body");
      if (body && body.scrollHeight > body.clientHeight + 4) {
        issues.push({
          slide: slideNum,
          overflowPx: Math.round(body.scrollHeight - body.clientHeight),
          reason: ".slide-body içeriği güvenli alanı aşıyor"
        });
        return;
      }

      // 2. Check overall slide scrollHeight
      if (slide.scrollHeight > slide.clientHeight + 4) {
        issues.push({
          slide: slideNum,
          overflowPx: Math.round(slide.scrollHeight - slide.clientHeight),
          reason: ".slide yüksekliği taşıyor"
        });
        return;
      }

      // 3. Check if any block inside .blocks extends below .slide-body bottom
      if (body) {
        const bodyRect = body.getBoundingClientRect();
        const children = Array.from(body.children);
        for (const child of children) {
          const rect = child.getBoundingClientRect();
          if (rect.bottom > bodyRect.bottom + 6) {
            issues.push({
              slide: slideNum,
              overflowPx: Math.round(rect.bottom - bodyRect.bottom),
              reason: "Alt blok güvenli içerik sınırını aşıyor"
            });
            break;
          }
          if (rect.right > slideRect.right + 4) {
            issues.push({
              slide: slideNum,
              overflowPx: Math.round(rect.right - slideRect.right),
              reason: "Yatay taşma tespit edildi"
            });
            break;
          }
        }
      }
    });

    return { slideCount: slides.length, issues };
  });
}

/**
 * Reports images that failed to load (404, bad path, non-image response) and web fonts that errored.
 * Without this, a typo in a mascot path silently renders an empty frame.
 */
async function findBrokenAssets(page) {
  return page.evaluate(() => {
    const problems = [];
    for (const img of Array.from(document.images)) {
      const src = img.getAttribute("src");
      if (src && img.complete && img.naturalWidth === 0) {
        problems.push(`görsel yüklenemedi: ${src}`);
      }
    }
    for (const face of document.fonts) {
      if (face.status === "error") {
        problems.push(`font yüklenemedi: ${face.family} (${face.weight})`);
      }
    }
    return problems;
  });
}

/**
 * Removes slide PNGs, PDFs and caption files left over from an earlier render of the same slug,
 * so a deck that shrank from 8 to 6 slides doesn't keep (and upload) stale 07.png / 08.png.
 * Debug HTML written by --html-out is kept.
 */
function clearPreviousRender(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (/^\d+\.png$/i.test(name) || /\.pdf$/i.test(name) || name === "caption.txt") {
      fs.rmSync(path.join(dir, name), { force: true });
    }
  }
}

/**
 * Renders HTML slides for one or more target platforms (`linkedin`, `instagram`).
 */
export async function renderHtmlDeck({
  htmlByPlatform,
  slug,
  outputDir = path.join(BRAND.root, "output"),
  targets = ["linkedin", "instagram"],
  exportPreviews = false,
  exportPdfOverride,
  exportPngOverride,
  scale = 1,
  strictOverflow = true,
  captionText = null,
  extraRoot = BRAND.root
}) {
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await launchBrowser();
  const results = {};

  try {
    for (const targetId of targets) {
      const preset = BRAND.platforms[targetId];
      if (!preset) {
        throw new Error(`Bilinmeyen hedef platform: ${targetId}`);
      }

      const html = typeof htmlByPlatform === "function"
        ? htmlByPlatform(targetId)
        : (htmlByPlatform[targetId] || htmlByPlatform.default);

      const server = await startAssetServer({ html, extraRoot });

      try {
        const context = await browser.newContext({
          viewport: { width: preset.width, height: preset.height },
          deviceScaleFactor: scale
        });
        const page = await context.newPage();

        await page.goto(`${server.baseUrl}/__render.html`, { waitUntil: "networkidle" });

        // Ensure body carries platform attribute + exact @page size for vector PDF
        await page.evaluate(
          ({ id, w, h }) => {
            document.body.setAttribute("data-platform", id);
            let style = document.getElementById("__page-size-rule");
            if (!style) {
              style = document.createElement("style");
              style.id = "__page-size-rule";
              document.head.appendChild(style);
            }
            style.textContent = `@page { size: ${w}px ${h}px; margin: 0; }`;
          },
          { id: targetId, w: preset.width, h: preset.height }
        );

        // Wait for web fonts & images
        await page.evaluate(async () => {
          await document.fonts.ready;
          const imgs = Array.from(document.images);
          await Promise.all(
            imgs.map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((res) => {
                    img.addEventListener("load", res, { once: true });
                    img.addEventListener("error", res, { once: true });
                  })
            )
          );
        });

        const assetIssues = await findBrokenAssets(page);
        if (assetIssues.length > 0) {
          const msg = assetIssues.join("; ");
          if (strictOverflow) {
            throw new Error(`[${targetId}] Yüklenemeyen varlık — ${msg}`);
          }
          console.warn(`⚠️ [${targetId}] Uyarı: ${msg}`);
        }

        const { slideCount, issues } = await checkSlideOverflows(page);
        if (slideCount === 0) {
          throw new Error(`[${targetId}] Hiç '.slide' elementi bulunamadı.`);
        }

        if (issues.length > 0) {
          const msg = issues
            .map((i) => `Slayt ${i.slide}: ${i.reason} (+${i.overflowPx}px)`)
            .join("; ");
          if (strictOverflow) {
            throw new Error(`[${targetId}] İçerik taşması tespit edildi — ${msg}`);
          } else {
            console.warn(`⚠️ [${targetId}] Uyarı: ${msg}`);
          }
        }

        const targetOutDir = path.join(outputDir, slug, targetId);
        fs.mkdirSync(targetOutDir, { recursive: true });
        clearPreviousRender(targetOutDir);

        const shouldPdf = exportPdfOverride ?? preset.exportPdf;
        const shouldDeliverablePng = exportPngOverride ?? preset.exportPng;
        const shouldPreviewOnlyPng = !shouldDeliverablePng && exportPreviews;

        let pdfPath = null;
        const pngPaths = [];
        const previewPaths = [];
        let previewDir = null;

        if (shouldPdf) {
          pdfPath = path.join(targetOutDir, `${slug}.pdf`);
          await page.pdf({
            path: pdfPath,
            width: `${preset.width}px`,
            height: `${preset.height}px`,
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: "0px", right: "0px", bottom: "0px", left: "0px" }
          });
        }

        if (shouldDeliverablePng || shouldPreviewOnlyPng) {
          const pngDestDir = shouldDeliverablePng
            ? targetOutDir
            : path.join(outputDir, ".preview", slug, targetId);

          if (shouldPreviewOnlyPng) {
            previewDir = pngDestDir;
            fs.mkdirSync(previewDir, { recursive: true });
            clearPreviousRender(previewDir);
          }

          const slideLocators = page.locator(".slide:visible");
          const count = await slideLocators.count();
          for (let i = 0; i < count; i++) {
            const fileName = `${String(i + 1).padStart(2, "0")}.png`;
            const filePath = path.join(pngDestDir, fileName);
            await slideLocators.nth(i).screenshot({
              path: filePath,
              type: "png"
            });
            if (shouldDeliverablePng) {
              pngPaths.push(filePath);
            } else {
              previewPaths.push(filePath);
            }
          }
        }

        let captionPath = null;
        if (captionText) {
          captionPath = path.join(targetOutDir, "caption.txt");
          fs.writeFileSync(captionPath, captionText, "utf8");
        }

        results[targetId] = {
          platform: targetId,
          width: preset.width,
          height: preset.height,
          slideCount,
          outputDir: targetOutDir,
          pdfPath,
          pngPaths,
          previewDir,
          previewPaths,
          captionPath,
          overflowIssues: issues
        };

        await context.close();
      } finally {
        await server.close();
      }
    }
  } finally {
    await browser.close();
  }

  return results;
}
