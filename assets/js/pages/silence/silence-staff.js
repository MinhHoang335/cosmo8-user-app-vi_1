/* v1.9.0 — Chế độ demo nhân viên (không phải POS production).
   - Hàng đợi đơn theo trạng thái cafe hiện có (Đã đặt · Thực hiện món · Sẵn sàng · Hoàn thành), nhóm theo vị trí; không có cột "Đang giao".
   - Tiền mặt: "Xác nhận đã thu tiền" trước, sau đó "Xác nhận đơn" mới bật.
   - Hàng đợi gọi nhân viên một chạm: Nhận → Bắt đầu hỗ trợ → Hoàn tất / Không thể phục vụ (lý do nội bộ).
   - Mô phỏng: quét QR, QR hết hạn/giả, bàn đóng, ngoài phạm vi, cửa hàng đóng, tua thời gian, món hết, đổi tài khoản. */
(function () {
  var svc = window.silenceService, ui = window.silenceUi, cui = window.cafeUi;
  var state = window.cafeOrderState, service = window.cafeOrderService;
  var esc = ui.esc, fmt = state.formatVnd;
  var root = document.getElementById('soStaff');
  var sub = document.getElementById('soStaffSub');
  var tab = 'orders', filter = 'placed';
  try { tab = sessionStorage.getItem('so-staff-tab') || 'orders'; filter = sessionStorage.getItem('so-staff-filter') || 'placed'; } catch (e) {}
  var STATUS = [['placed', 'Đã đặt'], ['making', 'Thực hiện món'], ['ready', 'Sẵn sàng'], ['done', 'Hoàn thành']];
  function ago(ms) { var m = Math.max(0, Math.floor(ms / 60000)); var s = Math.max(0, Math.floor(ms / 1000) % 60); return m + ' phút ' + String(s).padStart(2, '0') + 's'; }
  function toast(m, t) { if (window.appToast) window.appToast.show(m, t || 'success'); }
  function acc(id) { var a = svc.accountById(id); return a.short + ' · ' + a.id; }
  function items(o) { return o.lines.map(function (l) { var it = state.itemById(l.productId); return l.qty + '× ' + state.lineName(l); }).join(', '); }
  function locKey(o) { var l = o.serviceLocation || {}; return (l.type === 'TABLE' ? '2-' : '1-') + (l.tableId || 'Z'); }

  function orderCard(o) {
    var pb = svc.paymentBadge(o), pay = o.payment || {}, btns = '';
    if (o.status === 'placed') {
      if (pay.status === 'pending_collection') btns = '<button class="btn btn-sm btn-primary" data-act="cash" data-id="' + o.id + '">Xác nhận đã thu tiền</button><button class="btn btn-sm btn-secondary" disabled title="Cần thu tiền trước">Xác nhận đơn</button><button class="btn btn-sm so-link-btn" data-act="nocash" data-id="' + o.id + '">Huỷ · không thu được</button>';
      else btns = '<button class="btn btn-sm btn-primary" data-act="confirm" data-id="' + o.id + '">Xác nhận đơn</button><button class="btn btn-sm so-link-btn" data-act="storecancel" data-id="' + o.id + '">Huỷ đơn</button>';
    } else if (o.status === 'making') btns = '<button class="btn btn-sm btn-primary" data-act="ready" data-id="' + o.id + '">Sẵn sàng</button>';
    else if (o.status === 'ready') btns = '<button class="btn btn-sm btn-primary" data-act="done" data-id="' + o.id + '">Hoàn thành</button>';
    else if (pay.status === 'refund_cash_pending') btns = '<button class="btn btn-sm btn-primary" data-act="refund" data-id="' + o.id + '">Xác nhận đã hoàn tiền mặt</button>';
    var lockHint = o.status === 'placed' && pay.status === 'pending_collection' ? '<p class="so-card-hint">Khoá xác nhận đơn/bắt đầu pha tới khi thu tiền ' + svc.collectPoint(o) + '.</p>' : '';
    return '<article class="so-card"><div class="so-card-top"><strong>' + esc(o.id) + '</strong><span data-ago="' + Date.parse(o.createdAt) + '"></span></div>' +
      '<div class="so-card-loc">' + esc((o.serviceLocation || {}).label || '') + '</div>' +
      '<div class="so-card-meta">' + esc(acc(o.customerId)) + '</div><div class="so-card-items">' + esc(items(o)) + '</div>' +
      '<div class="so-badges"><span class="so-badge is-status">' + esc(state.statusLabel(o.status)) + '</span><span class="so-badge is-' + pb.tone + '">' + esc(pb.label) + '</span></div>' +
      '<div class="so-card-meta">' + esc(pay.label || '') + ' · ' + fmt(o.total) + '</div>' + lockHint + (btns ? '<div class="so-card-actions">' + btns + '</div>' : '') + '</article>';
  }
  function grouped(list, cardFn, labelFn, keyFn) {
    var groups = {};
    list.forEach(function (x) { var k = keyFn(x); (groups[k] = groups[k] || { label: labelFn(x), items: [] }).items.push(x); });
    return Object.keys(groups).sort().map(function (k) {
      var g = groups[k];
      return '<div class="so-group"><div class="so-group-head"><strong>' + esc(g.label) + '</strong><span>' + g.items.length + '</span></div>' + g.items.map(cardFn).join('') + '</div>';
    }).join('');
  }
  function ordersTab(all) {
    var queue = all.filter(function (o) { return o.status !== 'awaiting_payment' && o.status !== 'cancelled'; });
    var chips = STATUS.map(function (s) {
      var n = queue.filter(function (o) { return o.status === s[0]; }).length;
      return '<button class="chip' + (filter === s[0] ? ' active' : '') + '" type="button" data-filter="' + s[0] + '" aria-pressed="' + (filter === s[0]) + '">' + s[1] + ' (' + n + ')</button>';
    }).join('');
    var shown = queue.filter(function (o) { return o.status === filter; });
    if (filter === 'done') shown = shown.slice(0, 10);
    var refunds = all.filter(function (o) { return o.payment && o.payment.status === 'refund_cash_pending'; });
    var waitingPay = all.filter(function (o) { return o.status === 'awaiting_payment'; }).length;
    return (refunds.length ? '<div class="so-group is-alert"><div class="so-group-head"><strong>Cần hoàn tiền mặt</strong><span>' + refunds.length + '</span></div>' + refunds.map(orderCard).join('') + '</div>' : '') +
      /* v1.9.8: hàng lọc trạng thái nằm trong vùng ghim dưới tab (trước đây cuộn chui dưới header, bị che chữ). */
      (sub.innerHTML !== '<div class="cafe-chips so-chips">' + chips + '</div>' ? (sub.innerHTML = '<div class="cafe-chips so-chips">' + chips + '</div>', '') : '') +
      (waitingPay ? '<p class="so-hint">' + waitingPay + ' đơn online đang chờ thanh toán — chưa vào hàng đợi quầy.</p>' : '') +
      (shown.length ? grouped(shown, orderCard, function (o) { return (o.serviceLocation || {}).label || '—'; }, locKey) : '<p class="so-empty">Không có đơn ở trạng thái này.</p>');
  }
  function callCard(c) {
    var open = ['called', 'accepted', 'serving'].indexOf(c.status) !== -1, btns = '';
    if (c.status === 'called') btns += '<button class="btn btn-sm btn-primary" data-call="accept" data-id="' + c.serviceCallId + '">Nhận</button>';
    if (c.status === 'called' || c.status === 'accepted') btns += '<button class="btn btn-sm btn-secondary" data-call="start" data-id="' + c.serviceCallId + '">Bắt đầu hỗ trợ</button>';
    if (open) btns += '<button class="btn btn-sm btn-secondary" data-call="complete" data-id="' + c.serviceCallId + '">Hoàn tất</button><button class="btn btn-sm so-link-btn" data-call="unserve" data-id="' + c.serviceCallId + '">Không thể phục vụ</button>';
    var mine = svc.onsiteOrders().filter(function (o) { return o.customerId === c.customerId && o.status !== 'done' && o.status !== 'cancelled'; }).map(function (o) { return o.id; });
    return '<article class="so-card' + (open ? '' : ' is-closed') + '"><div class="so-card-top"><strong>' + esc(c.serviceCallId) + '</strong><span>' + (open ? 'Chờ <span data-wait="' + c.createdAt + '"></span>' : esc(svc.CALL_STATUS[c.status])) + '</span></div>' +
      '<div class="so-card-loc">' + esc(c.currentTableLabel) + '</div><div class="so-card-meta">' + esc(acc(c.customerId)) + (mine.length ? ' · Đơn: ' + esc(mine.join(', ')) : ' · Chưa có đơn') + '</div>' +
      '<div class="so-badges"><span class="so-badge is-status">' + esc(svc.CALL_STATUS[c.status]) + '</span>' + (c.staffResolution ? '<span class="so-badge is-muted">' + esc(c.staffResolution) + '</span>' : '') + '</div>' +
      (btns ? '<div class="so-card-actions">' + btns + '</div>' : '') + '</article>';
  }
  function callsTab() {
    var calls = svc.calls();
    var open = calls.filter(function (c) { return ['called', 'accepted', 'serving'].indexOf(c.status) !== -1; });
    var closed = calls.filter(function (c) { return open.indexOf(c) === -1; }).slice(0, 6);
    return '<p class="so-hint">Yêu cầu gọi một chạm — khách không chọn lý do. Vị trí đổi theo lần quét QR mới nhất của khách.</p>' +
      (open.length ? grouped(open, callCard, function (c) { return c.currentTableLabel; }, function (c) { return c.currentTableLabel; }) : '<p class="so-empty">Không có yêu cầu đang mở.</p>') +
      (closed.length ? '<div class="co-sub">Đã xử lý gần đây</div>' + closed.map(callCard).join('') : '');
  }
  function chipRow(name, opts, cur) {
    return '<div class="so-sim-chips">' + opts.map(function (o) { return '<button class="chip' + (o[0] === cur ? ' active' : '') + '" type="button" data-sim="' + name + '" data-val="' + o[0] + '" aria-pressed="' + (o[0] === cur) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function simTab(all) {
    var cyc = svc.displayCycle(), off = svc.load().clockOffset || 0;
    var stations = svc.stations().map(function (s) {
      var ts = svc.tableStatus(s.stationId), rv = svc.isRevoked(s.stationId);
      return '<div class="so-station"><div class="so-station-head"><strong>' + esc(s.label) + '</strong><code>' + esc(s.stationId) + '</code></div>' +
        '<div class="so-card-meta">' + (rv ? 'Đã thu hồi' : 'Mã đổi sau <span data-cycle></span>') + (s.servicePointType === 'TABLE' ? ' · Bàn: ' + svc.TABLE_STATUS[ts] : ' · Tầng 1 không có gọi NV tại bàn') + '</div>' +
        '<div class="so-card-actions"><button class="btn btn-sm btn-primary" data-silence-station="' + s.stationId + '">Quét QR này</button>' +
        (s.servicePointType === 'TABLE' ? '<select class="field-input so-select" data-table="' + s.stationId + '" aria-label="Trạng thái ' + esc(s.label) + '">' + Object.keys(svc.TABLE_STATUS).map(function (k) { return '<option value="' + k + '"' + (k === ts ? ' selected' : '') + '>' + svc.TABLE_STATUS[k] + '</option>'; }).join('') + '</select>' : '') +
        '<button class="btn btn-sm so-link-btn" data-revoke="' + s.stationId + '">' + (rv ? 'Khôi phục' : 'Thu hồi') + '</button></div></div>';
    }).join('');
    var awaiting = all.filter(function (o) { return o.status === 'awaiting_payment'; }).map(function (o) {
      return '<div class="so-station"><div class="so-station-head"><strong>' + esc(o.id) + '</strong><span>' + esc(acc(o.customerId)) + '</span></div><div class="so-card-actions"><button class="btn btn-sm btn-secondary" data-expire="' + o.id + '">Mô phỏng quá hạn 10 phút</button></div></div>';
    }).join('');
    var menu = (window.COSMO8_CAFE_DATA.menuItems || []).map(function (it) { var off2 = svc.soldOut().indexOf(it.id) !== -1; return '<button class="chip' + (off2 ? ' active' : '') + '" type="button" data-soldout="' + it.id + '" aria-pressed="' + off2 + '">' + esc(it.name) + (off2 ? ' · hết' : '') + '</button>'; }).join('');
    var ev = svc.events().slice(0, 15).map(function (e) { var d = new Date(e.at); return '<li><time>' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0') + '</time><span>' + esc(e.type) + (e.ref ? ' · ' + esc(e.ref) : '') + '</span><em>' + esc(e.actor) + ' · ' + esc(e.source) + '</em></li>'; }).join('');
    return '<p class="so-demo-note">Mọi thao tác ở đây là mô phỏng backend/POS cho bản demo, không phải chức năng của khách.</p>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Tài khoản trên máy khách</h2></div>' + chipRow('account', svc.accounts().map(function (a) { return [a.id, a.short + ' (' + a.id + ')']; }), svc.accountId()) +
      chipRow('login', [['1', 'Đã đăng nhập'], ['0', 'Chưa đăng nhập']], svc.isLoggedIn() ? '1' : '0') + '<p class="so-hint">Đổi tài khoản = mô phỏng điện thoại của khách khác (phải quét QR lại).</p></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Hiện diện (presenceVerified)</h2></div>' + chipRow('presence', [['1', 'Đang trong cửa hàng'], ['0', 'Ngoài phạm vi']], svc.presence() ? '1' : '0') + '<p class="so-hint">Production: geofence/BLE kiểm tra khi gọi nhân viên và khi chọn tiền mặt. Tầng luôn lấy từ QR, không từ GPS.</p></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Cửa hàng nhận đơn tại quán</h2></div>' + chipRow('store', [['1', 'Đang nhận'], ['0', 'Tạm ngừng']], svc.onsiteOpen() ? '1' : '0') + '</section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">QR động tại điểm đặt</h2></div>' + stations +
      '<div class="so-card-actions"><button class="btn btn-sm btn-secondary" data-silence-station="F2-T08" data-qr-kind="old">Quét ảnh chụp QR cũ (hết hạn)</button><button class="btn btn-sm btn-secondary" data-silence-station="F2-T08" data-qr-kind="forged">Quét QR giả</button><a class="btn btn-sm btn-secondary" href="./silence-menu.html">Mở URL menu không quét</a></div></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Thời gian (token & bubble)</h2></div><p class="so-hint">Lệch giờ demo: +' + Math.round(off / 60000) + ' phút</p><div class="so-card-actions"><button class="btn btn-sm btn-secondary" data-clock="3">Tua +3 phút</button><button class="btn btn-sm btn-secondary" data-bubble-expire>Bubble hết hạn ngay</button><button class="btn btn-sm so-link-btn" data-clock="0">Về giờ thật</button></div></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Thanh toán online đang chờ</h2></div>' + (awaiting || '<p class="so-hint">Không có đơn chờ thanh toán. Kết quả thành công/thất bại mô phỏng ngay trên màn thanh toán của khách.</p>') + '</section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Món tạm hết tại quầy</h2></div><div class="so-sim-chips">' + menu + '</div></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Sổ sự kiện</h2></div><ol class="so-events">' + (ev || '<li>Chưa có sự kiện</li>') + '</ol></section>' +
      '<div class="so-actions"><button class="btn btn-lg btn-block so-cancel" type="button" data-reset>Khôi phục dữ liệu demo</button></div>';
  }
  var lastHtml = '';
  function render(force) {
    var a = document.activeElement;
    if (!force && a && a.tagName === 'SELECT' && root.contains(a)) return;
    var all = svc.onsiteOrders();
    var openCalls = svc.calls().filter(function (c) { return ['called', 'accepted', 'serving'].indexOf(c.status) !== -1; }).length;
    document.getElementById('soCntOrders').textContent = '(' + all.filter(function (o) { return ['placed', 'making', 'ready'].indexOf(o.status) !== -1; }).length + ')';
    document.getElementById('soCntCalls').textContent = '(' + openCalls + ')';
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) { var on = b.getAttribute('data-tab') === tab; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (tab !== 'orders') sub.innerHTML = '';
    var html = tab === 'orders' ? ordersTab(all) : tab === 'calls' ? callsTab() : simTab(all);
    if (html !== lastHtml) { root.innerHTML = html; lastHtml = html; }
    tick();
  }
  /* v1.9.6: đồng hồ (thời gian chờ, mã QR đổi sau…) cập nhật tại chỗ mỗi giây; chỉ vẽ lại danh sách khi dữ liệu đổi
     → màn không còn nháy / tự tải lại mỗi giây. */
  function tick() {
    Array.prototype.forEach.call(root.querySelectorAll('[data-ago]'), function (el) { el.textContent = ago(Date.now() - Number(el.getAttribute('data-ago'))); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-wait]'), function (el) { el.textContent = ago(svc.now() - Number(el.getAttribute('data-wait'))); });
    var cyc = null;
    Array.prototype.forEach.call(root.querySelectorAll('[data-cycle]'), function (el) { cyc = cyc || svc.displayCycle(); el.textContent = ui.mmss(cyc.remainingMs); });
  }
  document.querySelector('.so-staff-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.getAttribute('data-tab'); try { sessionStorage.setItem('so-staff-tab', tab); } catch (x) {}
    render(true); root.scrollTop = 0; var scr = document.querySelector('.screen'); if (scr) scr.scrollTop = 0;
  });
  function act(fn, okMsg) { try { fn(); if (okMsg) toast(okMsg); } catch (err) { toast(err.message, 'error'); } render(true); }
  root.addEventListener('click', function (e) {
    var t = e.target.closest('button, a'); if (!t) return;
    var id = t.getAttribute('data-id');
    if (t.hasAttribute('data-filter')) { filter = t.getAttribute('data-filter'); try { sessionStorage.setItem('so-staff-filter', filter); } catch (x) {} render(true); return; }
    var a = t.getAttribute('data-act');
    if (a === 'cash') act(function () { service.confirmCashPayment(id); svc.logEvent('CASH_COLLECTED', id, 'NV-DEMO', 'staff'); }, 'Đã ghi nhận thu tiền mặt — có thể xác nhận đơn');
    else if (a === 'confirm') act(function () { var o = service.setStatus(id, 'making'); if (o.status !== 'making') throw new Error('Chưa thể xác nhận: đơn chưa thanh toán.'); svc.logEvent('STORE_CONFIRMED', id, 'NV-DEMO', 'staff'); }, 'Đã xác nhận đơn · bắt đầu pha');
    else if (a === 'ready') act(function () { service.setStatus(id, 'ready'); svc.logEvent('READY', id, 'NV-DEMO', 'staff'); }, 'Đơn sẵn sàng');
    else if (a === 'done') act(function () { service.setStatus(id, 'done'); svc.logEvent('COMPLETED', id, 'NV-DEMO', 'staff'); }, 'Đơn hoàn thành');
    else if (a === 'refund') act(function () { service.confirmCashRefund(id); svc.logEvent('CASH_REFUNDED', id, 'NV-DEMO', 'staff'); }, 'Đã ghi nhận hoàn tiền mặt');
    else if (a === 'nocash' || a === 'storecancel') {
      cui.confirm({ title: 'Huỷ đơn ' + id + '?', text: a === 'nocash' ? 'Không thu được tiền mặt tại vị trí của khách. Đơn sẽ huỷ, voucher (nếu có) được hoàn lại.' : 'Cửa hàng huỷ đơn chưa xác nhận. Đơn online đã thanh toán sẽ được hoàn tiền.', confirmLabel: 'Huỷ đơn', cancelLabel: 'Quay lại', danger: true })
        .then(function (y) { if (y) act(function () { service.cancelOrder(id, a === 'nocash' ? 'Cửa hàng không thu được tiền mặt' : 'Cửa hàng huỷ đơn', 'store'); svc.logEvent('STORE_CANCELLED', id, 'NV-DEMO', 'staff'); }, 'Đã huỷ đơn'); });
    }
    var c = t.getAttribute('data-call');
    if (c === 'unserve') {
      var reasons = svc.data.unserveReasons;
      cui.confirm({ title: 'Không thể phục vụ ' + id, text: 'Lý do nội bộ: ' + reasons[0] + ' (bản demo ghi lý do mặc định; production cho nhân viên chọn).', confirmLabel: 'Kết thúc yêu cầu', cancelLabel: 'Quay lại' })
        .then(function (y) { if (y) act(function () { svc.updateCall(id, 'unserve', reasons[0]); }, 'Đã kết thúc yêu cầu'); });
    } else if (c) act(function () { svc.updateCall(id, c); }, { accept: 'Đã nhận yêu cầu', start: 'Đang hỗ trợ khách', complete: 'Đã hoàn tất yêu cầu' }[c]);
    var sim = t.getAttribute('data-sim'), val = t.getAttribute('data-val');
    if (sim === 'account') act(function () { svc.setAccount(val); }, 'Máy khách đang dùng tài khoản ' + val);
    else if (sim === 'login') act(function () { svc.setLoggedIn(val === '1'); });
    else if (sim === 'presence') act(function () { svc.setPresence(val === '1'); }, val === '1' ? 'Mô phỏng: khách trong cửa hàng' : 'Mô phỏng: khách ngoài phạm vi');
    else if (sim === 'store') act(function () { svc.setOnsiteOpen(val === '1'); });
    if (t.hasAttribute('data-revoke')) act(function () { var s = t.getAttribute('data-revoke'); svc.setRevoked(s, !svc.isRevoked(s)); });
    if (t.hasAttribute('data-clock')) act(function () { if (t.getAttribute('data-clock') === '0') svc.resetClock(); else svc.advanceClock(3 * 60 * 1000); }, t.getAttribute('data-clock') === '0' ? 'Đã về giờ thật' : 'Đã tua +3 phút');
    if (t.hasAttribute('data-bubble-expire')) act(function () { svc.expireBubble(); }, 'Bubble của tài khoản đang chọn đã hết hạn');
    if (t.hasAttribute('data-expire')) act(function () { service.expirePayment(t.getAttribute('data-expire')); state.getOrders(); }, 'Đơn quá hạn thanh toán đã tự huỷ');
    if (t.hasAttribute('data-soldout')) act(function () { svc.toggleSoldOut(t.getAttribute('data-soldout')); });
    if (t.hasAttribute('data-reset')) cui.confirm({ title: 'Khôi phục dữ liệu demo?', text: 'Xoá mọi đơn tại quán, yêu cầu gọi nhân viên và cài đặt mô phỏng; tạo lại 2 khách mẫu ở Bàn 08.', confirmLabel: 'Khôi phục', cancelLabel: 'Quay lại' })
      .then(function (y) { if (y) { svc.resetDemo(); window.location.reload(); } });
  });
  sub.addEventListener('click', function (e) {
    var t = e.target.closest('[data-filter]'); if (!t) return;
    filter = t.getAttribute('data-filter'); try { sessionStorage.setItem('so-staff-filter', filter); } catch (x) {} render(true);
  });
  root.addEventListener('change', function (e) {
    var s = e.target.getAttribute('data-table');
    if (s) { svc.setTableStatus(s, e.target.value); e.target.blur(); toast('Bàn ' + s + ': ' + svc.TABLE_STATUS[e.target.value]); render(true); }
  });
  document.getElementById('soStaffBack').addEventListener('click', function (e) { if (window.history.length > 1) { e.preventDefault(); window.history.back(); } });
  render(true);
  setInterval(tick, 1000);
  setInterval(render, 2000);
  window.addEventListener('storage', function () { render(true); });
})();
