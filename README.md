# Local PDF Compressor

A privacy-first, brutalist-styled PDF compression web app. Files are processed
entirely in your browser — nothing is ever uploaded to any server.

Built with vanilla JS, pdf-lib, PDF.js, and a thin PHP serverless layer for Vercel.

![License](https://img.shields.io/badge/license-MIT-black)
![PHP](https://img.shields.io/badge/PHP-8.x-black)
![Vercel](https://img.shields.io/badge/deployed-Vercel-black)

---

## ✨ Features

- **100% client-side compression** — files never leave your browser
- **Drag & drop** or click-to-select PDF files
- **Batch processing** — compress multiple PDFs at once
- **3 compression levels** — Low, Medium, High
- **Live progress bar** per file
- **Download compressed PDF** directly from browser
- **Brutalism UI** — bold, fast, no-nonsense
- **Vercel-ready** — zero-config deployment

---

## 🗂️ Project Structure

```

pdf-compressor/
├── vercel.json          \# Vercel routing \& PHP runtime config
├── composer.json        \# PHP dependencies (none required)
├── api/
│   └── index.php        \# Serverless PHP health check endpoint
└── public/
├── index.html       \# App markup
├── style.css        \# Brutalism stylesheet
└── app.js           \# Compression logic (client-side)

```

---

## ⚙️ How It Works

1. User drops or selects a PDF file in the browser
2. **PDF.js** renders each page to an HTML `<canvas>` element
3. Each canvas frame is exported as a compressed **JPEG** via the Canvas API
4. **pdf-lib** assembles all JPEG frames into a new PDF document
5. The output PDF is offered as a direct browser download
6. No file is ever sent to a server

### Compression Levels

| Level     | JPEG Quality | Render Scale | Best For                         |
| --------- | ------------ | ------------ | -------------------------------- |
| 🟢 Low    | 85%          | 1.2×         | Print-quality, minimal reduction |
| 🟡 Medium | 65%          | 1.0×         | Balanced — recommended default   |
| 🔴 High   | 40%          | 0.75×        | Maximum compression, web sharing |

> **Note:** Because compression works by rasterizing pages to JPEG, text inside
> the output PDF will not be selectable/copyable. This method works best on
> image-heavy or scanned PDFs.

---

## 🚀 Deploy to Vercel

### Option 1 — Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy from project root
vercel --prod
```

### Option 2 — Git Integration

1. Push this repo to GitHub / GitLab
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repository
4. Click **Deploy** — no configuration needed

Vercel auto-detects `vercel.json` and uses the
[vercel-community/php](https://github.com/vercel-community/php) runtime `v0.7.4`.

---

## 💻 Run Locally

### PHP Built-in Server

```bash
# From project root
php -S localhost:8000 -t public
```

Then open [http://localhost:8000](http://localhost:8000).

### Laravel Herd / Laragon

Place the `public/` folder as the document root, or symlink the project into
your `~/Herd` directory.

---

## 🛠️ Tech Stack

| Layer      | Technology                                        |
| :--------- | :------------------------------------------------ |
| Markup     | HTML5                                             |
| Styling    | Vanilla CSS (Brutalism design system)             |
| PDF Render | [PDF.js](https://mozilla.github.io/pdf.js/) v3.11 |
| PDF Write  | [pdf-lib](https://pdf-lib.js.org/) v1.17          |
| Backend    | PHP 8.x (Vercel serverless, routing only)         |
| Deployment | [Vercel](https://vercel.com)                      |

---

## 📁 API Endpoint

`GET /api/` — Returns app health status.

```json
{
  "status": "ok",
  "version": "1.0.0",
  "mode": "client-side-only",
  "message": "PDF compression runs entirely in your browser. No files are uploaded."
}
```

---

## 🔒 Privacy

- No file uploads — compression happens in `window` memory only
- No analytics, no tracking, no cookies
- No external API calls during compression
- CDN libraries (pdf-lib, PDF.js) are loaded from public CDNs on page load only

---

## ⚠️ Known Limitations

- Text in output PDF is **not selectable** (pages are rasterized to images)
- Very large PDFs (100+ pages) may be slow depending on device hardware
- Password-protected PDFs are not supported
- Output size may occasionally be larger than input for text-only PDFs
  (the app will warn you when this happens)

---

## 📄 License

MIT — free to use, modify, and deploy.
