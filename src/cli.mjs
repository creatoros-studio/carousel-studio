#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { BRAND } from "../brand.config.mjs";
import { validateContent } from "./validate.mjs";
import { resolveContentImages } from "./image-fetcher.mjs";
import { buildHtmlFromJson, buildCaptionText } from "./html-builder.mjs";
import { renderHtmlDeck } from "./renderer.mjs";
import { launchBrowser } from "./browser.mjs";
import { pushRenderToDrive, pullAssetsFromDrive } from "./drive-sync.mjs";

function parseArgs(argv) {
  const cleaned = argv.filter((a) => a !== "--");
  const positional = [];
  const flags = {
    target: null,
    preview: false,
    htmlOut: false,
    drive: false,
    strict: true,
    scale: 1,
    outDir: path.join(BRAND.root, "output")
  };

  for (let i = 0; i < cleaned.length; i++) {
    const arg = cleaned[i];
    if (arg === "--target" || arg === "-t") {
      flags.target = cleaned[++i] || null;
    } else if (arg.startsWith("--target=")) {
      flags.target = arg.split("=")[1] || null;
    } else if (arg === "--preview" || arg === "-p") {
      flags.preview = true;
    } else if (arg === "--drive" || arg === "-d") {
      flags.drive = true;
    } else if (arg === "--html-out") {
      flags.htmlOut = true;
    } else if (arg === "--no-strict") {
      flags.strict = false;
    } else if (arg === "--scale") {
      flags.scale = Number(cleaned[++i] || 1);
    } else if (arg === "--out" || arg === "-o") {
      flags.outDir = path.resolve(cleaned[++i]);
    } else if (!arg.startsWith("-")) {
      positional.push(arg);
    }
  }

  return { positional, flags };
}

function reportDriveSync(syncRes) {
  if (syncRes.mode === "local-stream") {
    console.log(`   ✅ Yerel Drive klasörüne senkronize edildi: ${syncRes.destination}`);
    return;
  }
  console.log(`   ✅ Drive klasörü: ${syncRes.url} (${syncRes.files.length} dosya)`);
  if (syncRes.stale?.length) {
    console.warn(
      `   ⚠️ Drive'da yerelde artık olmayan eski render dosyaları var, elle silin: ${syncRes.stale.join(", ")}`
    );
  }
}

async function runCheck() {
  console.log("🔍 CreatorOS Carousel Studio ortam kontrolü...");
  const requiredFiles = [
    path.join(BRAND.root, "templates/base.css"),
    path.join(BRAND.root, "assets/avatar.png"),
    path.join(BRAND.root, "assets/fonts/BarlowCondensed-ExtraBold.ttf"),
    path.join(BRAND.root, "assets/fonts/Sora.ttf")
  ];

  for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
      throw new Error(`Eksik varlık dosyası: ${file}`);
    }
  }

  const mascotCount = fs
    .readdirSync(path.join(BRAND.root, "assets/images/kidiman"))
    .filter((f) => f.endsWith(".png")).length;

  const browser = await launchBrowser();
  const version = browser.version();
  await browser.close();

  console.log(`✅ Fontlar ve Brand Kit CSS hazır.`);
  console.log(`✅ Kıdıman maskot seti hazır (${mascotCount} PNG).`);
  console.log(`✅ Tarayıcı motoru hazır (Chromium ${version}).`);
}

async function resolveTargetFlag(targetFlag) {
  if (targetFlag) return targetFlag;

  if (process.stdin.isTTY && process.stdout.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = (
        await rl.question("❓ Hangi platform için üretilsin? (linkedin / instagram / all): ")
      )
        .trim()
        .toLowerCase();
      if (answer) return answer;
    } finally {
      rl.close();
    }
  }

  throw new Error(
    "Hedef platform belirtilmedi. Lütfen kullanıcıya hangi platform için üretileceğini sorun ve '--target linkedin' veya '--target instagram' (ikisi birden istendiyse '--target all') kullanın."
  );
}

