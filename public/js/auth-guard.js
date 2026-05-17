(function () {
  window.ensureLoggedIn = async function () {
    const res = await fetch('/api/session', { credentials: 'include' });
    const data = await res.json();
    if (!data.loggedIn) {
      window.location.href = '/';
      return null;
    }
    return data.user;
  };
})();
