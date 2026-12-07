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
    function setScan(on) {
      show.style.display = on ? 'none' : ''; scan.style.display = on ? '' : 'none';
      kind.hidden = on; open.hidden = on; close.hidden = !on;
    }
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
  })();
