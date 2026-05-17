(function () {
  const form = document.getElementById('verifyForm');
  const captchaImg = document.getElementById('captchaImg');
  const captchaBtn = document.getElementById('captchaBtn');
  const captchaInput = document.getElementById('captcha');
  const errorMsg = document.getElementById('errorMsg');
  const btnSubmit = document.getElementById('btnSubmit');
  const btnAccessibility = document.getElementById('btnAccessibility');

  function refreshCaptcha() {
    if (!captchaImg) return;
    captchaImg.src = '/api/captcha?t=' + Date.now();
    if (captchaInput) captchaInput.value = '';
  }

  if (captchaBtn) {
    captchaBtn.addEventListener('click', function () {
      refreshCaptcha();
      captchaInput && captchaInput.focus();
    });
  }

  btnAccessibility.addEventListener('click', function () {
    document.body.classList.toggle('a11y-high-contrast');
    document.body.classList.toggle('a11y-large-text');
  });

  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.hidden = false;
  }

  function hideError() {
    errorMsg.hidden = true;
    errorMsg.textContent = '';
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError();

    const verifyCode = document.getElementById('verifyCode').value.trim();
    const idNumber = document.getElementById('idNumber').value.trim();
    const captcha = captchaInput ? captchaInput.value.trim() : '';

    if (!verifyCode || !idNumber) {
      showError('请填写校验码和证件号码');
      return;
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = '查询中...';

    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ verifyCode, idNumber, captcha }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        showError(data.message || '查询失败，请稍后重试');
        refreshCaptcha();
        return;
      }

      window.location.href =
        '/viewer.html?token=' + encodeURIComponent(data.token);
    } catch (err) {
      showError('网络异常，请稍后重试');
      refreshCaptcha();
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = '查询';
    }
  });
})();
