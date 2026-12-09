[English](./README.md) · **Türkçe**

# CreatorOS — Carousel Studio 🚀

**Kıdıman (`KIDIMAN`)** Brand Kit uyumlu, HTML/CSS + Playwright tabanlı **AI-Native Carousel Engine**.

Tek bir içerik kaynağından (`.json` şablonu veya serbest `.html` tasarımı) tek komutla:
- **LinkedIn (1080×1080, 1:1):** Seçilebilir vektör metinli PDF (`<slug>.pdf`) + `caption.txt` (`--preview` kontrol PNG'leri çıktı klasörünü ve Drive'ı kirletmemek için ayrı `output/.preview/` dizinine yazılır)
- **Instagram (1080×1350, 4:5):** Yüksek çözünürlüklü PNG slaytlar (`01.png`, `02.png`...) + `caption.txt`

üretir ve her slaytta gerçek tarayıcı DOM motoruyla **otomatik taşma (overflow) kontrolü** yapar.

---

## Kurulum & Kontrol

```bash
npm install
npm run check
```

*(Yerel Chrome veya Edge kuruluysa ekstra tarayıcı indirmeden doğrudan çalışır.)*

## Kullanım

```bash
# Tek hedef platform için üret (--target verilmezse terminalde sorar)
node src/cli.mjs render content/kidiman-kimdir-json.json --target linkedin --preview
node src/cli.mjs render content/kidiman-kimdir-json.json --target instagram

# Serbest AI HTML modunda özel diyagramlı sunum üret
node src/cli.mjs render content/josephus-dairesel-kuyruk.html --target linkedin --preview

# Hem LinkedIn PDF hem Instagram PNG'yi aynı anda üret
node src/cli.mjs render content/kidiman-kimdir-json.json --target all --preview

# Render al ve doğrudan Google Drive (01_Carousels/01_Ready/<slug>) klasörüne yükle
node src/cli.mjs render content/kidiman-kimdir-html.html --target linkedin --preview --drive

# Daha önce üretilmiş bir çıktıyı Drive'a gönder veya marka varlıklarını Drive'dan çek
node src/cli.mjs push-drive kidiman-kimdir-html
node src/cli.mjs pull-assets
```

## Çıktı Yapısı

```text
output/
└── <slug>/
    ├── linkedin/
    │   ├── <slug>.pdf       # 1080x1080 vektör metinli LinkedIn PDF
    │   └── caption.txt      # Hook + açıklama + hashtag metni
    └── instagram/
        ├── 01.png ...       # 1080x1350 Instagram slaytları
        └── caption.txt      # Hook + açıklama + hashtag metni
```

AI ajanları için tasarım standartları ve şema referansı: [SKILL.md](./SKILL.md).

## Lisans

Kaynak kod [MIT Lisansı](./LICENSE) ile yayınlanır. KIDIMAN marka varlıkları (`assets/avatar.png`, `assets/images/kidiman/`) bu lisansa **dahil değildir**, tüm hakları saklıdır; kendi projelerinizde kendi görsellerinizi kullanın. Fontlar SIL Open Font License 1.1 kapsamındadır (`assets/fonts/OFL.txt`).
