---
name: carousel-studio
description: Kıdıman (KIDIMAN) Brand Kit uyumlu AI-Native Carousel Engine. JSON veya serbest HTML dosyasından hedef platforma göre LinkedIn 1:1 vektör PDF (1080x1080) veya Instagram 4:5 PNG (1080x1350) + caption üretir.
---

# Carousel Studio — AI-Native Tasarım & Üretim Rehberi

Bu proje (`@creatoros/carousel-studio`), **Kıdıman (`KIDIMAN`)** marka kimliğiyle hem hızlı JSON tabanlı hem de sınırsız HTML/CSS tabanlı sosyal medya carousel'leri üretir.

## 1. Değişmez Marka Kuralları (Brand Kit)

- **Marka yazımı:** Yalnızca **`KIDIMAN`** (büyük harf) veya **`Kıdıman`**. Düz metinde asla `"Kidiman"` veya `"KİDİMAN"` yazılmaz. Küçük harfli `kidiman` yalnızca adreslerde (`@codewithkidiman`, `kidiman.com`) kullanılır.
  - *HTML İpucu:* Büyük harfli marka adında Türkçe `i -> İ` dönüşümünü önlemek için `<span lang="en">KIDIMAN</span>` kullan.
- **Tipografi:**
  - Başlık (Display): `Barlow Condensed ExtraBold` (`var(--font-display)`, büyük harf).
  - Gövde & Arayüz: `Sora` (`var(--font-sans)`).
  - Kod blokları: `var(--font-mono)`.
- **Renk Paleti:**
  - Primary (Electric Blue): `#2563EB` (`--primary`), Light: `#EFF6FF` (`--primary-light`)
  - Koyu Tema: `#0B0F17` (`--dark-bg`), Kart: `#141C2E` (`--dark-surface`), Kenarlık: `#1E293B`
  - Semantik Vurgular: Yeşil `#10B981` (`--green`), Kırmızı `#EF4444` (`--red`), Sarı `#F59E0B` (`--yellow`), Mor `#8B5CF6` (`--purple`), Cyan `#06B6D4` (`--cyan`).
  - *Kural:* Aynı slaytta birden fazla yardımcı rengi yarıştırma; carousel genelinde en az 3 farklı vurgu rengi kullan.
