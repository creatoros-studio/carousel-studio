import { BRAND } from "../brand.config.mjs";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Protects KIDIMAN brand spelling under Turkish uppercase rules ("Kidiman" -> "KIDIMAN", never "KİDİMAN")
 */
function trUpper(str = "") {
  return String(str)
    .replace(/kidiman/giu, "KIDIMAN")
    .replace(/kıdıman/giu, "KIDIMAN")
    .toLocaleUpperCase("tr-TR")
    .replace(/KİDİMAN/gu, "KIDIMAN");
}

/**
 * Supports lightweight inline markdown (`**bold**` and `` `code` ``) + auto-bolding "Label: text" in bullets
 */
function formatInline(rawText = "", { autoBoldColon = false } = {}) {
  let escaped = escapeHtml(rawText);

  if (autoBoldColon && !escaped.includes("**")) {
    const colonIdx = escaped.indexOf(":");
    if (colonIdx > 0 && colonIdx <= 28) {
      escaped = `<strong>${escaped.slice(0, colonIdx + 1)}</strong>${escaped.slice(colonIdx + 1)}`;
    }
  }

  escaped = escaped.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  escaped = escaped.replace(/`([^`]+)`/g, '<code lang="en">$1</code>');
  escaped = escaped.replace(/\n/g, "<br />");
  return escaped;
}

const VERIFIED_SVG = `<svg class="verified-badge" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="10" fill="#2563EB"/>
  <path d="M8 12.3L10.7 15L16.2 9.5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const INSTAGRAM_ICON_SVG = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
