**English** · [Türkçe](./README.tr.md)

# CreatorOS — Carousel Studio 🚀

**Kıdıman (`KIDIMAN`)** Brand Kit compliant, HTML/CSS + Playwright powered **AI-Native Carousel Engine**.

From a single content source (`.json` template or freeform `.html` design), with one command it generates:
- **LinkedIn (1080×1080, 1:1):** Selectable vector-text PDF (`<slug>.pdf`) + `caption.txt` (inspection PNGs under `--preview` are isolated in `output/.preview/` so LinkedIn output & Drive stay clean)
- **Instagram (1080×1350, 4:5):** High-resolution PNG slides (`01.png`, `02.png`...) + `caption.txt`

and runs **automatic overflow detection** on every slide using a real browser DOM engine.

---

## Setup & Check

```bash
npm install
npm run check
```

*(If Google Chrome or Microsoft Edge is installed locally, it runs directly without downloading an extra browser.)*

## Usage

```bash
# Single target (recommended workflow; prompts interactively if --target is omitted)
node src/cli.mjs render content/kidiman-kimdir-json.json --target linkedin --preview
node src/cli.mjs render content/kidiman-kimdir-json.json --target instagram

# Render a custom diagram deck in freeform AI HTML mode
node src/cli.mjs render content/josephus-dairesel-kuyruk.html --target linkedin --preview

# Generate both LinkedIn PDF and Instagram PNGs at once
node src/cli.mjs render content/kidiman-kimdir-json.json --target all --preview

# Render and upload directly to Google Drive (01_Carousels/01_Ready/<slug>)
node src/cli.mjs render content/kidiman-kimdir-html.html --target linkedin --preview --drive

# Push an existing output to Drive or pull brand assets from Drive
node src/cli.mjs push-drive kidiman-kimdir-html
node src/cli.mjs pull-assets
```

## Output Structure

```text
output/
└── <slug>/
    ├── linkedin/
    │   ├── <slug>.pdf       # 1080x1080 vector-text LinkedIn PDF
    │   └── caption.txt      # Hook + description + hashtags
    └── instagram/
        ├── 01.png ...       # 1080x1350 Instagram slides
        └── caption.txt      # Hook + description + hashtags
```

Design standards and schema reference for AI agents: [SKILL.md](./SKILL.md).

## License

The source code is released under the [MIT License](./LICENSE). The KIDIMAN brand assets (`assets/avatar.png`, `assets/images/kidiman/`) are **not** covered by it and are all rights reserved; replace them with your own. Fonts are under the SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).