- **Maskot (`assets/images/kidiman/`):**
  - Slayt başına en fazla **1 maskot** kullan; asla gerdirme veya yeniden renklendirme.
  - Koyu arka planda (`slide--dark`) `.cover-mascot` veya `.mascot-glow` sınıfını kullan (mavi glow ile siyah hoodie'nin kaybolmasını önler).
  - LinkedIn ara slaytlarında dekoratif sticker/fotoğraf kullanma; maskotu kapakta tut.

---

## 2. Ne Zaman Hangi Mod Kullanılır?

| Mod | Girdi | Ne Zaman Seçilmeli? |
|---|---|---|
| **Mod A: JSON Şablon Modu** | `content/<slug>.json` | Standart teknik liste, rehber, hikâye veya ipucu postlarını saniyeler içinde üretmek istediğinde. Eski 30+ JSON dosyasıyla tam uyumludur. |
| **Mod B: Serbest AI HTML Modu** | `content/<slug>.html` | Özel SVG diyagramlar (veri yapıları, mimari akışlar), bento grid, özel kod karşılaştırmaları veya sıra dışı görsel kompozisyonlar gerektiğinde. |

---

## 3. Mod A — JSON Şablon Şeması

`content/<slug>.json` oluştur:

```json
{
  "slug": "ornek-konu",
  "documentTitle": "Konu Başlığı",
  "category": "MİMARİ",
  "theme": "light",
  "cover": {
    "kicker": "KIDIMAN • REHBER",
    "swipePrompt": "KAYDIR →",
    "image": {
      "src": "assets/images/kidiman/pose-laptop-desk.png",
      "width": 370
    },
    "lines": [
      [{ "text": "NEDEN BU" }],
      [{ "text": "MİMARİ DAHA", "color": "#2563EB" }],
      [{ "text": "HIZLI?" }]
    ]
  },
  "pages": [
    {
      "title": "1. Temel Prensip",
      "blocks": [
        { "type": "paragraph", "text": "Açıklama metni (`inline code` ve **kalın** destekler)." },
        {
          "type": "code",
          "language": "typescript",
          "code": "const queue = new CircularQueue(8);\nqueue.enqueue(42);"
        },
        {
          "type": "callout",
          "kicker": "KİLİT NOKTA",
          "text": "Kısa ve vurucu özet cümlesi.",
          "accent": "#10B981",
          "background": "#ECFDF5"
        }
      ]
    }
  ],
  "caption": "İlk satır kanca cümlesi.\n\nKısa değer özeti ve yorum sorusu.",
  "hashtags": ["yazilim", "frontend", "algoritma", "kidiman"]
}
```

### Desteklenen Blok Türleri
- `paragraph`: `{ "type": "paragraph", "text": "..." }`
- `heading`: `{ "type": "heading", "text": "..." }`
- `bullets`: `{ "type": "bullets", "style": "cards" | "numbered" | "plain", "items": ["Başlık: açıklama"], "accent": "#2563EB" }`
- `callout`: `{ "type": "callout", "kicker": "PRO İPUCU", "text": "...", "accent": "#2563EB" }`
- `card`: `{ "type": "card", "title": "...", "text": "...", "accent": "#10B981" }`
- `grid` (2 sütun karşılaştırma): `{ "type": "grid", "columns": [{ "title": "Yanlış", "text": "...", "accent": "#EF4444" }, { "title": "Doğru", "text": "...", "accent": "#10B981" }] }`
- `code`: `{ "type": "code", "language": "js", "code": "..." }`
- `quote`: `{ "type": "quote", "text": "...", "accent": "#F59E0B" }`
- `image`: `{ "type": "image", "query": "minimalist server rack", "caption": "...", "height": 340, "platforms": ["instagram"] }`
  - *Not:* Herhangi bir bloğa veya sayfaya `"platforms": ["instagram"]` ya da `["linkedin"]` ekleyerek platform bazlı filtreleme yapabilirsin.

---

## 4. Mod B — Serbest AI HTML Modu

`/templates/base.css` dosyasını bağlayarak `<section class="slide">` blokları yaz. Render motoru `body[data-platform="linkedin"]` (1080×1080) ve `body[data-platform="instagram"]` (1080×1350) özniteliklerini otomatik enjekte eder:

```html
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="/templates/base.css" />
</head>
<body>
  <main class="deck">
    <section class="slide slide--dark">
      <div class="slide-body">
        <!-- Özel SVG diyagramlar, Flexbox/Grid kartlar, kod pencereleri -->
      </div>
    </section>
  </main>
</body>
</html>
```

- Yalnızca tek platformda görünmesini istediğin öğelere `data-only="instagram"` veya `data-only="linkedin"` ekle.
- Motor her `.slide` üzerinde gerçek DOM taşma (`overflow`) testi yapar; taşma varsa slayt numarası ve piksel farkıyla hata verir.

---

## 5. Çalıştırma ve Doğrulama Akışı

- **Platform Seçimi Kuralı:** Kullanıcı hangi platforma paylaşacağını belirttiyse **yalnızca o platformu** üret; açıkça iki platform birden istenmedikçe aynı posttan iki ayrı çıktı oluşturma:
  - Kullanıcı **"LinkedIn"** veya **"PDF"** dediyse → yalnızca `--target linkedin` çalıştır (`output/<slug>/linkedin/` içinde sadece `<slug>.pdf` ve `caption.txt` üretilir; çıktı klasörüne veya Drive'a PNG koyulmaz).
  - Kullanıcı **"Instagram"** dediyse → yalnızca `--target instagram` çalıştır (`1080x1350` PNG slaytlar + `caption.txt`).
  - **Platform hiç belirtilmediyse** → üretim başlatmadan önce kullanıcıya **"Bu postu hangi platform için hazırlayalım? (LinkedIn / Instagram)"** diye sor.
- **LinkedIn Görsel Kontrol Kuralı:** `--target linkedin --preview` çalıştırıldığında kontrol PNG'leri çıktı klasörünü ve Drive'ı kirletmemek için ayrı `output/.preview/<slug>/linkedin/` dizinine yazılır. Ajan görsel kalite kontrolünü buradan yapar; kullanıcıya ise yalnızca final PDF ve caption sunulur.

```bash
# 1. Yalnızca belirtilen hedef platformu üret (varsayılan akış):
node src/cli.mjs render content/<slug>.html --target linkedin --preview
node src/cli.mjs render content/<slug>.html --target instagram

# 2. Yalnızca açıkça her iki platform istendiğinde birlikte üret:
node src/cli.mjs render content/<slug>.json --target all --preview

# 3. Google Drive (CreatorOS / 01_Carousels/01_Ready/<slug>) senkronizasyonu:
node src/cli.mjs render content/<slug>.html --target linkedin --preview --drive
node src/cli.mjs push-drive <slug>
node src/cli.mjs pull-assets
```

Üretimden sonra görselleri (`output/.preview/<slug>/linkedin/` veya `output/<slug>/instagram/`) görsel olarak incele; tipografi, boşluk dengesi ve satır kırılımlarını kontrol et.
