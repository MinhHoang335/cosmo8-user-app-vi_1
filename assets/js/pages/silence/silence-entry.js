/* v1.9.0 — Màn vào từ QR động: xác minh token → (đăng nhập) → mở phiên, ghi vị trí → vào thẳng menu nước.
   Không có token hợp lệ (URL trực tiếp, link menu, token hết hạn) → chặn, hướng dẫn quét lại.
   Ngoại lệ demo: ?station=F2-T08&demo=1 tự cấp token mock (có nhãn demo, không áp dụng production). */
(function () {
  var svc = window.silenceService, ui = window.silenceUi, esc = ui.esc;
  var p = new URLSearchParams(window.location.search);
  var root = document.getElementById('soEntry');
  var token = p.get('t');
  var demoLink = false;
  if (!token && p.get('demo') === '1' && p.get('station')) {
    demoLink = true;
    token = svc.station(p.get('station')) ? svc.issueToken(p.get('station')) : 'invalid.token';
  }
  var ICON = {
    scan: '<svg viewBox="0 0 24 24"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 12 0v1"/></svg>'
  };
  function demoNote() { return demoLink ? '<p class="so-demo-note">Lối tắt demo (?station=…&amp;demo=1) — chỉ có trong bản mock, production chỉ vào bằng camera quét QR động.</p>' : ''; }
  function card(icon, title, text, actions, tone) {
    root.innerHTML = '<section class="so-entry-card' + (tone ? ' is-' + tone : '') + '"><span class="so-entry-icon">' + icon + '</span><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + (actions || '') + '</section>' + demoNote();
  }
  function scanActions(stationLabel) {
    return '<div class="so-entry-actions"><a class="btn btn-lg btn-primary btn-block" href="../qr/member-card.html?mode=scan">Quét lại mã QR</a>' +
      '<a class="btn btn-lg btn-secondary btn-block" href="../home/home.html">Về trang chủ</a></div>' +
      (stationLabel ? '<p class="so-entry-hint">Điểm QR: ' + esc(stationLabel) + '</p>' : '');
  }
  function loading(text) {
    root.innerHTML = '<section class="so-entry-card is-loading"><span class="so-spinner" aria-hidden="true"></span><h2>' + esc(text) + '</h2><p>Đang kiểm tra mã QR, cửa hàng và trạng thái bàn…</p></section>' + demoNote();
  }
  function verify() {
    var r = svc.resolveToken(token);
    if (!r.ok) {
      svc.logEvent('QR_REJECTED', r.code, svc.accountId(), 'qr-scan');
      card(r.code === 'NO_TOKEN' ? ICON.scan : ICON.warn, r.error.title, r.error.text, scanActions(r.station && r.station.label), r.code === 'NO_TOKEN' ? '' : 'warn');
      return;
    }
    if (!svc.isLoggedIn()) {
      card(ICON.user, svc.ERR.LOGIN.title, svc.ERR.LOGIN.text + ' Vị trí: ' + r.station.label + '.',
        '<div class="so-entry-actions"><button class="btn btn-lg btn-primary btn-block" type="button" id="soLogin">Đăng nhập (mô phỏng)</button><a class="btn btn-lg btn-secondary btn-block" href="../home/home.html">Để sau</a></div><p class="so-entry-hint">Sau khi đăng nhập, app xác minh lại mã QR. Mã đã quá 3 phút thì cần quét lại — app không tự gắn vị trí cũ.</p>');
      document.getElementById('soLogin').addEventListener('click', function () { svc.setLoggedIn(true); loading('Đang xác minh lại mã QR'); setTimeout(verify, 400); });
      return;
    }
    var res = svc.applyScan(r.station.stationId);
    svc.beginFlow(res.session);
    var loc = res.session.location, msg;
    if (res.changedOrders.length) msg = 'Đã cập nhật vị trí ' + res.changedOrders.length + ' đơn đang mở sang ' + loc.label;
    else if (res.prevLocation && res.prevLocation.stationId !== loc.stationId) msg = 'Vị trí mới: ' + loc.label;
    else msg = 'Đã xác minh QR · ' + loc.label;
    if (res.movedCall) msg += '. Yêu cầu gọi nhân viên cũng chuyển theo.';
    if (window.appToast) window.appToast.flash(msg, 'success');
    window.location.replace('./silence-menu.html');
  }
  loading('Đang xác minh mã QR');
  setTimeout(verify, 500);
})();
