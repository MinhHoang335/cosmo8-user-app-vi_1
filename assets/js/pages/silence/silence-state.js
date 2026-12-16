/* v1.9.0 — Đặt món tại quán (Silence Order): adapter mock thay cho backend.
   Mọi màn hình chỉ gọi window.silenceService → khi nối thật chỉ cần thay file này bằng API:
     POST /api/qr/resolve · POST /api/onsite-sessions · POST /api/orders/refresh-location
     POST /api/orders/{id}/confirm-cash-payment · POST /api/service-calls · GET /api/service-calls/{id}
   Dữ liệu demo lưu localStorage 'cosmo8-silence-v1' (dùng chung giữa các tab để mô phỏng máy khách + máy nhân viên).
   Đơn hàng tại quán dùng chung kho đơn cafe (cafeOrderService), có orderChannel = 'SILENCE_QR'. */
(function () {
  var D = window.COSMO8_SILENCE_DATA;
  if (!D || window.silenceService) return;
  var KEY = 'cosmo8-silence-v1';
  var ACC_KEY = 'cosmo8-silence-account';
  var FLOW_KEY = 'cosmo8-silence-flow';
  var ACT_KEY = 'cosmo8-silence-activity';
  var SECRET = 'cosmo8-demo-qr-signing-key'; /* demo — production ký ở backend, app không giữ khoá */
  var OPEN_CALL = ['called', 'accepted', 'serving'];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function defaults() {
    return { v: 1, clockOffset: 0, presence: true, loggedIn: true, onsiteOpen: true, tables: {}, revoked: {}, soldOut: D.defaultSoldOut.slice(), sessions: {}, calls: [], events: [], seeded: false };
  }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!s || s.v !== 1) { s = defaults(); save(s); }
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function mutate(fn) { var s = load(); var r = fn(s); save(s); return r; }
  function now() { return Date.now() + (load().clockOffset || 0); }
  function log(s, type, ref, actor, source) {
    s.events.unshift({ type: type, ref: ref || '', actor: actor || '', source: source || 'app', at: Date.now() + (s.clockOffset || 0) });
    if (s.events.length > 40) s.events.length = 40;
  }

  /* ── Tài khoản ─────────────────────────────────────────── */
  function accountId() { try { return localStorage.getItem(ACC_KEY) || D.accounts[0].id; } catch (e) { return D.accounts[0].id; } }
  function accountById(id) { return D.accounts.find(function (a) { return a.id === id; }) || { id: id, name: id, short: id }; }
  function account() { return accountById(accountId()); }

  /* ── Điểm QR ───────────────────────────────────────────── */
  function station(id) { return D.stations.find(function (s) { return s.stationId === id; }) || null; }
  function locationOf(st) {
    return { stationId: st.stationId, floor: st.floor, type: st.servicePointType, tableId: st.tableId || null, tableLabel: st.tableLabel || null, label: st.label, short: st.short };
  }
  function tableStatus(stationId) { return load().tables[stationId] || 'open'; }
  var TABLE_STATUS = { open: 'Mở', paused: 'Tạm đóng', cleaning: 'Đang dọn' };

  /* ── Token QR động (mock ký số) ────────────────────────── */
  function b64(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; return decodeURIComponent(escape(atob(str))); }
  function sign(payload) {
    var h = 5381, str = payload + '|' + SECRET;
    for (var i = 0; i < str.length; i += 1) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function issueToken(stationId, opts) {
    opts = opts || {};
    var t = now() - (opts.ageMs || 0);
    var payload = b64(JSON.stringify({ s: stationId, b: D.branch.id, iat: t, exp: t + D.tokenTtlMs, n: Math.random().toString(36).slice(2, 10) }));
    return payload + '.' + (opts.forge ? 'x0x0x0' : sign(payload));
  }
  /* Thời gian còn lại của mã đang hiện trên màn hình QR (tự làm mới mỗi 3 phút). */
  function displayCycle() { var ttl = D.tokenTtlMs, t = now(); return { remainingMs: ttl - (t % ttl), ttl: ttl }; }
  var ERR = {
    NO_TOKEN: { title: 'Chỉ mở bằng mã QR tại cửa hàng', text: 'Đặt món tại quán chỉ mở sau khi bạn quét mã QR động đặt ở quầy tầng 1 hoặc tại bàn tầng 2.', action: 'scan' },
    INVALID: { title: 'Mã QR không hợp lệ', text: 'Mã này không phải mã đặt món của COSMO8 hoặc đã bị chỉnh sửa. Vui lòng quét mã tại bàn hoặc quầy.', action: 'scan' },
    EXPIRED: { title: 'QR đã hết hạn — quét lại mã tại bàn', text: 'Mã QR chỉ có hiệu lực 3 phút. Hãy quét lại mã đang hiển thị tại bàn hoặc quầy.', action: 'scan' },
    REVOKED: { title: 'Điểm QR này đã ngừng sử dụng', text: 'Vui lòng quét mã ở bàn khác hoặc nhờ nhân viên hỗ trợ.', action: 'scan' },
    TABLE_PAUSED: { title: 'Bàn đang tạm đóng', text: 'Bàn này tạm không nhận order và gọi nhân viên. Vui lòng chọn bàn khác hoặc liên hệ nhân viên.', action: 'scan' },
    TABLE_CLEANING: { title: 'Bàn đang được dọn', text: 'Bàn này đang được dọn nên chưa nhận order. Vui lòng chờ một chút hoặc chọn bàn khác.', action: 'scan' },
    LOGIN: { title: 'Đăng nhập để đặt món', text: 'Đơn tại quán gắn với tài khoản thành viên để bạn theo dõi đơn, tích điểm và thanh toán.', action: 'login' }
  };
  function resolveToken(token) {
    if (!token) return { ok: false, code: 'NO_TOKEN', error: ERR.NO_TOKEN };
    var parts = String(token).split('.');
    var payload = null;
    if (parts.length === 2 && sign(parts[0]) === parts[1]) { try { payload = JSON.parse(unb64(parts[0])); } catch (e) { payload = null; } }
    var st = payload && station(payload.s);
    if (!st || payload.b !== D.branch.id) return { ok: false, code: 'INVALID', error: ERR.INVALID };
    if (payload.exp < now()) {
      var e = clone(ERR.EXPIRED); if (st.servicePointType !== 'TABLE') e.title = 'QR đã hết hạn — quét lại mã tại quầy';
      return { ok: false, code: 'EXPIRED', error: e, station: st };
    }
    var s = load();
    if (s.revoked[st.stationId]) return { ok: false, code: 'REVOKED', error: ERR.REVOKED, station: st };
    var ts = tableStatus(st.stationId);
    if (ts === 'paused') return { ok: false, code: 'TABLE_PAUSED', error: ERR.TABLE_PAUSED, station: st };
    if (ts === 'cleaning') return { ok: false, code: 'TABLE_CLEANING', error: ERR.TABLE_CLEANING, station: st };
    return { ok: true, station: st, expiresAt: payload.exp, storeClosed: !s.onsiteOpen };
  }

  /* ── Quét QR hợp lệ: mở phiên + cập nhật vị trí hiện tại ─ */
  function applyScan(stationId) {
    var st = station(stationId);
    var cust = accountId();
    var loc = locationOf(st);
    var t = now();
    var result = mutate(function (s) {
      var prev = s.sessions[cust];
      var ses = {
        sessionId: 'OS-' + t.toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 900 + 100),
        customerId: cust, branchId: st.branchId, stationId: st.stationId, location: loc,
        scannedAt: t, tokenExpiresAt: t + D.tokenTtlMs,
        callBubbleExpiresAt: st.servicePointType === 'TABLE' ? t + D.bubbleTtlMs : null
      };
      s.sessions[cust] = ses;
      var movedCall = null, closedCall = null;
      /* v1.9.5: chỉ chuyển yêu cầu gọi NV đang mở sang vị trí mới khi khách đổi bàn TRONG phiên gọi còn hiệu lực (3 phút).
         Yêu cầu cũ hơn (phiên trước đã hết) tự đóng "Hết phiên" — tránh việc vừa quét QR đã thấy "Đã gọi". */
      var prevActive = prev && prev.callBubbleExpiresAt && t <= prev.callBubbleExpiresAt;
      s.calls.forEach(function (c) {
        if (c.customerId !== cust || OPEN_CALL.indexOf(c.status) === -1) return;
        if (prevActive && c.onsiteSessionId === prev.sessionId) {
          c.stationId = st.stationId; c.currentTableId = loc.tableId; c.currentTableLabel = loc.label; c.locationUpdatedAt = t; movedCall = c.serviceCallId;
        } else {
          c.status = 'expired'; c.completedAt = t; c.staffResolution = 'Hết phiên — khách đã quét QR mới'; closedCall = c.serviceCallId;
        }
      });
      if (closedCall) log(s, 'CALL_EXPIRED', closedCall, cust, 'qr-scan');
      log(s, 'QR_SCAN', st.stationId, cust, 'qr-scan');
      return { session: clone(ses), prevLocation: prev ? prev.location : null, movedCall: movedCall, closedCall: closedCall };
    });
    result.changedOrders = window.cafeOrderService && window.cafeOrderService.updateOnsiteLocation ? window.cafeOrderService.updateOnsiteLocation(cust, loc) : [];
    if (result.changedOrders.length) mutate(function (s) { log(s, 'LOCATION_UPDATED', result.changedOrders.join(', '), cust, 'qr-scan'); });
    return result;
  }
  function session(cust) { return load().sessions[cust || accountId()] || null; }
  function currentLocation() { var ses = session(); return ses ? ses.location : null; }

  /* Phiên luồng: sống trong tab hiện tại (sessionStorage). Rời app / mở tab mới → phải quét QR lại. */
  function beginFlow(ses) { try { sessionStorage.setItem(FLOW_KEY, ses.sessionId + '|' + ses.customerId); localStorage.setItem(ACT_KEY, String(now())); } catch (e) {} }
  function endFlow() { try { sessionStorage.removeItem(FLOW_KEY); } catch (e) {} }
  function flowActive() {
    var ses = session(); var v = null;
    try { v = sessionStorage.getItem(FLOW_KEY); } catch (e) {}
    /* v1.9.5: phiên còn hiệu lực khi (1) chưa quá 1 giờ 30 phút kể từ lần quét gần nhất VÀ (2) có thao tác trong app trong 15 phút gần nhất.
       Thao tác được user-app.js ghi vào localStorage 'cosmo8-silence-activity' trên mọi màn. */
    if (!(ses && v === ses.sessionId + '|' + ses.customerId)) return false;
    var t = now(), act = 0;
    try { act = parseInt(localStorage.getItem(ACT_KEY), 10) || 0; } catch (e) {}
    var lastActive = Math.max(ses.scannedAt, act);
    return t - ses.scannedAt < (D.flowTtlMs || 7200000) && t - lastActive < (D.idleTtlMs || 1800000);
  }

  /* ── Bubble gọi nhân viên ──────────────────────────────── */
  function bubble() {
    var ses = session();
    if (!ses || !ses.callBubbleExpiresAt) return { visible: false };
    var left = ses.callBubbleExpiresAt - now();
    return { visible: left > 0, remainingMs: Math.max(0, left), location: ses.location, openCall: openCall() };
  }
  function openCall(cust) {
    cust = cust || accountId();
    return load().calls.find(function (c) { return c.customerId === cust && OPEN_CALL.indexOf(c.status) !== -1; }) || null;
  }
  var CALL_STATUS = { called: 'Đã gọi', accepted: 'Nhân viên đã nhận', serving: 'Đang hỗ trợ', done: 'Đã hoàn tất', unserved: 'Không thể phục vụ', expired: 'Hết phiên' };
  function callStaff() {
    var s = load(), cust = accountId(), ses = s.sessions[cust];
    if (!ses || !ses.location || ses.location.type !== 'TABLE') return { ok: false, code: 'NOT_TABLE', message: 'Chỉ gọi nhân viên được sau khi quét QR tại bàn tầng 2.' };
    if (now() > ses.callBubbleExpiresAt) return { ok: false, code: 'EXPIRED', message: 'Phiên gọi nhân viên đã hết hạn — quét lại mã tại bàn.' };
    var existing = openCall(cust);
    if (existing) return { ok: true, duplicate: true, call: existing, message: 'Yêu cầu đang mở: ' + CALL_STATUS[existing.status] + '. Không tạo yêu cầu mới.' };
    if (!s.onsiteOpen) return { ok: false, code: 'STORE_CLOSED', message: 'Cửa hàng đang tạm ngừng phục vụ tại quán.' };
    var ts = tableStatus(ses.stationId);
    if (ts !== 'open') return { ok: false, code: 'TABLE_CLOSED', message: 'Bàn ' + (ts === 'cleaning' ? 'đang được dọn' : 'đang tạm đóng') + ' — vui lòng liên hệ nhân viên.' };
    /* Kiểm tra hiện diện tại lúc gửi (production: geofence/BLE do backend xác minh). Thất bại → không tạo bản ghi. */
    if (!s.presence) return { ok: false, code: 'OUT_OF_RANGE', message: 'Bạn đang ngoài phạm vi — quay lại cửa hàng để gọi nhân viên. Hotline: ' + D.hotline };
    var t = now();
    var related = myActiveOrders(cust).map(function (o) { return o.id; });
    var call = {
      serviceCallId: 'SC-' + String(Math.floor(1000 + Math.random() * 9000)),
      customerId: cust, branchId: ses.branchId, onsiteSessionId: ses.sessionId, stationId: ses.stationId,
      currentTableId: ses.location.tableId, currentTableLabel: ses.location.label,
      status: 'called', createdAt: t, acceptedAt: null, startedAt: null, completedAt: null,
      staffId: null, staffResolution: null, presenceVerifiedAt: t, presenceMethod: 'demo-toggle', relatedOrders: related
    };
    mutate(function (st) { st.calls.unshift(call); log(st, 'CALL_CREATED', call.serviceCallId, cust, 'app'); });
    return { ok: true, call: call };
  }
  function updateCall(id, action, reason) {
    return mutate(function (s) {
      var c = s.calls.find(function (x) { return x.serviceCallId === id; });
      if (!c) return null;
      var t = Date.now() + (s.clockOffset || 0);
      if (action === 'accept' && c.status === 'called') { c.status = 'accepted'; c.acceptedAt = t; c.staffId = 'NV-DEMO'; }
      else if (action === 'start' && (c.status === 'called' || c.status === 'accepted')) { c.status = 'serving'; c.startedAt = t; c.staffId = c.staffId || 'NV-DEMO'; }
      else if (action === 'complete' && OPEN_CALL.indexOf(c.status) !== -1) { c.status = 'done'; c.completedAt = t; }
      else if (action === 'unserve' && OPEN_CALL.indexOf(c.status) !== -1) { c.status = 'unserved'; c.completedAt = t; c.staffResolution = reason || 'Lý do khác'; }
      log(s, 'CALL_' + action.toUpperCase(), id, 'NV-DEMO', 'staff');
      return clone(c);
    });
  }

  /* ── Đơn tại quán ─────────────────────────────────────── */
  function onsiteOrders() {
    if (!window.cafeOrderState) return [];
    return window.cafeOrderState.getOrders().filter(function (o) { return o.orderChannel === 'SILENCE_QR'; });
  }
  function myActiveOrders(cust) {
    cust = cust || accountId();
    return onsiteOrders().filter(function (o) { return o.customerId === cust && o.status !== 'done' && o.status !== 'cancelled'; });
  }
  function collectPoint(order) { var l = order && order.serviceLocation; return l && l.type === 'TABLE' ? 'tại bàn' : 'tại quầy'; }
  function paymentBadge(order) {
    var p = order.payment || {};
    switch (p.status) {
      case 'pending_collection': return { label: 'Chờ thu tiền ' + collectPoint(order), tone: 'warn' };
      case 'paid_cash': return { label: 'Đã thu tiền mặt', tone: 'ok' };
      case 'pending': return { label: 'Chờ thanh toán online', tone: 'warn' };
      case 'paid': return { label: p.zeroTotal ? 'Đơn 0đ · không cần thanh toán' : 'Đã thanh toán · ' + p.label, tone: 'ok' };
      case 'failed': return { label: 'Thanh toán không thành công', tone: 'muted' };
      case 'refunding': return { label: 'Đang hoàn tiền về ' + p.label, tone: 'muted' };
      case 'refund_cash_pending': return { label: 'Chờ hoàn tiền mặt ' + collectPoint(order), tone: 'warn' };
      case 'refunded_cash': return { label: 'Đã hoàn tiền mặt', tone: 'muted' };
      case 'not_collected': return { label: 'Chưa thu tiền · đơn đã huỷ', tone: 'muted' };
      default: return { label: p.label || '', tone: 'muted' };
    }
  }

  /* ── Món tạm hết (áp lên dữ liệu cafe trong trang này) ─── */
  var baseAvail = null;
  function applySoldOut() {
    var data = window.COSMO8_CAFE_DATA;
    if (!data) return;
    if (!baseAvail) baseAvail = (data.storeAvailability[D.branch.id] || []).slice();
    var so = load().soldOut || [];
    data.storeAvailability[D.branch.id] = baseAvail.filter(function (id) { return so.indexOf(id) === -1; });
  }

  /* ── Seed: 2 khách mẫu cùng Bàn 08, mỗi người một đơn + 1 yêu cầu gọi NV ─ */
  function line(productId, modifiers, qty) {
    return { lineId: 'line-seed-' + productId + '-' + Math.floor(Math.random() * 1000), signature: productId + '|seed', productId: productId, modifiers: modifiers, note: '', qty: qty, addedAt: Date.now() };
  }
  function seedIfNeeded() {
    var s = load();
    if (s.seeded || !window.cafeOrderState || !window.cafeOrderState.computeTotals || window.COSMO8_CAFE_CHANNEL !== 'onsite') return;
    var cs = window.cafeOrderState, t = Date.now(), dd = new Date();
    var pre = 'C8S-' + String(dd.getFullYear()).slice(2) + String(dd.getMonth() + 1).padStart(2, '0') + String(dd.getDate()).padStart(2, '0') + '-'; /* v2.4.0 — BR-ORD-03 */
    var t08 = locationOf(station('F2-T08'));
    function mk(id, cust, name, lines, pay, status, minsAgo) {
      var tot = cs.computeTotals(lines, null, null);
      var at = new Date(t - minsAgo * 60000).toISOString();
      var hist = [{ status: 'placed', at: at }];
      if (status === 'making') hist.push({ status: 'making', at: new Date(t - (minsAgo - 2) * 60000).toISOString() });
      return {
        id: pre + id, orderChannel: 'SILENCE_QR', customerId: cust, customerName: name, onsiteSessionId: 'OS-SEED-' + id, pickupCode: 'C8-' + id.slice(1),
        storeId: D.branch.id, lines: lines, itemCount: lines.reduce(function (n, l) { return n + l.qty; }, 0), subtotal: tot.subtotal, autoPromotion: tot.autoPromotion,
        voucher: null, pointVoucher: null, discount: tot.discount, total: tot.total, pointsEarned: tot.pointsEarned, pointsCredited: false,
        pickupMode: 'onsite', pickup: { mode: 'onsite' }, serviceLocation: t08, locationUpdatedAt: at, idempotencyKey: 'seed-' + id,
        status: status, payment: pay, history: hist, events: [{ type: 'ORDER_CREATED', at: at, actor: cust, source: 'app' }], createdAt: at
      };
    }
    var o1 = mk('0001', 'C8-2048', 'Quốc Bảo', [line('collagen-inner-b', { ice: ['regular'], sweetness: ['seventy'] }, 1), line('calamansi-tea', { temperature: ['iced'], ice: ['less'], sweetness: ['regular'] }, 1)],
      { method: 'momo', label: 'Ví MoMo', online: true, status: 'paid', paidAt: new Date(t - 6 * 60000).toISOString(), expiresAt: null }, 'making', 6);
    var o2 = mk('0002', 'C8-3072', 'Thu Hà', [line('spirulina-inner-b', { ice: ['less'], sweetness: ['less'] }, 2)],
      { method: 'vietqr', label: 'VietQR', online: true, status: 'paid', paidAt: new Date(t - 2 * 60000).toISOString(), expiresAt: null }, 'placed', 2); /* v2.5.0 — SRS BR-SIL-12: tại quán không có tiền mặt */
    cs.saveOrder(o2); cs.saveOrder(o1);
    mutate(function (st) {
      st.seeded = true;
      var tt = Date.now() + (st.clockOffset || 0);
      ['C8-2048', 'C8-3072'].forEach(function (c, i) {
        st.sessions[c] = { sessionId: 'OS-SEED-' + i, customerId: c, branchId: D.branch.id, stationId: 'F2-T08', location: t08, scannedAt: tt - 8 * 60000, tokenExpiresAt: tt - 5 * 60000, callBubbleExpiresAt: tt - 5 * 60000 };
      });
      st.calls.unshift({ serviceCallId: 'SC-5102', customerId: 'C8-2048', branchId: D.branch.id, onsiteSessionId: 'OS-SEED-0', stationId: 'F2-T08', currentTableId: 'T08', currentTableLabel: t08.label,
        status: 'called', createdAt: tt - 70000, acceptedAt: null, startedAt: null, completedAt: null, staffId: null, staffResolution: null, presenceVerifiedAt: tt - 70000, presenceMethod: 'demo-toggle', relatedOrders: [o1.id] });
      log(st, 'SEED', 'Bàn 08: 2 khách mẫu', 'system', 'demo');
    });
  }
  function resetDemo() {
    try {
      var list = JSON.parse(localStorage.getItem('cosmo8-cafe-orders-v2') || '[]').filter(function (o) { return o.orderChannel !== 'SILENCE_QR'; });
      localStorage.setItem('cosmo8-cafe-orders-v2', JSON.stringify(list));
      D.accounts.forEach(function (a) { localStorage.removeItem('cosmo8-silence-draft-' + a.id); });
      localStorage.removeItem(KEY); localStorage.removeItem(ACC_KEY);
    } catch (e) {}
    endFlow();
  }

  window.silenceService = {
    data: D, now: now, load: load,
    TABLE_STATUS: TABLE_STATUS, CALL_STATUS: CALL_STATUS,
    account: account, accountId: accountId, accountById: accountById, accounts: function () { return D.accounts.slice(); },
    setAccount: function (id) { try { localStorage.setItem(ACC_KEY, id); } catch (e) {} endFlow(); },
    stations: function () { return D.stations.slice(); }, station: station, locationOf: locationOf, tableStatus: tableStatus,
    issueToken: issueToken, resolveToken: resolveToken, displayCycle: displayCycle, ERR: ERR,
    applyScan: applyScan, session: session, currentLocation: currentLocation,
    beginFlow: beginFlow, endFlow: endFlow, flowActive: flowActive,
    bubble: bubble, openCall: openCall, callStaff: callStaff, updateCall: updateCall,
    calls: function () { return load().calls.slice(); },
    onsiteOrders: onsiteOrders, myActiveOrders: myActiveOrders, paymentBadge: paymentBadge, collectPoint: collectPoint,
    isLoggedIn: function () { return load().loggedIn !== false; },
    setLoggedIn: function (on) { mutate(function (s) { s.loggedIn = !!on; log(s, on ? 'LOGIN' : 'LOGOUT', accountId(), accountId(), 'demo'); }); },
    presence: function () { return load().presence !== false; },
    setPresence: function (on) { mutate(function (s) { s.presence = !!on; log(s, 'PRESENCE_' + (on ? 'IN' : 'OUT'), '', 'demo', 'demo'); }); },
    onsiteOpen: function () { return load().onsiteOpen !== false; },
    setOnsiteOpen: function (on) { mutate(function (s) { s.onsiteOpen = !!on; log(s, on ? 'STORE_OPEN' : 'STORE_CLOSED', D.branch.id, 'demo', 'demo'); }); },
    setTableStatus: function (stationId, st) { mutate(function (s) { s.tables[stationId] = st; log(s, 'TABLE_' + st.toUpperCase(), stationId, 'demo', 'demo'); }); },
    setRevoked: function (stationId, on) { mutate(function (s) { if (on) s.revoked[stationId] = true; else delete s.revoked[stationId]; log(s, on ? 'QR_REVOKED' : 'QR_RESTORED', stationId, 'demo', 'demo'); }); },
    isRevoked: function (stationId) { return !!load().revoked[stationId]; },
    soldOut: function () { return (load().soldOut || []).slice(); },
    toggleSoldOut: function (id) { mutate(function (s) { var i = s.soldOut.indexOf(id); if (i === -1) s.soldOut.push(id); else s.soldOut.splice(i, 1); log(s, i === -1 ? 'ITEM_SOLD_OUT' : 'ITEM_BACK', id, 'demo', 'demo'); }); applySoldOut(); },
    advanceClock: function (ms) { mutate(function (s) { s.clockOffset = (s.clockOffset || 0) + ms; log(s, 'CLOCK_+' + Math.round(ms / 60000) + 'M', '', 'demo', 'demo'); }); },
    resetClock: function () { mutate(function (s) { s.clockOffset = 0; }); },
    expireBubble: function () { mutate(function (s) { var ses = s.sessions[accountId()]; if (ses && ses.callBubbleExpiresAt) { ses.callBubbleExpiresAt = Date.now() + (s.clockOffset || 0) - 1; log(s, 'BUBBLE_EXPIRED', accountId(), 'demo', 'demo'); } }); },
    events: function () { return load().events.slice(); },
    logEvent: function (type, ref, actor, source) { mutate(function (s) { log(s, type, ref, actor, source); }); },
    resetDemo: resetDemo
  };
  applySoldOut();
  /* v2.0.0: không tạo khách/đơn mẫu nữa (seedIfNeeded giữ lại cho panel thử nghiệm, không gọi). */
})();
