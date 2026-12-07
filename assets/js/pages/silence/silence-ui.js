/* v1.9.0 — Đặt món tại quán: thành phần giao diện dùng chung.
   - Bubble "Gọi nhân viên": nổi toàn app sau khi quét QR bàn tầng 2, tự ẩn đúng mốc scannedAt + 3 phút.
     user-app.js tự nạp file này trên mọi trang khi tài khoản đang có bubble còn hạn.
   - Thanh vị trí: luôn có chữ "Tầng 2 · Bàn 08" / "Tầng 1 · Nhận tại quầy" (không chỉ màu/icon).
   - Trình quét QR (màn QR): các nút [data-silence-station] mô phỏng việc camera đọc mã QR động tại điểm đặt. */
(function () {
  var svc = window.silenceService;
  if (!svc || window.silenceUi) return;
  var src = (document.currentScript && document.currentScript.src) || '';
  var ROOT = src ? src.replace(/assets\/js\/pages\/silence\/silence-ui\.js.*$/, '') : '../../';
  var SCREENS = ROOT + 'screens/silence/';

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function device() { return document.querySelector('.device') || document.body; }
  var ICON_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  var ICON_BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17h16M6 17v-5a6 6 0 0 1 12 0v5M10 20h4M12 4V3"/></svg>';

  function locationHtml(loc, opts) {
    opts = opts || {};
    if (!loc) return '<div class="so-loc is-empty">' + ICON_PIN + '<span class="so-loc-copy"><strong>Chưa xác định vị trí</strong><span>Quét mã QR tại bàn hoặc quầy</span></span></div>';
    var sub = loc.type === 'TABLE' ? 'Nhân viên mang món tới bàn' : 'Nhận món tại quầy · ' + (svc.station(loc.stationId) || {}).zone;
    return '<div class="so-loc' + (opts.compact ? ' is-compact' : '') + '">' + ICON_PIN +
      '<span class="so-loc-copy"><strong>' + esc(loc.label) + '</strong><span>' + esc(opts.sub || (svc.data.branch.short + ' · ' + sub)) + '</span></span>' +
      (opts.hideTag ? '' : '<span class="so-loc-tag">Đặt tại quán</span>') + '</div>';
  }

  /* ── Bubble ─────────────────────────────────────────── */
  var bubbleEl = null, lastCallStatus = null;
  function ensureBubble() {
    if (bubbleEl) return bubbleEl;
    bubbleEl = document.createElement('button');
    bubbleEl.type = 'button';
    bubbleEl.className = 'so-bubble';
    bubbleEl.hidden = true;
    bubbleEl.innerHTML = '<span class="so-bubble-icon">' + ICON_BELL + '</span><span class="so-bubble-copy"><strong>Gọi nhân viên</strong><span class="so-bubble-sub"></span></span>';
    bubbleEl.addEventListener('click', onBubble);
    device().appendChild(bubbleEl);
    return bubbleEl;
  }
  function toast(m, type) { if (window.appToast) window.appToast.show(m, type); }
  function onBubble() {
    var b = svc.bubble();
    if (!b.visible) { renderBubble(); toast('Phiên gọi nhân viên đã hết hạn — quét lại mã tại bàn.', 'warning'); return; }
    var r = svc.callStaff();
    if (r.ok && r.duplicate) toast(r.message, 'info');
    else if (r.ok) toast('Đã gọi nhân viên tới ' + r.call.currentTableLabel + '. Vui lòng chờ trong giây lát.', 'success');
    else toast(r.message, r.code === 'OUT_OF_RANGE' ? 'error' : 'warning');
    renderBubble();
  }
  /* v1.9.2: nút gọi nhân viên gộp vào thanh giỏ hàng / thanh trạng thái Trang chủ ([data-so-call]).
     Khi có thanh gộp đang hiện → ẩn bubble nổi để không có 2 nút gọi cùng lúc. */
  function mergedVisible() {
    return Array.prototype.some.call(document.querySelectorAll('[data-so-call]'), function (el) {
      if (el.hidden) return false;
      for (var n = el.parentElement; n && n !== document.body; n = n.parentElement) if (n.hidden) return false;
      return true;
    });
  }
  function renderBubble() {
    var b = svc.bubble();
    var el = ensureBubble();
    var call = b.visible ? b.openCall : null;
    Array.prototype.forEach.call(document.querySelectorAll('[data-so-call]'), function (m) {
      m.hidden = !b.visible;
      if (!b.visible) return;
      m.classList.toggle('is-called', !!call);
      var t = m.querySelector('[data-so-call-title]'), sub = m.querySelector('[data-so-call-sub]');
      if (t) t.textContent = call ? svc.CALL_STATUS[call.status] : 'Gọi NV';
      if (sub) sub.textContent = mmss(b.remainingMs);
      m.setAttribute('aria-label', (call ? 'Yêu cầu hỗ trợ: ' + svc.CALL_STATUS[call.status] : 'Gọi nhân viên tới ' + b.location.label) + ', còn ' + mmss(b.remainingMs));
    });
    if (!b.visible || mergedVisible()) { el.hidden = true; }
    else {
      el.hidden = false;
      el.classList.toggle('is-called', !!call);
      el.querySelector('strong').textContent = call ? svc.CALL_STATUS[call.status] : 'Gọi nhân viên';
      el.querySelector('.so-bubble-sub').textContent = (call ? b.location.short + ' · ' : b.location.short + ' · còn ') + mmss(b.remainingMs);
      el.setAttribute('aria-label', (call ? 'Yêu cầu hỗ trợ: ' + svc.CALL_STATUS[call.status] : 'Gọi nhân viên tới ' + b.location.label) + ', còn ' + mmss(b.remainingMs));
    }
    if (call && lastCallStatus && lastCallStatus !== call.status) toast('Yêu cầu hỗ trợ: ' + svc.CALL_STATUS[call.status], 'info');
    lastCallStatus = call ? call.status : null;
  }
  function callBtnHtml() {
    return '<button type="button" class="so-merge-call" data-so-call hidden><span class="so-merge-call-icon">' + ICON_BELL + '</span><span class="so-merge-call-copy"><strong data-so-call-title>Gọi NV</strong><span data-so-call-sub></span></span></button>';
  }
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('[data-so-call]');
    if (!m) return;
    e.preventDefault(); e.stopPropagation();
    onBubble();
  });

  /* ── Nhãn demo → panel nhân viên ─────────────────────── */
  function addDemoPill() {
    if (document.querySelector('.so-demo-pill')) return;
    var a = document.createElement('a');
    a.className = 'so-demo-pill';
    a.href = SCREENS + 'silence-staff.html';
    a.textContent = 'Demo nhân viên';
    a.setAttribute('aria-label', 'Mở chế độ demo nhân viên (chỉ có trong bản demo)');
    /* v1.9.4: nằm trong header, canh giữa theo chiều dọc với tiêu đề (trước đây nổi đè lên header). */
    var head = document.querySelector('.promotion-sticky-header');
    if (head) { a.classList.add('is-inline'); head.appendChild(a); } else device().appendChild(a);
  }

  /* ── Mô phỏng quét QR (trình quét của app) ───────────── */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-silence-station]');
    if (!btn) return;
    e.preventDefault();
    var id = btn.getAttribute('data-silence-station');
    var kind = btn.getAttribute('data-qr-kind');
    var token = svc.issueToken(id, kind === 'old' ? { ageMs: 4 * 60 * 1000 } : kind === 'forged' ? { forge: true } : null);
    window.location.href = SCREENS + 'silence-order.html?t=' + encodeURIComponent(token);
  });

  window.silenceUi = { esc: esc, mmss: mmss, locationHtml: locationHtml, renderBubble: renderBubble, callBtnHtml: callBtnHtml, addDemoPill: addDemoPill, SCREENS: SCREENS, ROOT: ROOT };
  function boot() {
    if (/silence-staff/.test(window.location.pathname)) return; /* panel nhân viên: không có bubble/nhãn demo */
    renderBubble();
    /* v2.0.0: bỏ lối vào "Demo nhân viên" — đơn tại quán tự chạy trạng thái. Panel vẫn mở được bằng URL screens/silence/silence-staff.html để thử tình huống. */
    setInterval(renderBubble, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
