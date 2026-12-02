  (function () {
    /* ── Fingerprint / Face ID (persisted; enabling simulates enrolment) ── */
    var BIO_KEY = 'cosmo8-biometric';
    var bio = document.getElementById('bioSwitch');
    function readBio() { try { return localStorage.getItem(BIO_KEY) === 'on'; } catch (e) { return false; } }
    function paintBio(on) { bio.setAttribute('aria-checked', on ? 'true' : 'false'); }

    paintBio(readBio());
    bio.addEventListener('click', function () {
      var turningOn = bio.getAttribute('aria-checked') !== 'true';
      if (turningOn) {
        window.appLoading.show('Verifying…');
        setTimeout(function () {
          window.appLoading.hide();
          try { localStorage.setItem(BIO_KEY, 'on'); } catch (e) {}
          paintBio(true);
          window.appToast.success('Face ID login enabled');
        }, 800);
      } else {
        try { localStorage.setItem(BIO_KEY, 'off'); } catch (e) {}
        paintBio(false);
        window.appToast.info('Face ID login turned off');
      }
    });

    /* ── Thông báo: 3 nhóm (BR-07 PS14) ──
       Mỗi công tắc là một cột thật trong cosmo-customer.settings; prototype giữ ở
       localStorage để luồng bấm chạy được. Mặc định BẬT cả ba, khớp DEFAULT true.
       Nhóm ORDER tắt được (quyền người dùng) nhưng phải cảnh báo — PS14 + §Tình
       huống biên của BR-07. Cảnh báo AN NINH không nằm trong ba nhóm này: nó vượt
       công tắc (chốt PM 2026-09-15), nên KHÔNG dựng công tắc thứ tư ở đây. */
    var NOTIF = [
      { id: 'notifOrder',     key: 'cosmo8-notif-order',     on: 'Order updates on',          off: 'Order updates off',          warn: "You won't get order updates" },
      { id: 'notifPromotion', key: 'cosmo8-notif-promotion', on: 'Promotion notifications on', off: 'Promotion notifications off' },
      { id: 'notifSystem',    key: 'cosmo8-notif-system',    on: 'System notifications on',    off: 'System notifications off' }
    ];
    NOTIF.forEach(function (n) {
      var el = document.getElementById(n.id);
      if (!el) return;
      var stored;
      try { stored = localStorage.getItem(n.key); } catch (e) { stored = null; }
      var on = stored === null ? true : stored === 'on';   /* chưa chọn ⇒ BẬT, khớp DEFAULT true */
      el.setAttribute('aria-checked', on ? 'true' : 'false');
      el.addEventListener('click', function () {
        var next = el.getAttribute('aria-checked') !== 'true';
        el.setAttribute('aria-checked', next ? 'true' : 'false');
        try { localStorage.setItem(n.key, next ? 'on' : 'off'); } catch (e) {}
        if (!next && n.warn) window.appToast.info(n.warn);
        else window.appToast.success(next ? n.on : n.off);
      });
    });

    /* ── Theme (instant) ── */
    var themeSeg = document.getElementById('themeSeg');
    var themeItems = Array.prototype.slice.call(themeSeg.querySelectorAll('[data-theme-value]'));
    function paintTheme(mode) {
      themeItems.forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.themeValue === mode);
      });
    }
    paintTheme(window.appTheme.get());
    themeItems.forEach(function (b) {
      b.addEventListener('click', function () {
        window.appTheme.set(b.dataset.themeValue);
        paintTheme(b.dataset.themeValue);
      });
    });

    /* ── Language (takes time → loading, then reload to re-render) ── */
    var langSeg = document.getElementById('langSeg');
    var langItems = Array.prototype.slice.call(langSeg.querySelectorAll('[data-lang-value]'));
    function paintLang(code) {
      langItems.forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.langValue === code);
      });
    }
    paintLang(window.appLang.get());
    langItems.forEach(function (b) {
      b.addEventListener('click', function () {
        var code = b.dataset.langValue;
        if (code === window.appLang.get()) return;
        paintLang(code);
        window.appLoading.show(code === 'vi' ? 'Đang chuyển ngôn ngữ…' : 'Switching language…');
        window.appLang.set(code);
        setTimeout(function () { window.location.reload(); }, 900);
      });
    });
  })();
