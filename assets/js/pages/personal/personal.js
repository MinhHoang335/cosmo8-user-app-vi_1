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
