import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { BRAND } from "../brand.config.mjs";

const CACHE_DIR = BRAND.assets.cacheDir;

const WATERMARKED_DOMAINS = [
  "dreamstime.com",
  "shutterstock.com",
  "gettyimages.com",
  "istockphoto.com",
  "alamy.com",
  "123rf.com",
  "depositphotos.com",
  "stockcake.com"
];

const CURATED_TECH_PHOTOS = [
  "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=85",
  "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=85",
  "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&q=85",
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=85",
  "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1200&q=85",
  "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=85",
  "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=1200&q=85",
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=85"
];

function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function getCachePath(key, ext = ".jpg") {
  const hash = crypto.createHash("md5").update(key).digest("hex");
  return path.join(CACHE_DIR, `${hash}${ext}`);
}

function isWatermarked(url) {
  return WATERMARKED_DOMAINS.some((domain) => url.toLowerCase().includes(domain));
}

export async function downloadImageToCache(url) {
  ensureCacheDir();
  const cachePath = getCachePath(url);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 1000) {
    return cachePath;
  }

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
    }
  });
  if (!response.ok) {
    throw new Error(`Görsel indirilemedi (${response.status}): ${url}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(cachePath, buffer);
  return cachePath;
}

export async function searchAndDownloadImage(query) {
  ensureCacheDir();
  const cleanQuery = query.trim();
  const cachePath = getCachePath(`search_${cleanQuery.toLowerCase()}`);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 1000) {
    return cachePath;
  }

  try {
    const tokenRes = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(cleanQuery + " wallpaper hd")}&iax=images&ia=images`,
      { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" } }
    );
    const html = await tokenRes.text();
    const match = html.match(/vqd=([\d-]+)/) || html.match(/vqd="([^"]+)"/);
    if (match) {
      const vqd = match[1];
      const imgRes = await fetch(
        `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(cleanQuery + " wallpaper hd")}&vqd=${vqd}&f=,,,&p=1`,
        { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" } }
      );
      if (imgRes.ok) {
        const data = await imgRes.json();
        const results = (data.results || []).filter((item) => item.image && !isWatermarked(item.image));
        for (const item of results) {
          if (item.image.startsWith("http://") || item.image.startsWith("https://")) {
            try {
              const downloaded = await downloadImageToCache(item.image);
              fs.copyFileSync(downloaded, cachePath);
              return cachePath;
            } catch {
              continue;
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn(`[Görsel] Web arama uyarısı: ${err.message}`);
  }

  const hashIdx =
    Math.abs(crypto.createHash("md5").update(cleanQuery).digest().readInt32BE(0)) %
    CURATED_TECH_PHOTOS.length;
  const downloaded = await downloadImageToCache(CURATED_TECH_PHOTOS[hashIdx]);
  fs.copyFileSync(downloaded, cachePath);
  return cachePath;
}

function toWebPath(localPath) {
  return "/" + path.relative(BRAND.root, localPath).replace(/\\/g, "/");
}

export async function resolveContentImages(rawContent) {
  const content = structuredClone(rawContent);

  async function resolveImgObj(img, label) {
    if (!img) return;
    if (img.query && !img.src) {
      console.log(`[Görsel] ${label} için aranıyor: "${img.query}"...`);
      const localPath = await searchAndDownloadImage(img.query);
      img.src = toWebPath(localPath);
    } else if (img.src && (img.src.startsWith("http://") || img.src.startsWith("https://"))) {
      console.log(`[Görsel] ${label} indiriliyor: ${img.src}...`);
      const localPath = await downloadImageToCache(img.src);
      img.src = toWebPath(localPath);
    } else if (img.src && !img.src.startsWith("/")) {
      img.src = "/" + img.src.replace(/\\/g, "/");
    }
  }

  await resolveImgObj(content.cover?.image, "Kapak");

  if (Array.isArray(content.pages)) {
    for (let i = 0; i < content.pages.length; i++) {
      const blocks = content.pages[i].blocks || [];
      for (const block of blocks) {
        if (block.type === "image") {
          await resolveImgObj(block, `Sayfa ${i + 2}`);
        }
      }
    }
  }

  return content;
}
