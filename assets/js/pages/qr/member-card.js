  /* Rotating member code (BR-04 R22 · R22a · R22b).
     Production: the backend issues {token, short_code, expires_at} for the signed-in
     account and the app only renders it. The QR and the 6-digit short code are the
     SAME code — both change every cycle; no static member number is shown anywhere.
     Prototype: ?cycle=<seconds> shortens the 300 s cycle for demos. */
  (function () {
    var canvas = document.getElementById('qr-canvas');
    if (!canvas) return;
    var codeEl = document.getElementById('memberCode');
    var timerEl = document.getElementById('codeTimer');
    var ctx = canvas.getContext('2d');
    var css = getComputedStyle(document.documentElement);
    var dark = css.getPropertyValue('--noir').trim();
    var light = css.getPropertyValue('--surface').trim();
    var param = parseInt(new URLSearchParams(location.search).get('cycle'), 10);
    var CYCLE = param > 0 ? param : 300;
    var expiresAt = 0;

    function draw(seed) {
      var size = 280, cell = 8, cells = size / cell; /* 35 */
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = dark;
      for (var y = 0; y < cells; y++) {
        for (var x = 0; x < cells; x++) {
          /* Leave the center open for the badge */
          var tl = x < 7 && y < 7;
          var tr = x >= cells - 7 && y < 7;
          var bl = x < 7 && y >= cells - 7;
          if (tl || tr || bl) {
            var lx = tl ? x : tr ? x - (cells - 7) : x;
            var ly = bl ? y - (cells - 7) : y;
            if (lx === 0 || lx === 6 || ly === 0 || ly === 6 ||
                (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4)) {
              ctx.fillRect(x * cell, y * cell, cell, cell);
            }
          } else if ((x * 7 + y * 13 + x * y + seed) % 5 < 2) {
            ctx.fillRect(x * cell, y * cell, cell, cell);
          }
        }
      }
    }

    function issue() {
      var n = Math.floor(100000 + Math.random() * 900000);
      var s = String(n);
      if (codeEl) codeEl.innerHTML = s.slice(0, 3) + '&thinsp;' + s.slice(3);
      draw((n + kindSeed) % 97);
      expiresAt = Date.now() + CYCLE * 1000;
      tick();
    }

    function tick() {
      var left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      if (timerEl) timerEl.textContent = 'New code in ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (left === 0) issue();
    }

    var kindSeed = 0;
    window.c8QrIssue = function (kind) { kindSeed = kind === 'cafe' ? 41 : 0; issue(); };
    issue();
    setInterval(tick, 1000);
  })();

  /* v1.8.6 — Tab chọn mã QR Mỹ phẩm / Café (mỗi loại một mã riêng, cùng xoay vòng 5 phút).
     Nút "Quét mã" nằm dưới thẻ → mở camera; "Quay lại mã QR" để về. */
  (function () {
    var btns = Array.prototype.slice.call(document.querySelectorAll('.qr-kind .segmented-btn'));
    var show = document.getElementById('mode-show'), scan = document.getElementById('mode-scan');
    var open = document.getElementById('qrScanOpen'), close = document.getElementById('qrScanClose'), kind = document.querySelector('.qr-kind');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
        if (window.c8QrIssue) window.c8QrIssue(b.dataset.kind);
      });
    });
    /* v2.1.0 — Figma "Quét mã": tiêu đề đổi theo chế độ, xin quyền camera lần đầu, màn "Chưa có quyền dùng camera". */
    var tt = document.querySelector('.qr-title span'), ts = document.getElementById('qrWho'), whoText = null;
    var PK = 'cosmo8-camera-perm';
    function perm() { try { return localStorage.getItem(PK); } catch (e) { return null; } }
    function setPerm(v) { try { localStorage.setItem(PK, v); } catch (e) {} }
    function paintCam() { var ok = perm() === 'granted'; document.getElementById('scanLive').hidden = !ok; document.getElementById('scanDenied').hidden = ok; }
    function setScan(on) {
      show.style.display = on ? 'none' : ''; scan.style.display = on ? '' : 'none';
      kind.hidden = on; open.hidden = on; close.hidden = !on;
      if (tt) tt.textContent = on ? 'Quét mã' : 'Mã QR tích điểm';
      if (ts) { if (on) { whoText = ts.textContent; ts.textContent = 'Mã tại bàn, quầy gọi món hoặc trên sản phẩm'; } else if (whoText) ts.textContent = whoText; }
      if (on) { paintCam(); if (!perm()) setTimeout(function () { if (window.c8QrInfo) window.c8QrInfo('perm'); }, 0); autoDetect(); }
      else clearTimeout(autoT);
    }
    /* v2.4.4 — Bản demo không có camera thật: camera "tự nhận ra mã" sau 1,5 giây → mở sheet Mô phỏng camera
       (chọn QR sản phẩm / QR bàn → Đặt món tại quán / QR quầy…). Chạm vào khung quét cũng mở ngay. */
    var autoT = 0;
    function autoDetect() {
      clearTimeout(autoT);
      autoT = setTimeout(function () {
        var sh = document.getElementById('scanResultSheet'), btn = document.getElementById('scanShutter');
        if (perm() !== 'granted' || scan.style.display === 'none' || !btn || !sh || sh.classList.contains('is-open')) return;
        if (document.querySelector('#qrInfoSheet.is-open')) return;
        btn.click();
      }, 1500);
    }
    document.getElementById('scanOpenSettings').addEventListener('click', function () { setPerm('granted'); paintCam(); autoDetect(); if (window.appToast) window.appToast.flash('Đã bật quyền camera (mô phỏng)', 'success'); });
    window.c8QrGrant = function (v) { setPerm(v); paintCam(); if (v === 'granted') autoDetect(); };
    if (open) open.addEventListener('click', function () { setScan(true); });
    if (close) close.addEventListener('click', function () { setScan(false); });
    if (/[?&]mode=scan/.test(location.search)) setScan(true);
    window.addEventListener('load', function () { setTimeout(function () {
      var L = window.COSMO8_LOYALTY; if (!L) return;
      var st = L.getState(), who = document.getElementById('qrWho'), pts = document.getElementById('qrPoints');
      if (who) who.textContent = 'Homa Đoàn · Hạng ' + L.tier().name;
      if (pts) pts.textContent = st.balance.toLocaleString('vi-VN');
    }, 0); });
  })();

  /* Scan: flash toggle */
  (function () {
    var flash = document.getElementById('scanFlash');
    if (!flash) return;
    flash.addEventListener('click', function () {
      var on = flash.classList.toggle('is-on');
      flash.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  })();

  /* Capture resolves a simulated QR payload. Production replaces this picker
     with the scanner result while keeping the same stable destinations. */
  (function () {
    var shutter = document.getElementById('scanShutter');
    var sheet = document.getElementById('scanResultSheet');
    var backdrop = document.getElementById('scanResultBackdrop');
    var closeButton = document.getElementById('scanResultClose');
    if (!shutter || !sheet || !backdrop) return;
    function open() {
      sheet.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      backdrop.classList.add('is-open');
      var first = sheet.querySelector('a');
      /* preventScroll is load-bearing: the sheet sits near the bottom of .device, so a
         plain focus() makes the browser scroll .device by ~466px to reveal it and the
         whole phone frame — status bar, screen, tab bar — slides out of view. */
      if (first) first.focus({ preventScroll: true });
    }
    function close() {
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      backdrop.classList.remove('is-open');
      shutter.focus({ preventScroll: true });
    }
    shutter.addEventListener('click', open);
    backdrop.addEventListener('click', close);
    if (closeButton) closeButton.addEventListener('click', close);
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && sheet.classList.contains('is-open')) close(); });
  })();

  /* Bottom sheet: Points policy */
  (function () {
    var info = document.getElementById('pointsInfo');
    var sheet = document.getElementById('pointsSheet');
    var backdrop = document.getElementById('sheetBackdrop');
    var closeBtn = document.getElementById('sheetClose');
    if (!info || !sheet || !backdrop) return;

    function open() { sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false'); backdrop.classList.add('is-open'); }
    function close() { sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true'); backdrop.classList.remove('is-open'); }

    info.addEventListener('click', open);
    backdrop.addEventListener('click', close);
    if (closeBtn) closeBtn.addEventListener('click', close);
  
  /* v2.1.0 — Sheet thông báo của trình quét (Figma): xin quyền camera, QR hết hạn, mã không nhận ra. */
  (function () {
    var sh = document.getElementById('qrInfoSheet'), bd = document.getElementById('qrInfoBackdrop');
    if (!sh) return;
    var IC = { cam: '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>', warn: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>' };
    var K = {
      perm: { ic: 'cam', t: 'Cho phép COSMO8 dùng camera?', x: 'Camera chỉ dùng để quét mã QR trên bàn, quầy gọi món và sản phẩm. App không chụp hay lưu hình ảnh.', a: [['later', 'Để sau', 'btn-secondary'], ['allow', 'Cho phép', 'btn-primary']] },
      expired: { ic: 'warn', t: 'QR đã hết hạn', x: 'Mã QR tại bàn chỉ có hiệu lực 3 phút. Hãy quét lại mã đang hiển thị tại bàn hoặc quầy.', a: [['rescan', 'Quét lại', 'btn-primary']] },
      unknown: { ic: 'warn', t: 'Không nhận ra mã này', x: 'Đây không phải mã QR của COSMO8. Hãy quét mã trên bàn, quầy gọi món hoặc trên bao bì sản phẩm.', a: [['rescan', 'Quét lại', 'btn-primary']] }
    };
    function close() { sh.classList.remove('is-open'); bd.classList.remove('is-open'); sh.setAttribute('aria-hidden', 'true'); }
    window.c8QrInfo = function (k) {
      var c = K[k]; if (!c) return;
      document.getElementById('qrInfoIc').innerHTML = IC[c.ic];
      document.getElementById('qrInfoTitle').textContent = c.t;
      document.getElementById('qrInfoText').textContent = c.x;
      document.getElementById('qrInfoActions').innerHTML = c.a.map(function (b) { return '<button type="button" class="btn btn-lg ' + b[2] + '" data-qi="' + b[0] + '">' + b[1] + '</button>'; }).join('');
      sh.classList.add('is-open'); bd.classList.add('is-open'); sh.setAttribute('aria-hidden', 'false');
    };
    sh.addEventListener('click', function (e) {
      var b = e.target.closest('[data-qi]'); if (!b) return;
      var k = b.getAttribute('data-qi'); close();
      if (k === 'allow' && window.c8QrGrant) window.c8QrGrant('granted');
      if (k === 'later' && window.c8QrGrant) window.c8QrGrant('denied');
    });
    bd.addEventListener('click', close);
    /* Mã hết hạn / mã lạ trong bảng mô phỏng camera → sheet báo lỗi ngay trên màn quét. */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('#scanResultSheet [data-qr-kind="old"], #scanResultSheet [data-qr-unknown]');
      if (!a) return;
      e.preventDefault(); e.stopImmediatePropagation();
      document.getElementById('scanResultSheet').classList.remove('is-open'); document.getElementById('scanResultBackdrop').classList.remove('is-open');
      window.c8QrInfo(a.hasAttribute('data-qr-unknown') ? 'unknown' : 'expired');
    }, true);
  })();
})();
