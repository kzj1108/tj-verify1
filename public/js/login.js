(function () {
  const form = document.getElementById('loginForm');
  const errorEl = document.getElementById('loginError');
  const btnLogin = document.getElementById('btnLogin');

  fetch('/api/session', { credentials: 'include' })
    .then((r) => r.json())
    .then((data) => {
      if (data.loggedIn) {
        window.location.href = '/verify.html';
      }
    })
    .catch(function () {});

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    errorEl.hidden = true;

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (!username || !password) {
      showError('请输入账号和密码');
      return;
    }

    btnLogin.disabled = true;
    btnLogin.textContent = '登录中...';

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        showError(data.message || '登录失败');
        return;
      }

      window.location.href = '/verify.html';
    } catch (_) {
      showError('网络异常，请稍后重试');
    } finally {
      btnLogin.disabled = false;
      btnLogin.textContent = '登录';
    }
  });
})();
