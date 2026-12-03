  (function () {
    var backdrop = document.getElementById('logoutBackdrop');
    var sheet = document.getElementById('logoutSheet');
    var openBtn = document.getElementById('logoutBtn');

    function open() {
      sheet.classList.add('is-open');
      backdrop.classList.add('is-open');
    }
    function close() {
      sheet.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    }

    openBtn.addEventListener('click', open);
    backdrop.addEventListener('click', close);
    document.getElementById('logoutCancel').addEventListener('click', close);
    document.getElementById('logoutConfirm').addEventListener('click', function () {
      /* Prototype: no real session — show loading, then return to login. */
      close();
      window.appLoading.show('Logging out…');
      window.appToast.flash('You have been logged out', 'success');
      setTimeout(function () { window.location.href = '../auth/login.html'; }, 900);
    });
  })();

  /* Reflect the saved profile name (written by Edit profile → cosmo8-profile). */
  (function () {
    try {
      var p = JSON.parse(window.localStorage.getItem('cosmo8-profile'));
      if (!p || !p.name) return;
      var name = p.name.trim();
      if (!name) return;
      var greet = document.querySelector('.greeting-name');
      if (greet) greet.textContent = name;
      var avatar = document.querySelector('.avatar');
      if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
    } catch (e) {}
  })();

  /* Language switch (VI / EN) — saved in localStorage, applied on every screen. */
  (function () {
    var seg = document.getElementById('langSeg');
    if (!seg || !window.appLang) return;
    var items = Array.prototype.slice.call(seg.querySelectorAll('[data-lang-value]'));
    function paint(code) {
      items.forEach(function (b) {
        var on = b.dataset.langValue === code;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    paint(window.appLang.get());
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        var code = b.dataset.langValue;
        if (code === window.appLang.get()) return;
        paint(code);
        window.appLoading.show(code === 'vi' ? 'Đang chuyển ngôn ngữ…' : 'Switching language…');
        window.appLang.set(code);
        setTimeout(function () { window.location.reload(); }, 700);
      });
    });
  })();
