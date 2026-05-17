(function () {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');

  if (!token) {
    window.location.href = '/';
    return;
  }

  const pdfUrl = '/api/report/' + encodeURIComponent(token);
  const downloadUrl = '/api/download/' + encodeURIComponent(token);

  const pdfFrame = document.getElementById('pdfFrame');
  const btnDownload = document.getElementById('btnDownload');
  const downloadDialog = document.getElementById('downloadDialog');
  const btnCancelDownload = document.getElementById('btnCancelDownload');
  const btnConfirmDownload = document.getElementById('btnConfirmDownload');
  const btnEditName = document.getElementById('btnEditName');
  const fileNameEl = document.getElementById('fileName');
  const fileSizeEl = document.getElementById('fileSize');

  pdfFrame.src = pdfUrl;

  let fileName = 'report.pdf';

  async function fetchFileSize() {
    try {
      const res = await fetch(downloadUrl, { method: 'HEAD', credentials: 'include' });
      const len = res.headers.get('content-length');
      if (len) {
        fileSizeEl.textContent = (parseInt(len, 10) / 1024).toFixed(1) + ' KB';
      }
    } catch (_) {}
  }

  pdfFrame.addEventListener('load', function () {
    const thumb = document.getElementById('thumbCanvas');
    if (thumb && thumb.getContext) {
      const ctx = thumb.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, thumb.width, thumb.height);
      ctx.fillStyle = '#333';
      ctx.font = '10px sans-serif';
      ctx.fillText('PDF', 28, 55);
    }
  });

  btnDownload.addEventListener('click', function () {
    fileNameEl.textContent = fileName;
    fetchFileSize();
    if (typeof downloadDialog.showModal === 'function') {
      downloadDialog.showModal();
    } else {
      triggerDownload();
    }
  });

  btnCancelDownload.addEventListener('click', function () {
    downloadDialog.close();
  });

  btnConfirmDownload.addEventListener('click', function () {
    downloadDialog.close();
    triggerDownload();
  });

  btnEditName.addEventListener('click', function () {
    const base = fileName.replace(/\.pdf$/i, '');
    const next = prompt('请输入文件名', base);
    if (next && next.trim()) {
      fileName = next.trim().endsWith('.pdf') ? next.trim() : next.trim() + '.pdf';
      fileNameEl.textContent = fileName;
    }
  });

  function triggerDownload() {
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  document.getElementById('btnMenu').addEventListener('click', function () {
    if (confirm('返回验证首页？')) {
      window.location.href = '/';
    }
  });
})();
