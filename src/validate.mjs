const HEX_COLOR = /^#[0-9a-f]{6}$/iu;
const SUPPORTED_BLOCKS = [
  "paragraph",
  "heading",
  "bullets",
  "callout",
  "image",
  "quote",
  "card",
  "code",
  "grid"
];

function fail(message) {
  throw new Error(`Geçersiz içerik: ${message}`);
}

function validateColor(value, label) {
  if (value !== undefined && !HEX_COLOR.test(value)) {
    fail(`${label} altı haneli HEX renk olmalı (ör. #2563EB).`);
  }
}

function validatePositiveNumber(value, label) {
  if (value !== undefined && (!Number.isFinite(value) || value <= 0)) {
    fail(`${label} pozitif sayı olmalı.`);
  }
}

function validatePlatforms(value, label) {
  if (value === undefined) return;
  if (!Array.isArray(value) || value.some((p) => !["linkedin", "instagram"].includes(p))) {
    fail(`${label} yalnızca ["linkedin"] ve/veya ["instagram"] içerebilir.`);
  }
}

export function validateContent(content) {
  if (!content || typeof content !== "object") fail("JSON kök nesnesi eksik.");
  if (!content.slug || !/^[a-z0-9-]+$/u.test(content.slug)) {
    fail("slug yalnızca küçük harf, rakam ve tire içermeli.");
  }
  if (!content.documentTitle || typeof content.documentTitle !== "string") {
    fail("documentTitle zorunlu.");
  }
  if (content.theme !== undefined && !["light", "dark"].includes(content.theme)) {
    fail("theme yalnızca 'light' veya 'dark' olabilir.");
  }

  if (!Array.isArray(content.cover?.lines) || content.cover.lines.length === 0) {
    fail("cover.lines en az bir satır içermeli.");
  }
  if (content.cover.lines.length > 7) fail("kapak en fazla 7 satır olmalı.");

  content.cover.lines.forEach((line, lineIndex) => {
    if (!Array.isArray(line) || line.length === 0) {
      fail(`cover.lines[${lineIndex}] boş.`);
    }
    line.forEach((run, runIndex) => {
      if (typeof run.text !== "string") {
        fail(`cover.lines[${lineIndex}][${runIndex}].text zorunlu.`);
      }
      validateColor(run.color, `cover.lines[${lineIndex}][${runIndex}].color`);
      validateColor(run.background, `cover.lines[${lineIndex}][${runIndex}].background`);
    });
  });

  if (content.cover.image) {
    if (!content.cover.image.src && !content.cover.image.query) {
      fail("cover.image için 'src' veya 'query' belirtilmelidir.");
    }
    validatePositiveNumber(content.cover.image.width, "cover.image.width");
    validatePositiveNumber(content.cover.image.height, "cover.image.height");
  }

  if (!Array.isArray(content.pages) || content.pages.length === 0) {
    fail("pages en az bir ara sayfa içermeli.");
  }
  if (content.pages.length > 10) {
    fail("en fazla 10 ara sayfa destekleniyor.");
  }

  content.pages.forEach((page, pageIndex) => {
    if (!page.title || typeof page.title !== "string") {
      fail(`pages[${pageIndex}].title zorunlu.`);
    }
    validatePlatforms(page.platforms, `pages[${pageIndex}].platforms`);
    if (!Array.isArray(page.blocks) || page.blocks.length === 0) {
      fail(`pages[${pageIndex}].blocks boş olamaz.`);
    }

    page.blocks.forEach((block, blockIndex) => {
      const prefix = `pages[${pageIndex}].blocks[${blockIndex}]`;
      if (!SUPPORTED_BLOCKS.includes(block.type)) {
        fail(`${prefix}.type desteklenmiyor (${block.type}).`);
      }
      validatePlatforms(block.platforms, `${prefix}.platforms`);

      if (block.type === "bullets") {
        if (!Array.isArray(block.items) || block.items.length === 0) {
          fail(`${prefix}.items zorunlu.`);
        }
      } else if (block.type === "image") {
        if (!block.src && !block.query) {
          fail(`${prefix} için 'src' veya 'query' zorunludur.`);
        }
        validatePositiveNumber(block.width, `${prefix}.width`);
        validatePositiveNumber(block.height, `${prefix}.height`);
      } else if (block.type === "code") {
        if (typeof block.code !== "string" || !block.code.trim()) {
          fail(`${prefix}.code zorunlu.`);
        }
      } else if (block.type === "grid") {
        if (!Array.isArray(block.columns) || block.columns.length !== 2) {
          fail(`${prefix}.columns tam olarak 2 kart içermelidir.`);
        }
      } else if (typeof block.text !== "string" || !block.text.trim()) {
        fail(`${prefix}.text zorunlu.`);
      }

      validateColor(block.color, `${prefix}.color`);
      validateColor(block.background, `${prefix}.background`);
      validateColor(block.accent, `${prefix}.accent`);
      validateColor(block.border, `${prefix}.border`);
      validateColor(block.cardBackground, `${prefix}.cardBackground`);
      validateColor(block.cardBorder, `${prefix}.cardBorder`);
    });
  });

  return content;
}
