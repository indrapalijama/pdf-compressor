// ── Compression settings per level ─────────────────────────
const LEVELS = {
  low:    { imageQuality: 0.85, scale: 1.2,  desc: 'Minimal compression — best for print-quality PDFs.' },
  medium: { imageQuality: 0.65, scale: 1.0,  desc: 'Balances quality and file size — recommended for most PDFs.' },
  high:   { imageQuality: 0.40, scale: 0.75, desc: 'Aggressive compression — best for sharing/web use.' },
};

// ── State ───────────────────────────────────────────────────
let files         = [];
let selectedLevel = 'medium';

// ── DOM refs ────────────────────────────────────────────────
const dropZone    = document.getElementById('dropZone');
const fileInput   = document.getElementById('fileInput');
const fileList    = document.getElementById('fileList');
const actionRow   = document.getElementById('actionRow');
const results     = document.getElementById('results');
const compressBtn = document.getElementById('compressBtn');
const clearBtn    = document.getElementById('clearBtn');
const levelDesc   = document.getElementById('levelDesc');

// ── Drag & Drop ─────────────────────────────────────────────
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  addFiles([...e.dataTransfer.files]);
});
dropZone.addEventListener('click', e => {
  if (!e.target.classList.contains('remove-btn')) fileInput.click();
});
fileInput.addEventListener('change', () => {
  addFiles([...fileInput.files]);
  fileInput.value = '';
});

// ── Level selector ──────────────────────────────────────────
document.querySelectorAll('.level-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedLevel = btn.dataset.level;
    levelDesc.textContent = LEVELS[selectedLevel].desc;
  });
});

// ── File Management ──────────────────────────────────────────
function addFiles(newFiles) {
  const pdfs = newFiles.filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
  if (!pdfs.length) { alert('Please select PDF files only.'); return; }
  pdfs.forEach(f => {
    if (!files.find(x => x.name === f.name && x.size === f.size)) files.push(f);
  });
  renderFileList();
}

function renderFileList() {
  if (!files.length) {
    fileList.classList.add('hidden');
    actionRow.classList.add('hidden');
    return;
  }
  fileList.classList.remove('hidden');
  actionRow.classList.remove('hidden');
  fileList.innerHTML = files.map((f, i) => `
    <div class="file-item">
      <div class="file-info">
        <div class="file-name">📄 ${escHtml(f.name)}</div>
        <div class="file-size">${formatSize(f.size)}</div>
      </div>
      <button class="remove-btn" onclick="removeFile(${i})">✕</button>
    </div>
  `).join('');
}

function removeFile(index) {
  files.splice(index, 1);
  renderFileList();
}

clearBtn.addEventListener('click', () => {
  files = [];
  renderFileList();
  results.innerHTML = '';
  results.classList.add('hidden');
});

// ── Main: Compress All ───────────────────────────────────────
compressBtn.addEventListener('click', async () => {
  if (!files.length) return;
  compressBtn.disabled = true;
  compressBtn.innerHTML = '<span class="spinner"></span> Compressing…';
  results.innerHTML = '';
  results.classList.remove('hidden');

  for (const file of files) {
    await processFile(file);
  }

  compressBtn.disabled = false;
  compressBtn.innerHTML = '⚡ Compress All';
});

// ── Core Compression (Client-Side) ───────────────────────────
async function processFile(file) {
  const card = createLoadingCard(file.name);
  results.appendChild(card);
  const bar = card.querySelector('.progress-fill');

  try {
    const settings = LEVELS[selectedLevel];
    const arrayBuffer = await file.arrayBuffer();

    setProgress(bar, 10);

    // Step 1: Load with PDF.js to render pages as images
    const pdfDoc     = await pdfjsLib.getDocument({ data: arrayBuffer.slice(0) }).promise;
    const totalPages = pdfDoc.numPages;

    // Step 2: Create new PDF with pdf-lib
    const newPdf = await PDFLib.PDFDocument.create();

    for (let i = 1; i <= totalPages; i++) {
      const page    = await pdfDoc.getPage(i);
      const viewport = page.getViewport({ scale: settings.scale });

      // Render to canvas
      const canvas  = document.createElement('canvas');
      canvas.width  = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx     = canvas.getContext('2d');

      await page.render({ canvasContext: ctx, viewport }).promise;

      // Convert to JPEG (compressed)
      const imgDataUrl = canvas.toDataURL('image/jpeg', settings.imageQuality);
      const imgBase64  = imgDataUrl.split(',')[1];
      const imgBytes   = Uint8Array.from(atob(imgBase64), c => c.charCodeAt(0));

      const jpgImage   = await newPdf.embedJpg(imgBytes);
      const pdfPage    = newPdf.addPage([viewport.width, viewport.height]);
      pdfPage.drawImage(jpgImage, {
        x: 0, y: 0,
        width:  viewport.width,
        height: viewport.height,
      });

      setProgress(bar, 10 + Math.round((i / totalPages) * 80));
    }

    setProgress(bar, 95);

    // Step 3: Serialize compressed PDF
    const compressedBytes = await newPdf.save({ useObjectStreams: true });
    setProgress(bar, 100);

    const origSize       = file.size;
    const compressedSize = compressedBytes.byteLength;
    const saved          = origSize - compressedSize;
    const percent        = ((saved / origSize) * 100).toFixed(1);

    const blob       = new Blob([compressedBytes], { type: 'application/pdf' });
    const downloadUrl = URL.createObjectURL(blob);

    // Render result card
    card.classList.remove('loading');
    card.innerHTML = `
      <div class="result-header">
        <span class="result-filename">✅ ${escHtml(file.name)}</span>
        <button class="btn-download" onclick="triggerDownload('${downloadUrl}', '${escHtml(file.name.replace('.pdf',''))}')">
          ⬇ Download
        </button>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:100%"></div></div>
      <div class="result-stats">
        <div class="stat">Original: <strong>${formatSize(origSize)}</strong></div>
        <div class="stat">Compressed: <strong>${formatSize(compressedSize)}</strong></div>
        <div class="stat saved">Saved: <strong>${formatSize(Math.abs(saved))} ${saved >= 0 ? '(' + percent + '% smaller)' : '(already optimal)'}</strong></div>
        <div class="stat">Pages: <strong>${totalPages}</strong></div>
      </div>
      ${saved < 0 ? '<div class="warning-box">⚠️ The compressed file is slightly larger — this PDF may contain mostly text or vector content. Try "High" level for better results.</div>' : ''}
    `;

  } catch (err) {
    card.classList.remove('loading');
    card.classList.add('error');
    card.innerHTML = `
      <div class="result-header">
        <span class="result-filename">❌ ${escHtml(file.name)}</span>
        <span style="color:#fc8181;font-size:0.85rem">${err.message}</span>
      </div>
    `;
    console.error(err);
  }
}

// ── Helpers ──────────────────────────────────────────────────
function createLoadingCard(name) {
  const card = document.createElement('div');
  card.className = 'result-card loading';
  card.innerHTML = `
    <div class="result-header">
      <span class="result-filename">⏳ ${escHtml(name)}</span>
      <span style="color:#718096;font-size:0.85rem">Processing…</span>
    </div>
    <div class="progress-bar"><div class="progress-fill" style="width:5%"></div></div>
  `;
  return card;
}

function setProgress(bar, pct) {
  bar.style.width = pct + '%';
}

function triggerDownload(url, baseName) {
  const a    = document.createElement('a');
  a.href     = url;
  a.download = baseName + '_compressed.pdf';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function formatSize(bytes) {
  if (bytes < 1024)    return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