async function runRender(inputArg, flags) {
  if (!inputArg) {
    throw new Error(
      "Kullanım: node src/cli.mjs render <content/dosya.json | content/dosya.html> --target <linkedin|instagram|all> [--preview]"
    );
  }

  const resolvedTarget = await resolveTargetFlag(flags.target);

  const inputPath = path.resolve(process.cwd(), inputArg);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Girdi dosyası bulunamadı: ${inputPath}`);
  }

  const targets =
    resolvedTarget === "all"
      ? ["linkedin", "instagram"]
      : resolvedTarget.split(",").map((s) => s.trim().toLowerCase());

  const ext = path.extname(inputPath).toLowerCase();
  let slug = path.basename(inputPath, ext).toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  let htmlByPlatform;
  let captionText = null;
  let extraRoot = path.dirname(inputPath);

  if (ext === ".json") {
    const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));
    validateContent(raw);
    slug = raw.slug;
    const resolved = await resolveContentImages(raw);
    captionText = buildCaptionText(resolved);
    htmlByPlatform = (platform) => buildHtmlFromJson(resolved, platform);

    if (flags.htmlOut) {
      for (const t of targets) {
        const debugDir = path.join(flags.outDir, slug, t);
        fs.mkdirSync(debugDir, { recursive: true });
        fs.writeFileSync(path.join(debugDir, `${slug}.html`), htmlByPlatform(t), "utf8");
      }
    }
  } else if (ext === ".html" || ext === ".htm") {
    const rawHtml = fs.readFileSync(inputPath, "utf8");
    const metaMatch = rawHtml.match(
      /<script[^>]*id=["']carousel-meta["'][^>]*>([\s\S]*?)<\/script>/i
    );
    if (metaMatch) {
      const meta = JSON.parse(metaMatch[1]);
      if (meta.slug) slug = meta.slug;
      if (meta.caption || meta.hashtags) {
        captionText = buildCaptionText({
          documentTitle: slug,
          caption: meta.caption,
          hashtags: meta.hashtags
        });
      }
    }
    htmlByPlatform = () => rawHtml;
  } else {
    throw new Error(`Desteklenmeyen dosya uzantısı (${ext}). '.json' veya '.html' kullanın.`);
  }

  console.log(`🚀 Render başlıyor: "${slug}" -> [${targets.join(", ")}]`);
  const results = await renderHtmlDeck({
    htmlByPlatform,
    slug,
    outputDir: flags.outDir,
    targets,
    exportPreviews: flags.preview,
    scale: flags.scale,
    strictOverflow: flags.strict,
    captionText,
    extraRoot
  });

  for (const [targetId, info] of Object.entries(results)) {
    console.log(`\n✅ [${targetId.toUpperCase()}] (${info.width}x${info.height}, ${info.slideCount} slayt)`);
    if (info.pdfPath) console.log(`   📄 Vektör PDF : ${info.pdfPath}`);
    if (info.pngPaths.length > 0) {
      console.log(`   🖼️ PNG Slaytlar: ${info.outputDir} (${info.pngPaths.length} adet)`);
    }
    if (info.captionPath) console.log(`   📝 Caption    : ${info.captionPath}`);
    if (info.previewPaths?.length > 0) {
      console.log(`   🔍 Kontrol PNG: ${info.previewDir} (${info.previewPaths.length} adet, çıktı/Drive dışı)`);
    }
  }

  if (flags.drive) {
    console.log(`\n☁️ Google Drive'a yükleniyor (01_Carousels/01_Ready/${slug})...`);
    reportDriveSync(await pushRenderToDrive(slug, flags.outDir));
  }
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const command = positional[0] || "help";

  if (command === "check") {
    await runCheck();
    return;
  }

  if (command === "render" || command === "generate") {
    await runRender(positional[1], flags);
    return;
  }

  if (command === "push-drive") {
    const slug = positional[1];
    if (!slug) throw new Error("Kullanım: node src/cli.mjs push-drive <slug>");
    console.log(`☁️ Google Drive'a yükleniyor (01_Carousels/01_Ready/${slug})...`);
    reportDriveSync(await pushRenderToDrive(slug, flags.outDir));
    return;
  }

  if (command === "pull-assets") {
    console.log("☁️ Marka varlıkları Google Drive (00_Brand_Assets) üzerinden kontrol ediliyor...");
    const res = await pullAssetsFromDrive();
    console.log(`✅ Tamamlandı (${res.downloaded} eksik varlık indirildi).`);
    return;
  }

  // Allow direct `node src/cli.mjs content/foo.json` shorthand
  if (command.endsWith(".json") || command.endsWith(".html")) {
    await runRender(command, flags);
    return;
  }

  console.log(`CreatorOS Carousel Studio CLI
Kullanım:
  npm run check
  npm run render -- content/ornek.json --target linkedin --preview
  npm run render -- content/ornek.json --target instagram --preview
  npm run render -- content/ai-deck.html --target all   # Her iki platform için birlikte üretim`);
}

main().catch((err) => {
  console.error(`\n❌ Hata: ${err.message}`);
  process.exit(1);
});