</svg>`;

function renderHeader(platform, { pageIndex, totalPages, category }) {
  if (platform === "linkedin") {
    return `
      <header class="li-header">
        <div class="li-brand">
          <img class="li-avatar" src="${BRAND.assets.avatar}" alt="KIDIMAN" />
          <span class="li-wordmark" lang="en">${BRAND.identity.name}<span class="li-wordmark-dot"></span></span>
        </div>
        ${
          category
            ? `<span class="category-pill">${escapeHtml(trUpper(category))}</span>`
            : ""
        }
      </header>
    `;
  }

  const tracker =
    pageIndex > 1 && totalPages
      ? `<span class="slide-tracker">${String(pageIndex).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}</span>`
      : "";

  return `
    <header class="ig-header">
      <div class="ig-brand">
        <img class="ig-avatar" src="${BRAND.assets.avatar}" alt="KIDIMAN" />
        <div class="ig-meta">
          <div class="ig-name-row">
            <span class="ig-name" lang="en">${BRAND.identity.name}</span>
            ${VERIFIED_SVG}
            ${category ? `<span class="category-pill">${escapeHtml(trUpper(category))}</span>` : ""}
          </div>
          <span class="ig-handle" lang="en">${BRAND.identity.instagramHandle}</span>
        </div>
      </div>
      ${tracker}
    </header>
  `;
}

function renderFooter(platform, { pageIndex, totalPages, isLast = false, swipePrompt, kicker }) {
  if (platform === "linkedin") {
    const rightText =
      pageIndex === 1 && kicker
        ? `<span style="color:var(--primary);font-weight:700;letter-spacing:0.6px;">${escapeHtml(trUpper(kicker))}</span>`
        : pageIndex > 1
          ? `<span>${String(pageIndex).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}</span>`
          : "";
    return `
      <footer class="slide-footer">
        <span></span>
        ${rightText}
      </footer>
    `;
  }

  return `
    <footer class="slide-footer">
      <span lang="en">${BRAND.identity.instagramHandle}</span>
      ${
        !isLast
          ? `<span class="swipe-cta">${escapeHtml(swipePrompt || "Kaydır →")}</span>`
          : `<span>${String(totalPages).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}</span>`
      }
    </footer>
  `;
}

function renderCoverSlide(content, platform, totalPages) {
  const cover = content.cover;
  const themeClass = (cover.theme || content.theme) === "dark" ? "slide--dark" : "";
  const category = content.category || cover.category || "";
  const kicker = cover.kicker || category;

  const isMascot =
    cover.image?.src && cover.image.src.includes("/assets/images/kidiman/");
  const hasPhoto = cover.image?.src && !isMascot;

  const linesHtml = cover.lines
    .map((line) => {
      const runs = line
        .map((run) => {
          const styles = [];
          if (run.color) styles.push(`color:${run.color}`);
          if (run.background) styles.push(`background:${run.background}`);
          const cls = run.background ? ' class="cover-highlight"' : "";
          const styleAttr = styles.length ? ` style="${styles.join(";")}"` : "";
          return `<span${cls}${styleAttr}>${escapeHtml(trUpper(run.text))}</span>`;
        })
        .join(" ");
      return `<span class="cover-line">${runs}</span>`;
    })
    .join("\n");

  const mascotWidthStyle = cover.image?.width ? ` style="width:${cover.image.width}px;"` : "";
  const photoHeightStyle = cover.image?.height ? ` style="height:${cover.image.height}px;"` : "";

  return `
    <section class="slide ${themeClass}" data-slide="1">
      ${renderHeader(platform, { pageIndex: 1, totalPages, category: platform === "instagram" ? category : "" })}
      <div class="cover-wrap">
        ${platform === "instagram" && kicker ? `<div class="cover-kicker">${escapeHtml(trUpper(kicker))}</div>` : ""}
        <h1 class="cover-headline ${isMascot ? "cover-headline--with-mascot" : ""}">
          ${linesHtml}
        </h1>
        ${
          hasPhoto && (platform === "instagram" || cover.image.platforms?.includes("linkedin"))
            ? `<div class="cover-photo"${photoHeightStyle}><img src="${escapeHtml(cover.image.src)}" alt="" /></div>`
            : ""
        }
        ${
          isMascot
            ? `<img class="cover-mascot" src="${escapeHtml(cover.image.src)}" alt="Kıdıman"${mascotWidthStyle} />`
            : ""
        }
      </div>
      ${renderFooter(platform, {
        pageIndex: 1,
        totalPages,
        swipePrompt: cover.swipePrompt || "KAYDIR →",
        kicker
      })}
    </section>
  `;
}

function renderBlock(block, platform) {
  if (block.platforms && !block.platforms.includes(platform)) {
    return "";
  }

  // Brand rule: On LinkedIn content slides, skip decorative mascot/photo images unless explicitly forced with platforms: ["linkedin"]
  if (block.type === "image" && platform === "linkedin" && !block.platforms?.includes("linkedin")) {
    return "";
  }

  if (block.type === "paragraph") {
    const style = block.fontSize ? ` style="font-size:${Math.min(block.fontSize, 32)}px;"` : "";
    return `<p class="block-paragraph"${style}>${formatInline(block.text)}</p>`;
  }

  if (block.type === "heading") {
    const style = block.color ? ` style="color:${block.color};"` : "";
    return `<h3 class="block-heading"${style}>${formatInline(block.text)}</h3>`;
  }

  if (block.type === "bullets") {
    const styleType = block.style || "plain";
    const accent = block.accent || BRAND.colors.primary;
    const items = block.items
      .map((item, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        if (styleType === "cards") {
          const cardStyles = [`--accent:${accent}`];
          if (block.cardBackground) cardStyles.push(`background:${block.cardBackground}`);
          if (block.cardBorder) cardStyles.push(`border-color:${block.cardBorder}`);
          return `
            <li class="bullet-item bullet-item--card" style="${cardStyles.join(";")}">
              <span class="bullet-badge">${num}</span>
              <span class="bullet-text">${formatInline(item, { autoBoldColon: true })}</span>
            </li>
          `;
        }
        if (styleType === "numbered") {
          return `
            <li class="bullet-item" style="--accent:${accent}">
              <span class="bullet-badge">${num}</span>
              <span class="bullet-text">${formatInline(item, { autoBoldColon: true })}</span>
            </li>
          `;
        }
        return `
          <li class="bullet-item" style="--accent:${accent}">
            <span class="bullet-dot"></span>
            <span class="bullet-text">${formatInline(item, { autoBoldColon: true })}</span>
          </li>
        `;
      })
      .join("\n");
    return `<ul class="bullet-list">${items}</ul>`;
  }

  if (block.type === "callout") {
    const accent = block.accent || BRAND.colors.primary;
    const styles = [`--accent:${accent}`];
    if (block.background) styles.push(`--callout-bg:${block.background}`);
    if (block.border) styles.push(`--callout-border:${block.border}`);
    return `
      <div class="block-callout" style="${styles.join(";")}">
        ${block.kicker ? `<div class="callout-kicker">${escapeHtml(trUpper(block.kicker))}</div>` : ""}
        <div class="callout-text">${formatInline(block.text)}</div>
      </div>
    `;
  }

  if (block.type === "card") {
    const accent = block.accent || BRAND.colors.primary;
    const styles = [`--accent:${accent}`];
    if (block.background) styles.push(`--card-bg:${block.background}`);
    if (block.border) styles.push(`--card-border:${block.border}`);
    return `
      <div class="block-card" style="${styles.join(";")}">
        ${block.title ? `<div class="card-title">${formatInline(block.title)}</div>` : ""}
        <div class="card-text">${formatInline(block.text)}</div>
      </div>
    `;
  }

  if (block.type === "quote") {
    const accent = block.accent || BRAND.colors.primary;
    return `
      <blockquote class="block-quote" style="--accent:${accent}">
        “${formatInline(block.text)}”
      </blockquote>
    `;
  }

  if (block.type === "code") {
    return `
      <div class="block-code">
        <div class="code-bar">
          <div class="code-dots"><span></span><span></span><span></span></div>
          <span class="code-lang" lang="en">${escapeHtml(block.language || block.title || "CODE")}</span>
        </div>
        <pre class="code-pre" lang="en"><code>${escapeHtml(block.code)}</code></pre>
      </div>
    `;
  }

  if (block.type === "grid") {
    const cols = block.columns
      .map((col) => {
        const accent = col.accent || BRAND.colors.primary;
        const styles = [`--accent:${accent}`];
        if (col.background) styles.push(`--card-bg:${col.background}`);
        if (col.border) styles.push(`--card-border:${col.border}`);
        return `
          <div class="block-card" style="${styles.join(";")}">
            ${col.title ? `<div class="card-title">${formatInline(col.title)}</div>` : ""}
            <div class="card-text">${formatInline(col.text)}</div>
          </div>
        `;
      })
      .join("\n");
    return `<div class="block-grid">${cols}</div>`;
  }

  if (block.type === "image") {
    const h = block.height || 360;
    return `
      <figure class="block-image">
        <div class="block-image-frame" style="height:${h}px;">
          <img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.caption || "")}" />
        </div>
        ${block.caption ? `<figcaption class="block-image-caption">${escapeHtml(block.caption)}</figcaption>` : ""}
      </figure>
    `;
  }

  return "";
}

function renderClosingSlide(content, platform, totalPages) {
  if (platform === "linkedin") {
    const igHandle = content.instagramHandle || BRAND.identity.instagramHandle;
    return `
      <section class="slide slide--dark" data-slide="${totalPages}">
        <div class="li-cta-wrap">
          <div class="li-cta-top">
            <div class="li-cta-wordmark" lang="en">${BRAND.identity.name}</div>
            <div class="li-cta-bar"></div>
          </div>
          <div class="li-cta-avatar-ring">
            <img src="${BRAND.assets.avatar}" alt="KIDIMAN" />
          </div>
          <div class="li-cta-bottom">
            <div class="li-cta-pill" lang="en">
              ${INSTAGRAM_ICON_SVG}
              <span>${escapeHtml(igHandle)}</span>
            </div>
            <p class="li-cta-sub">Faydalı bulduysan profilimden diğer içeriklere de göz atabilirsin.</p>
          </div>
        </div>
      </section>
    `;
  }

  const actions = [
    { num: "01", title: "KAYDET", desc: "İhtiyacın olduğunda dönüp bakmak için kaydet.", accent: BRAND.colors.primary },
    { num: "02", title: "PAYLAŞ", desc: "Faydalı olacağını düşündüğün arkadaşına gönder.", accent: BRAND.colors.green },
    { num: "03", title: "YORUM YAP", desc: "Deneyimlerini ve düşüncelerini yorumlarda belirt.", accent: BRAND.colors.yellow },
    { num: "04", title: "TAKİP ET", desc: `${BRAND.identity.instagramHandle} ile yazılım, gömülü sistemler ve otomasyon içerikleri.`, accent: BRAND.colors.purple }
  ];

  return `
    <section class="slide" data-slide="${totalPages}">
      ${renderHeader("instagram", { pageIndex: totalPages, totalPages, category: "ÖZET" })}
      <div class="ig-cta-wrap">
        <img class="ig-cta-avatar" src="${BRAND.assets.avatar}" alt="KIDIMAN" />
        <div class="ig-cta-brand" lang="en">${BRAND.identity.name}</div>
        <div class="ig-cta-handle" lang="en">${BRAND.identity.instagramHandle}</div>
        <h2 class="ig-cta-heading">Bu Rehberi Faydalı Bulduysan:</h2>
        <div class="ig-cta-actions">
          ${actions
            .map(
              (a) => `
            <div class="ig-action-card" style="--accent:${a.accent}">
              <span class="ig-action-num">${a.num}</span>
              <div>
                <div class="ig-action-title">${a.title}</div>
                <div class="ig-action-desc">${escapeHtml(a.desc)}</div>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
        <div class="ig-cta-banner" lang="en">DAHA FAZLASI İÇİN • ${BRAND.identity.instagramHandle.toUpperCase()}</div>
      </div>
      ${renderFooter("instagram", { pageIndex: totalPages, totalPages, isLast: true })}
    </section>
  `;
}

export function buildHtmlFromJson(content, platform = "linkedin") {
  const activePages = content.pages.filter(
    (p) => !p.platforms || p.platforms.includes(platform)
  );
  const totalPages = activePages.length + 2;
  const defaultCategory = content.category || content.cover?.category || "";

  const contentSlidesHtml = activePages
    .map((page, idx) => {
      const pageIndex = idx + 2;
      const themeClass = (page.theme || content.theme) === "dark" ? "slide--dark" : "";
      const blocksHtml = page.blocks
        .map((b) => renderBlock(b, platform))
        .filter(Boolean)
        .join("\n");

      return `
        <section class="slide ${themeClass}" data-slide="${pageIndex}">
          ${renderHeader(platform, {
            pageIndex,
            totalPages,
            category: page.category || defaultCategory
          })}
          <div class="slide-body">
            <h2 class="page-title">${formatInline(page.title)}</h2>
            <div class="blocks">
              ${blocksHtml}
            </div>
          </div>
          ${renderFooter(platform, {
            pageIndex,
            totalPages,
            swipePrompt: page.swipePrompt || "Kaydır →"
          })}
        </section>
      `;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(content.documentTitle)}</title>
  <link rel="stylesheet" href="/templates/base.css" />
</head>
<body data-platform="${platform}">
  <main class="deck">
    ${renderCoverSlide(content, platform, totalPages)}
    ${contentSlidesHtml}
    ${renderClosingSlide(content, platform, totalPages)}
  </main>
</body>
</html>`;
}

export function buildCaptionText(content) {
  const parts = [];
  if (content.caption) {
    parts.push(content.caption.trim());
  } else {
    parts.push(`${content.documentTitle}\n\nKaydetmeyi ve düşüncelerini yorumlarda paylaşmayı unutma.`);
  }
  if (Array.isArray(content.hashtags) && content.hashtags.length > 0) {
    const tags = content.hashtags
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
      .join(" ");
    parts.push(tags);
  }
  return parts.join("\n\n") + "\n";
}
