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

/* v1.8.8 — Xóa tài khoản: sheet cảnh báo những gì sẽ mất + ô xác nhận "Tôi hiểu…" → nút Xóa mới bấm được.
   Prototype: xóa dữ liệu lưu trên máy (localStorage cosmo8-*) rồi về màn đăng nhập. Production: gọi API xóa tài khoản
   (thời gian xử lý / khả năng khôi phục do PM & pháp chế chốt — đang để giả định 30 ngày). */
(function () {
  var btn = document.getElementById('deleteAccountBtn'); if (!btn) return;
  var device = document.querySelector('.device');
  var backdrop = document.createElement('div'); backdrop.className = 'sheet-backdrop';
  var sheet = document.createElement('section'); sheet.className = 'sheet c8-delete-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-hidden', 'true');
  var pts = 0; try { var st = JSON.parse(localStorage.getItem('cosmo8-loyalty-v3') || 'null'); pts = st ? st.balance : 450; } catch (e) { pts = 450; }
  sheet.innerHTML = '<div class="sheet-handle"></div><div class="sheet-header"><div class="sheet-title">Xóa tài khoản?</div><button class="sheet-close" type="button" data-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
    '<div class="sheet-body"><p class="c8-del-lead">Sau khi xóa, bạn sẽ mất:</p><ul class="c8-del-list">' +
    '<li><strong>' + pts.toLocaleString('vi-VN') + ' điểm</strong> và hạng thành viên hiện tại</li><li>Toàn bộ voucher trong Ví ưu đãi</li><li>Lịch sử đơn hàng, đổi/trả và đánh giá</li><li>Danh sách yêu thích và địa chỉ đã lưu</li></ul>' +
    '<p class="c8-del-note">Đơn đang xử lý vẫn được hoàn tất. Yêu cầu được xử lý trong 30 ngày — đăng nhập lại trong thời gian này để hủy yêu cầu xóa.</p>' +
    '<label class="c8-del-ack"><input type="checkbox" id="delAck"><span>Tôi hiểu tài khoản và dữ liệu trên sẽ bị xóa vĩnh viễn.</span></label></div>' +
    '<div class="sheet-footer c8-del-actions"><button class="btn btn-lg btn-secondary" type="button" data-close>Giữ tài khoản</button><button class="btn btn-lg btn-primary c8-del-confirm" type="button" id="delConfirm" disabled>Xóa tài khoản</button></div>';
  device.appendChild(backdrop); device.appendChild(sheet);
  function open() { sheet.querySelector('#delAck').checked = false; sheet.querySelector('#delConfirm').disabled = true; sheet.classList.add('is-open'); backdrop.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false'); }
  function close() { sheet.classList.remove('is-open'); backdrop.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true'); }
  btn.addEventListener('click', open);
  backdrop.addEventListener('click', close);
  sheet.addEventListener('change', function (e) { if (e.target.id === 'delAck') sheet.querySelector('#delConfirm').disabled = !e.target.checked; });
  sheet.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { close(); return; }
    if (e.target.closest('#delConfirm') && !e.target.closest('#delConfirm').disabled) {
      if (window.appLoading) window.appLoading.show('Đang gửi yêu cầu xóa tài khoản…');
      setTimeout(function () {
        try { Object.keys(localStorage).filter(function (k) { return k.indexOf('cosmo8') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); sessionStorage.clear(); } catch (err) {}
        window.location.replace('../auth/login.html?deleted=1');
      }, 1200);
    }
  });
})();
