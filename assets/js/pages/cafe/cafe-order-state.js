/* Trạng thái đặt nước + dịch vụ POS giả lập (localStorage).
   Các màn hình chỉ gọi qua lớp này, nên khi nối POS/cổng thanh toán thật chỉ cần thay phần bên dưới.
   Trạng thái đơn: placed (Đã đặt) → making (Thực hiện món) → ready (Sẵn sàng) → done (Hoàn thành); cancelled (Đã hủy). */
(function () {
  var data = window.COSMO8_CAFE_DATA;
  /* v1.9.0: trang Đặt món tại quán khai báo giỏ riêng theo tài khoản (window.COSMO8_CAFE_DRAFT_KEY) và kênh 'onsite'. */
  var DRAFT_KEY = window.COSMO8_CAFE_DRAFT_KEY || 'cosmo8-cafe-draft-v2';
  var CHANNEL = window.COSMO8_CAFE_CHANNEL || 'app';
  var ONSITE_ACCOUNT_KEY = 'cosmo8-silence-account';
  var DEFAULT_CUSTOMER = 'C8-1024';
  var AUTO_STEP_MS = 5000;
  /* v2.0.0 — Dọn dữ liệu cũ không hợp với luồng mới (chạy 1 lần): đơn có món của thực đơn cũ (không còn mã món, chưa lưu tên),
     đơn/yêu cầu mẫu của các khách giả lập tại quán, và thông báo trỏ tới các đơn đó. */
  var CLEANUP_KEY = 'cosmo8-cleanup-v200';
  function cleanupLegacy() {
    try { if (localStorage.getItem(CLEANUP_KEY)) return; } catch (e) { return; }
    var removed = [];
    var list = read(ORDERS_KEY, []).filter(function (o) {
      var legacy = (o.lines || []).some(function (l) { return !itemById(l.productId) && !l.name; });
      var seed = String(o.idempotencyKey || '').indexOf('seed-') === 0;
      if (legacy || seed) removed.push(o.id);
      return !(legacy || seed);
    });
    write(ORDERS_KEY, list);
    try {
      var so = JSON.parse(localStorage.getItem('cosmo8-silence-v1') || 'null');
      if (so) {
        so.calls = (so.calls || []).filter(function (c) { return c.customerId === DEFAULT_CUSTOMER && String(c.onsiteSessionId || '').indexOf('OS-SEED') !== 0; });
        Object.keys(so.sessions || {}).forEach(function (k) { if (String(so.sessions[k].sessionId).indexOf('OS-SEED') === 0) delete so.sessions[k]; });
        so.seeded = true; localStorage.setItem('cosmo8-silence-v1', JSON.stringify(so));
      }
      var nt = JSON.parse(localStorage.getItem('cosmo8-notifs-v1') || 'null');
      if (nt && Array.isArray(nt.items) && removed.length) { nt.items = nt.items.filter(function (n) { return !removed.some(function (id) { return String(n.id || '').indexOf(id) !== -1 || String(n.href || '').indexOf(id) !== -1; }); }); localStorage.setItem('cosmo8-notifs-v1', JSON.stringify(nt)); }
      localStorage.setItem(CLEANUP_KEY, '1');
    } catch (e) {}
  }
  var ORDERS_KEY = 'cosmo8-cafe-orders-v2';
  var USED_PV_KEY = 'cosmo8-cafe-used-vouchers-v1';
  var STORE_ID_ALIASES = { 'landmark-81': 'landmark', 'crescent-mall': 'crescent' };
  var DRINK_CATEGORIES = ['inner-beauty', 'tea', 'smoothie', 'coffee'];
  var inFlightOrders = {};

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function channelAllowed(offer) { return ((offer && offer.channels) || ['app']).indexOf(CHANNEL) !== -1; }
  /* Tài khoản đang đăng nhập trên máy (demo có thể đổi để mô phỏng khách khác). Đơn của tài khoản khác không báo/tích điểm trên máy này. */
  function currentCustomerId() { try { return localStorage.getItem(ONSITE_ACCOUNT_KEY) || DEFAULT_CUSTOMER; } catch (e) { return DEFAULT_CUSTOMER; } }
  function isMine(order) { return !order || !order.customerId || order.customerId === currentCustomerId(); }
  function read(key, fallback) {
    try {
      var value = JSON.parse(window.localStorage.getItem(key));
      return value == null ? clone(fallback) : value;
    } catch (err) { return clone(fallback); }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}
    return clone(value);
  }
  function itemById(id) { return data.menuItems.find(function (item) { return item.id === id; }); }
  function canonicalStoreId(id) { return STORE_ID_ALIASES[id] || id; }
  function storeById(id) {
    id = canonicalStoreId(id);
    return data.stores.find(function (store) { return store.id === id; });
  }
  function groupById(id) { return data.modifierGroups[id]; }
  function optionById(group, id) { return group.options.find(function (option) { return option.id === id; }); }
  function emptyDraft() { return { storeId: null, lines: [], updatedAt: null }; }
  function isAvailable(storeId, productId) { return (data.storeAvailability[canonicalStoreId(storeId)] || []).indexOf(productId) !== -1; }
  function formatVnd(value) { return Number(Math.round(value)).toLocaleString('vi-VN') + 'đ'; }

  /* Nhóm tùy chọn có điều kiện hiển thị (vd. "Lượng đá" ẩn khi chọn "Nóng"). */
  function groupVisible(group, modifiers) {
    if (!group || !group.showWhen) return true;
    var picked = (modifiers || {})[group.showWhen.group] || [];
    if (group.showWhen.notValue) return picked.indexOf(group.showWhen.notValue) === -1;
    return true;
  }
  function normalizeModifiers(item, modifiers) {
    var out = {};
    (item ? item.modifiers : []).forEach(function (groupId) {
      var group = groupById(groupId);
      if (!group) return;
      if (!groupVisible(group, modifiers)) return;
      out[groupId] = ((modifiers || {})[groupId] || []).slice();
    });
    return out;
  }

  function getDraft() {
    var draft = read(DRAFT_KEY, emptyDraft());
    if (!Array.isArray(draft.lines)) draft.lines = [];
    draft.lines = draft.lines.filter(function (line) { return !!itemById(line.productId); });
    var migratedStoreId = canonicalStoreId(draft.storeId);
    if (migratedStoreId !== draft.storeId) draft.storeId = migratedStoreId;
    return draft;
  }
  function saveDraft(draft) {
    draft.updatedAt = new Date().toISOString();
    return write(DRAFT_KEY, draft);
  }
  /* v1.9.3: đơn lưu kèm tên + đơn giá món lúc đặt (line.name / line.unitPrice). Món đã rời thực đơn (đơn cũ trước khi đổi menu)
     vẫn hiển thị được trong theo dõi đơn / lịch sử. */
  function lineName(line) { var it = itemById(line.productId); return it ? it.name : (line.name || 'Món không còn trong thực đơn'); }
  function snapshotLines(lines) { return clone(lines).map(function (l) { var it = itemById(l.productId); if (it) l.name = it.name; l.unitPrice = lineUnitPrice(l); return l; }); }
  function lineUnitPrice(line) {
    var item = itemById(line.productId);
    if (!item && line.unitPrice != null) return line.unitPrice;
    var total = item ? item.price : 0;
    Object.keys(line.modifiers || {}).forEach(function (groupId) {
      var group = groupById(groupId);
      if (!group) return;
      (line.modifiers[groupId] || []).forEach(function (optionId) {
        var option = optionById(group, optionId);
        if (option) total += option.price;
      });
    });
    return total;
  }
  function modifierSummary(line) {
    var labels = [];
    var item = itemById(line.productId);
    (item ? item.modifiers : Object.keys(line.modifiers || {})).forEach(function (groupId) {
      var group = groupById(groupId);
      if (!group) return;
      ((line.modifiers || {})[groupId] || []).forEach(function (optionId) {
        var option = optionById(group, optionId);
        if (option) labels.push(option.name);
      });
    });
    return labels.join(' · ');
  }
  function cartSummary(draft) {
    draft = draft || getDraft();
    var count = 0;
    var total = 0;
    draft.lines.forEach(function (line) {
      count += line.qty;
      total += lineUnitPrice(line) * line.qty;
    });
    return { count: count, total: total };
  }
  function signature(productId, modifiers, note) {
    var canonicalModifiers = {};
    Object.keys(modifiers || {}).sort().forEach(function (groupId) {
      canonicalModifiers[groupId] = (modifiers[groupId] || []).slice().sort();
    });
    return productId + '|' + JSON.stringify(canonicalModifiers) + '|' + (note || '').trim();
  }

  function validateModifiers(item, modifiers) {
    if (!item) return false;
    modifiers = modifiers || {};
    if (!Object.keys(modifiers).every(function (groupId) { return item.modifiers.indexOf(groupId) !== -1; })) return false;
    return item.modifiers.every(function (groupId) {
      var group = groupById(groupId);
      if (!group) return false;
      var selected = Array.isArray(modifiers[groupId]) ? modifiers[groupId] : [];
      if (!groupVisible(group, modifiers)) return selected.length === 0;
      if (group.required && selected.length === 0) return false;
      if (group.type === 'single' && selected.length > 1) return false;
      if (new Set(selected).size !== selected.length) return false;
      return selected.every(function (optionId) { return !!optionById(group, optionId); });
    });
  }

  /* ── Khuyến mãi & voucher ─────────────────────────────────────────── */
  function drinkCount(lines) {
    return lines.reduce(function (sum, line) {
      var item = itemById(line.productId);
      return sum + (item && DRINK_CATEGORIES.indexOf(item.category) !== -1 ? line.qty : 0);
    }, 0);
  }
  function offerDiscount(offer, subtotal, lines) {
    if (!offer) return { amount: 0, ok: false, reason: '' };
    if (offer.minSubtotal && subtotal < offer.minSubtotal) {
      return { amount: 0, ok: false, reason: 'Mua thêm ' + formatVnd(offer.minSubtotal - subtotal) + ' để dùng' };
    }
    if (offer.minDrinks && drinkCount(lines) < offer.minDrinks) {
      return { amount: 0, ok: false, reason: 'Cần ít nhất ' + offer.minDrinks + ' đồ uống' };
    }
    var amount = 0;
    if (offer.type === 'free-drink') {
      var prices = [];
      lines.forEach(function (line) {
        var item = itemById(line.productId);
        if (item && DRINK_CATEGORIES.indexOf(item.category) !== -1) prices.push(lineUnitPrice(line));
      });
      if (!prices.length) return { amount: 0, ok: false, reason: 'Cần có ít nhất 1 đồ uống' };
      amount = Math.min(Math.max.apply(null, prices), offer.maxDiscount || Infinity);
    } else if (offer.percent) {
      amount = Math.floor(subtotal * offer.percent / 100);
      if (offer.maxDiscount) amount = Math.min(amount, offer.maxDiscount);
    } else if (offer.amount) {
      amount = offer.amount;
    }
    amount = Math.min(amount, subtotal);
    return { amount: amount, ok: amount > 0, reason: amount > 0 ? '' : 'Không áp dụng được cho đơn này' };
  }
  function bestAutoPromotion(subtotal, lines) {
    var best = null;
    (data.autoPromotions || []).filter(channelAllowed).forEach(function (promo) {
      var result = offerDiscount(promo, subtotal, lines);
      if (result.ok && (!best || result.amount > best.amount)) best = { id: promo.id, title: promo.title, desc: promo.desc, amount: result.amount };
    });
    return best;
  }
  function nextAutoPromotionHint(subtotal, lines) {
    var hint = null;
    (data.autoPromotions || []).filter(channelAllowed).forEach(function (promo) {
      var result = offerDiscount(promo, subtotal, lines);
      if (!result.ok && !hint) hint = promo.title + ' — ' + result.reason.toLowerCase();
    });
    return hint;
  }
  function usedPersonalVouchers() { return read(USED_PV_KEY, []); }
  function setPersonalVoucherUsed(id, used) {
    var list = usedPersonalVouchers().filter(function (x) { return x !== id; });
    if (used) list.push(id);
    write(USED_PV_KEY, list);
  }
  function walletVouchers() {
    var loyalty = window.COSMO8_LOYALTY;
    if (!loyalty) return [];
    return loyalty.getState().vouchers.filter(function (v) { return !v.used && !loyalty.isExpired(v); }).map(function (v) {
      var value = v.points ? loyalty.vndForPoints(v.points) : (parseInt(String(v.value || '0'), 10) || 0) * 1000;
      return { id: 'wallet:' + v.id, walletId: v.id, source: 'wallet', title: 'Voucher đổi điểm ' + formatVnd(value), desc: 'Đổi từ ' + (v.points || 0).toLocaleString('vi-VN') + ' điểm', amount: value, expiresAt: v.expiresAt, daysLeft: loyalty.daysLeft(v), scopeLabel: 'Cafe & mỹ phẩm · dùng kèm voucher khác' };
    });
  }
  /* Danh sách voucher riêng của khách: voucher seed + voucher đổi điểm trong ví. */
  function availableVouchers() {
    var used = usedPersonalVouchers();
    var personal = (data.personalVouchers || []).filter(function (v) { return used.indexOf(v.id) === -1; }).filter(channelAllowed).filter(function (v) { return !window.COSMO8_LOYALTY || window.COSMO8_LOYALTY.tierAllows(v); }).map(function (v) {
      return Object.assign({ source: 'personal', scope: 'cafe', stack: false, scopeLabel: 'Chỉ cafe · chọn 1, dùng kèm voucher đổi điểm' }, v);
    });
    return personal.concat(walletVouchers());
  }
  function resolveSelectedOffer(selection) {
    if (!selection) return null;
    if (selection.kind === 'code') {
      var code = data.promoCodes[String(selection.code || '').toUpperCase()];
      if (code && !channelAllowed(code)) return { source: 'code', id: 'code:' + code.code, code: code.code, title: code.title, notAllowed: true };
      return code ? Object.assign({ source: 'code', id: 'code:' + code.code }, code) : null;
    }
    return availableVouchers().find(function (v) { return v.id === selection.id; }) || null;
  }
  /* Tính tiền: tạm tính − KM chung (tự động, mức tốt nhất) − 1 voucher/mã của khách. */
  /* v1.2: voucher đổi điểm dùng KÈM được với 1 voucher/mã khác (pointSel = { id: 'wallet:…' }). */
  function computeTotals(lines, selection, pointSel) {
    if (selection && selection.kind === 'voucher' && String(selection.id).indexOf('wallet:') === 0) { if (!pointSel) pointSel = { id: selection.id }; selection = null; }
    var subtotal = lines.reduce(function (sum, line) { return sum + lineUnitPrice(line) * line.qty; }, 0);
    var auto = bestAutoPromotion(subtotal, lines);
    var afterAuto = subtotal - (auto ? auto.amount : 0);
    var offer = resolveSelectedOffer(selection);
    var voucher = null;
    var voucherError = '';
    if (offer && offer.notAllowed) voucherError = CHANNEL === 'onsite' ? 'Mã này không áp dụng cho đặt món tại quán' : 'Mã này không áp dụng cho đặt trước qua app';
    else if (offer) {
      var result = offerDiscount(offer, subtotal, lines);
      if (result.ok) voucher = { id: offer.id, source: offer.source, walletId: offer.walletId, code: offer.code, title: offer.title, amount: Math.min(result.amount, afterAuto) };
      else voucherError = result.reason;
    }
    var afterVoucher = Math.max(0, afterAuto - (voucher ? voucher.amount : 0));
    var pointVoucher = null;
    /* v2.4.0 — SRS BR-VOU-01: 1 voucher mỗi đơn (voucher riêng/mã HOẶC voucher đổi điểm) — đã có voucher riêng thì bỏ voucher đổi điểm. */
    if (pointSel && pointSel.id && !(selection && voucher)) {
      var pv = walletVouchers().find(function (v) { return v.id === pointSel.id; });
      if (pv && afterVoucher > 0) pointVoucher = { id: pv.id, source: 'wallet', walletId: pv.walletId, title: pv.title, amount: Math.min(pv.amount, afterVoucher) };
    }
    var total = Math.max(0, afterVoucher - (pointVoucher ? pointVoucher.amount : 0));
    return {
      pointVoucher: pointVoucher,
      subtotal: subtotal,
      autoPromotion: auto,
      autoHint: auto ? null : nextAutoPromotionHint(subtotal, lines),
      voucher: voucher,
      voucherError: voucherError,
      discount: subtotal - total,
      total: total,
      pointsEarned: window.COSMO8_LOYALTY && window.COSMO8_LOYALTY.pointsFor ? window.COSMO8_LOYALTY.pointsFor(total) : Math.floor(total / (data.pointsPerVnd || 10000))
    };
  }
  function consumeVoucher(voucher) {
    if (!voucher) return;
    if (voucher.source === 'personal') setPersonalVoucherUsed(voucher.id, true);
    if (voucher.source === 'wallet' && window.COSMO8_LOYALTY) window.COSMO8_LOYALTY.markUsed(voucher.walletId);
  }
  function returnVoucher(voucher, by) {
    if (!voucher) return false;
    if (voucher.source === 'personal') { setPersonalVoucherUsed(voucher.id, false); return true; }
    if (voucher.source === 'wallet' && window.COSMO8_LOYALTY && window.COSMO8_LOYALTY.restoreVoucher) return window.COSMO8_LOYALTY.restoreVoucher(voucher.walletId, by);
    return false;
  }
  function paymentMethodById(id) { return (data.paymentMethods || []).find(function (m) { return m.id === id; }); }

  /* ── Giờ nhận đơn ─────────────────────────────────────────
     v2.2.0 — Đồ uống chỉ đặt TRONG NGÀY và TRONG GIỜ MỞ CỬA của chi nhánh:
       • thời điểm đặt đơn phải nằm trong giờ mở–đóng cửa hôm nay (trước giờ mở / sau giờ đóng → không nhận đơn);
       • giờ lấy nước (lấy ngay hoặc hẹn giờ) cũng phải nằm trong giờ mở cửa hôm nay, và cách hiện tại ít nhất bằng thời gian pha.
       • Không còn đặt trước cho ngày khác.
     Demo: localStorage 'cosmo8-demo-now' = 'HH:MM' để giả lập giờ hiện tại. */
  var DEMO_NOW_KEY = 'cosmo8-demo-now';
  function toMin(hhmm) { var p = String(hhmm || '').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function fromMin(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function nowMinutes() {
    var demo = null;
    try { demo = localStorage.getItem(DEMO_NOW_KEY); } catch (e) {}
    if (demo && /^\d\d:\d\d$/.test(demo)) return toMin(demo);
    var d = new Date(); return d.getHours() * 60 + d.getMinutes();
  }
  function orderWindow(store) {
    var open = toMin(store.open || '07:00'), close = toMin(store.close || '22:00');
    return { open: open, close: close, start: open, end: close };
  }
  function orderingStatus(store) {
    var w = orderWindow(store), now = nowMinutes(), hours = fromMin(w.start) + '–' + fromMin(w.end);
    if (now < w.start) return { ok: false, closed: 'before', now: now, window: w, reason: 'Quầy chưa mở cửa. Chỉ nhận đơn trong giờ mở cửa hôm nay (' + hours + ').' };
    if (now >= w.end) return { ok: false, closed: 'after', now: now, window: w, reason: 'Quầy đã đóng cửa hôm nay (' + hours + '). Đồ uống chỉ đặt được trong ngày, trong giờ mở cửa.' };
    var earliest = Math.ceil((now + (store.prepMin || 15)) / 5) * 5;
    if (earliest > w.end) return { ok: false, closed: 'late', now: now, window: w, reason: 'Không kịp pha trước giờ đóng cửa ' + fromMin(w.end) + '. Đồ uống chỉ đặt được trong giờ mở cửa hôm nay.' };
    return { ok: true, now: now, window: w, earliest: earliest, firstSlot: false, beforeOpen: false, canSchedule: Math.ceil(earliest / 15) * 15 <= w.end };
  }
  /* v2.2.0: chỉ hẹn giờ trong hôm nay (trước đây cho đặt trước tối đa 3 ngày). */
  var MAX_AHEAD_DAYS = 0;
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoDay(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayIso() { return isoDay(new Date()); }
  function dayOffset(date) {
    if (!date) return 0;
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date); if (!p) return NaN;
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var d = new Date(+p[1], +p[2] - 1, +p[3]);
    return Math.round((d - t) / 864e5);
  }
  var WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  function dayLabel(date) {
    var off = dayOffset(date);
    if (!off) return 'Hôm nay';
    if (off === 1) return 'Ngày mai';
    var p = date.split('-');
    return WD[new Date(+p[0], +p[1] - 1, +p[2]).getDay()] + ', ' + p[2] + '/' + p[1];
  }
  function pickupDays(store) {
    var d = new Date(), iso = isoDay(d);
    return [{ date: iso, label: dayLabel(iso), short: 'Nay', day: pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1), slots: pickupSlots(store, iso) }];
  }
  function validatePickupTime(store, hhmm, date) {
    var off = dayOffset(date);
    if (isNaN(off) || off < 0) return { ok: false, reason: 'Không thể hẹn giờ trong quá khứ.' };
    if (off > 0) return { ok: false, reason: 'Đồ uống chỉ đặt và hẹn lấy trong hôm nay.' };
    var st = orderingStatus(store);
    if (!st.ok) return { ok: false, reason: st.reason };
    if (!/^\d{1,2}:\d{2}$/.test(String(hhmm || ''))) return { ok: false, reason: 'Vui lòng chọn giờ nhận món.' };
    var t = toMin(hhmm);
    if (t < st.now) return { ok: false, reason: 'Không thể hẹn giờ trong quá khứ.' };
    if (t < st.window.start || t > st.window.end) return { ok: false, reason: 'Giờ lấy phải trong giờ mở cửa ' + fromMin(st.window.start) + '–' + fromMin(st.window.end) + '.' };
    if (t < st.earliest) return { ok: false, reason: 'Sớm nhất có thể nhận lúc ' + fromMin(Math.ceil(st.earliest / 15) * 15) + '.' };
    return { ok: true, time: fromMin(t), date: todayIso() };
  }
  function pickupSlots(store, date) {
    var slots = [], t;
    if (dayOffset(date) !== 0) return [];
    var st = orderingStatus(store);
    if (!st.ok) return [];
    for (t = Math.ceil(st.earliest / 15) * 15; t <= st.window.end; t += 15) slots.push(fromMin(t));
    return slots;
  }

  /* ── Điều kiện thanh toán tiền mặt khi nhận ───────────────
     Cho phép khi khách: (a) đã có ≥ 1 đơn đặt nước online thành công (đã thanh toán online & hoàn thành), hoặc
     (b) đã từng tích điểm / phát sinh giao dịch với COSMO8. Demo: 'cosmo8-demo-newcustomer' = '1' giả lập khách mới. */
  var DEMO_NEW_KEY = 'cosmo8-demo-newcustomer';
  function isDemoNewCustomer() { try { return localStorage.getItem(DEMO_NEW_KEY) === '1'; } catch (e) { return false; } }
  function codEligibility() {
    var onlineDone = read(ORDERS_KEY, []).filter(function (o) { return o.status === 'done' && o.payment && o.payment.online; }).length;
    if (onlineDone > 0) return { ok: true, basis: 'Đã có ' + onlineDone + ' đơn đặt nước online thành công' };
    if (!isDemoNewCustomer() && window.COSMO8_LOYALTY) {
      var ls = window.COSMO8_LOYALTY.getState();
      var earned = ls.balance > 0 || ls.transactions.some(function (t) { return t.type === 'EARN'; });
      if (earned) return { ok: true, basis: 'Đã có giao dịch tích điểm tại COSMO8' };
    }
    return { ok: false, reason: 'Tiền mặt khi nhận chỉ áp dụng cho khách đã có ít nhất 1 đơn online thành công hoặc đã từng tích điểm tại COSMO8.' };
  }

  var state = {
    getDraft: getDraft,
    /* Đổi cửa hàng vẫn giữ giỏ; món không phục vụ ở cửa hàng mới sẽ bị bỏ (UI hỏi xác nhận trước). */
    unavailableLinesFor: function (storeId, draft) {
      draft = draft || getDraft();
      return draft.lines.filter(function (line) { return !isAvailable(storeId, line.productId); });
    },
    selectStore: function (storeId) {
      storeId = canonicalStoreId(storeId);
      var store = storeById(storeId);
      if (!store || !store.cafeEnabled || !store.isOpen) throw new Error('Cửa hàng này hiện chưa nhận đơn.');
      var draft = getDraft();
      var removed = draft.lines.filter(function (line) { return !isAvailable(storeId, line.productId); });
      draft.lines = draft.lines.filter(function (line) { return isAvailable(storeId, line.productId); });
      draft.storeId = storeId;
      saveDraft(draft);
      return Object.assign(getDraft(), { removed: removed });
    },
    clearDraft: function () { return write(DRAFT_KEY, emptyDraft()); },
    addLine: function (productId, modifiers, note, qty) {
      var product = itemById(productId);
      var draft = getDraft();
      if (!draft.storeId) throw new Error('Hãy chọn cửa hàng trước khi thêm món.');
      if (!product || !isAvailable(draft.storeId, productId)) throw new Error('Món này hiện tạm hết tại cửa hàng đã chọn.');
      modifiers = normalizeModifiers(product, modifiers);
      if (!validateModifiers(product, modifiers)) throw new Error('Vui lòng chọn đủ các tùy chọn bắt buộc.');
      qty = Number(qty || 1);
      if (!Number.isInteger(qty) || qty < 1) throw new Error('Số lượng món phải là số nguyên dương.');
      var key = signature(productId, modifiers, note);
      var existing = draft.lines.find(function (line) { return line.signature === key; });
      if (existing) {
        existing.qty += qty;
        existing.addedAt = Date.now();
      } else {
        draft.lines.push({
          lineId: 'line-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          signature: key,
          productId: productId,
          modifiers: clone(modifiers),
          note: (note || '').trim(),
          qty: qty,
          addedAt: Date.now()
        });
      }
      return saveDraft(draft);
    },
    updateLineQty: function (lineId, qty) {
      var draft = getDraft();
      var line = draft.lines.find(function (entry) { return entry.lineId === lineId; });
      if (!line) return draft;
      if (qty <= 0) draft.lines = draft.lines.filter(function (entry) { return entry.lineId !== lineId; });
      else line.qty = qty;
      return saveDraft(draft);
    },
    removeLine: function (lineId) { return this.updateLineQty(lineId, 0); },
    linesForProduct: function (productId, draft) {
      draft = draft || getDraft();
      return draft.lines.filter(function (line) { return line.productId === productId; });
    },
    productQty: function (productId, draft) {
      return this.linesForProduct(productId, draft).reduce(function (sum, line) { return sum + line.qty; }, 0);
    },
    /* v1.4: đơn online chưa thanh toán ở trạng thái "Chờ thanh toán" (chưa gửi quầy); quá hạn → tự hủy, trả voucher. */
    getOrders: function () {
      cleanupLegacy();
      var list = read(ORDERS_KEY, []), changed = false, nowMs = Date.now();
      list.forEach(function (o) {
        if (o.status === 'awaiting_payment' && o.payment && o.payment.expiresAt && Date.parse(o.payment.expiresAt) < nowMs) {
          o.status = 'cancelled'; o.cancelReason = 'Quá hạn thanh toán'; o.cancelledBy = 'payment'; o.cancelledAt = new Date().toISOString();
          o.voucherReturned = returnVoucher(o.voucher, 'payment'); if (o.pointVoucher) o.voucherReturned = returnVoucher(o.pointVoucher, 'payment') || o.voucherReturned;
          o.payment.status = 'failed'; o.history = (o.history || []).concat([{ status: 'cancelled', at: o.cancelledAt }]); changed = true;
          if (window.COSMO8_NOTIFY && isMine(o)) { try { window.COSMO8_NOTIFY.orderStatus(o, 'cafe', 'awaiting_payment'); } catch (e) {} }
        }
      });
      /* v2.0.0 — Bản demo tự chạy luồng chính (thay nút demo phía cửa hàng/nhân viên): mỗi bước cách 5 giây
         Đã đặt → (tiền mặt tại quán: đã thu tiền) → Thực hiện món → Sẵn sàng → Hoàn thành.
         Tính theo mốc thời gian lưu trong đơn nên mở màn nào (Trang chủ, theo dõi đơn, lịch sử) cũng ra cùng kết quả. */
      var moved = [];
      list.forEach(function (o) {
        if (['placed', 'making', 'ready'].indexOf(o.status) === -1 || !o.payment || o.payment.status === 'pending') return;
        for (var guard = 0; guard < 6; guard += 1) {
          var hist = o.history || [], lastAt = hist.length ? Date.parse(hist[hist.length - 1].at) : Date.parse(o.createdAt);
          if (o.payment.paidAt) lastAt = Math.max(lastAt, Date.parse(o.payment.paidAt) || 0);
          if (nowMs - lastAt < AUTO_STEP_MS) break;
          var at = new Date(lastAt + AUTO_STEP_MS).toISOString(), prev = o.status;
          if (o.payment.status === 'pending_collection') {
            o.payment.status = 'paid_cash'; o.payment.paidAt = at; o.payment.collectedBy = 'auto';
            o.events = (o.events || []).concat([{ type: 'CASH_COLLECTED', at: at, actor: 'auto', source: 'demo-auto' }]);
            changed = true; continue;
          }
          var next = { placed: 'making', making: 'ready', ready: 'done' }[o.status];
          if (!next) break;
          o.status = next; o.history = hist.concat([{ status: next, at: at }]);
          moved.push({ o: o, prev: prev }); changed = true;
          if (next === 'done') break;
        }
      });
      /* Tích điểm cho đơn hoàn thành (chờ tới khi trang đã nạp module điểm). */
      list.forEach(function (o) {
        if (o.status === 'done' && !o.pointsCredited && window.COSMO8_LOYALTY && window.cafeOrderService) { window.cafeOrderService.creditPoints(o); changed = true; }
      });
      if (changed) write(ORDERS_KEY, list);
      /* v2.2.0: đơn chuyển trạng thái ngay lúc trang đang tải (module thông báo chưa nạp) → chờ DOMContentLoaded rồi mới báo, không bỏ sót biểu ngữ. */
      moved.forEach(function (m) {
        if (!isMine(m.o)) return;
        var fire = function () { if (window.COSMO8_NOTIFY) { try { var st = storeById(m.o.storeId); window.COSMO8_NOTIFY.orderStatus(m.o, 'cafe', m.prev, st && (st.shortName || st.name)); } catch (e) {} } };
        if (window.COSMO8_NOTIFY || document.readyState !== 'loading') fire(); else document.addEventListener('DOMContentLoaded', fire);
      });
      return list;
    },
    getOrder: function (orderId) {
      return this.getOrders().find(function (order) { return order.id === orderId; }) || null;
    },
    saveOrder: function (order) {
      var orders = this.getOrders();
      var index = orders.findIndex(function (entry) { return entry.id === order.id; });
      var prevStatus = index === -1 ? null : orders[index].status;
      if (index === -1) orders.unshift(order); else orders[index] = order;
      write(ORDERS_KEY, orders);
      /* Thông báo khi trạng thái đơn đổi (đã đặt, đang làm, sẵn sàng, hoàn thành, hủy). */
      if (window.COSMO8_NOTIFY && isMine(order)) { try { var st = storeById(order.storeId); window.COSMO8_NOTIFY.orderStatus(order, 'cafe', prevStatus, st && (st.shortName || st.name)); } catch (e) {} }
      return clone(order);
    },
    /* Khôi phục các món của một đơn cũ vào giỏ (Đặt lại). Món đã hết sẽ bị bỏ qua. */
    restoreDraftFromOrder: function (order) {
      var store = storeById(order.storeId);
      if (!store || !store.isOpen) throw new Error('Cửa hàng này hiện chưa nhận đơn.');
      var lines = order.lines.filter(function (line) { return isAvailable(order.storeId, line.productId); }).map(function (line) {
        return Object.assign(clone(line), { lineId: 'line-' + Date.now() + '-' + Math.floor(Math.random() * 1000) });
      });
      saveDraft({ storeId: canonicalStoreId(order.storeId), lines: lines });
      return lines.length;
    },
    itemById: itemById,
    storeById: storeById,
    canonicalStoreId: canonicalStoreId,
    groupById: groupById,
    groupVisible: groupVisible,
    isAvailable: isAvailable,
    lineUnitPrice: lineUnitPrice,
    lineName: lineName,
    modifierSummary: modifierSummary,
    cartSummary: cartSummary,
    validateModifiers: validateModifiers,
    computeTotals: computeTotals,
    availableVouchers: availableVouchers,
    resolveSelectedOffer: resolveSelectedOffer,
    offerDiscount: offerDiscount,
    paymentMethodById: paymentMethodById,
    formatVnd: formatVnd,
    orderingStatus: orderingStatus,
    validatePickupTime: validatePickupTime,
    pickupSlots: pickupSlots,
    pickupDays: pickupDays,
    dayLabel: dayLabel,
    dayOffset: dayOffset,
    todayIso: todayIso,
    MAX_AHEAD_DAYS: MAX_AHEAD_DAYS,
    nowMinutes: nowMinutes,
    fromMin: fromMin,
    codEligibility: codEligibility,
    isDemoNewCustomer: isDemoNewCustomer,
    setDemoNewCustomer: function (on) { try { if (on) localStorage.setItem(DEMO_NEW_KEY, '1'); else localStorage.removeItem(DEMO_NEW_KEY); } catch (e) {} },
    getDemoNow: function () { try { return localStorage.getItem(DEMO_NOW_KEY) || ''; } catch (e) { return ''; } },
    setDemoNow: function (v) { try { if (v) localStorage.setItem(DEMO_NOW_KEY, v); else localStorage.removeItem(DEMO_NOW_KEY); } catch (e) {} },
    currentCustomerId: currentCustomerId,
    /* v2.0.5 — "Dành cho bạn": top món chính khách này hay đặt nhất (12 tháng gần nhất; đơn đã hủy / chưa thanh toán không tính).
       Xếp theo tổng số ly đã đặt, bằng nhau thì món đặt gần đây hơn lên trước. Trả về mảng productId. */
    topDrinks: function (n) {
      var since = Date.now() - 365 * 864e5, stat = {};
      this.getOrders().forEach(function (o) {
        if (!isMine(o) || o.status === 'cancelled' || o.status === 'awaiting_payment') return;
        var at = Date.parse(o.createdAt) || 0; if (at < since) return;
        (o.lines || []).forEach(function (l) {
          if (!itemById(l.productId)) return;
          var x = stat[l.productId] || (stat[l.productId] = { id: l.productId, qty: 0, last: 0 });
          x.qty += l.qty || 1; x.last = Math.max(x.last, at);
        });
      });
      return Object.keys(stat).map(function (k) { return stat[k]; }).sort(function (a, b) { return b.qty - a.qty || b.last - a.last; }).slice(0, n || 3).map(function (x) { return x.id; });
    },
    channel: CHANNEL,
    statusLabel: function (status) {
      return { awaiting_payment: 'Chờ thanh toán', placed: 'Đã đặt', making: 'Thực hiện món', ready: 'Sẵn sàng', done: 'Hoàn thành', cancelled: 'Đã hủy' }[status] || 'Đã đặt';
    }
  };

  var nextOrderCode = function (prefix) {
    /* v2.4.0 — SRS BR-ORD-03: mã đơn = tiền tố (C8C đặt nước · C8S Silence Order · C8M mỹ phẩm) + YYMMDD + số thứ tự 4 chữ số trong ngày của loại đơn, bắt đầu 0001. */
    var d = new Date(), ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var key = 'cosmo8-order-seq-v1', seq = {};
    try { seq = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
    var k = prefix + '-' + ymd, n = (seq[k] || 0) + 1; seq[k] = n;
    try { localStorage.setItem(key, JSON.stringify(seq)); } catch (e) {}
    return k + '-' + String(n).padStart(4, '0');
  };
  function makeOrderId() { return nextOrderCode(CHANNEL === 'onsite' ? 'C8S' : 'C8C'); }

  /* Ghi chú thanh toán: online → payment.status 'pending' tới khi cổng trả kết quả; COD → 'cod'. */
  window.cafeOrderState = state;
  window.cafeOrderService = {
    getStores: function () { return Promise.resolve(clone(data.stores.filter(function (store) { return store.cafeEnabled; }))); },
    /* Trả về toàn bộ menu, kèm cờ `available` để món tạm hết vẫn hiển thị (mờ). */
    getMenu: function (storeId) {
      storeId = canonicalStoreId(storeId);
      return Promise.resolve(clone(data.menuItems).map(function (item) {
        item.available = isAvailable(storeId, item.id);
        return item;
      }));
    },
    placeOrder: function (idempotencyKey, checkout) {
      idempotencyKey = idempotencyKey || ('order-' + Date.now());
      checkout = checkout || {};
      var existing = state.getOrders().find(function (order) { return order.idempotencyKey === idempotencyKey; });
      if (existing) return Promise.resolve(clone(existing));
      if (inFlightOrders[idempotencyKey]) return inFlightOrders[idempotencyKey];
      var draft = state.getDraft();
      var store = storeById(draft.storeId);
      if (!store || !store.isOpen) return Promise.reject(new Error('Cửa hàng này hiện chưa nhận đơn.'));
      if (!draft.lines.length) return Promise.reject(new Error('Đơn của bạn đang trống.'));
      var validLines = draft.lines.every(function (line) {
        var item = itemById(line.productId);
        return isAvailable(draft.storeId, line.productId) && validateModifiers(item, line.modifiers) && Number.isInteger(line.qty) && line.qty > 0;
      });
      if (!validLines) return Promise.reject(new Error('Đơn của bạn có món hiện đã tạm hết. Vui lòng kiểm tra lại giỏ hàng.'));
      var method = paymentMethodById(checkout.paymentMethod || 'vietqr') || paymentMethodById('vietqr');
      var orderSt = orderingStatus(store);
      var pickup;
      if (checkout.pickup && checkout.pickup.mode === 'scheduled') {
        var pv = validatePickupTime(store, checkout.pickup.time, checkout.pickup.date);
        if (!pv.ok) return Promise.reject(new Error(pv.reason));
        pickup = { mode: 'scheduled', time: pv.time, date: pv.date, dateLabel: dayLabel(pv.date) };
      } else {
        if (!orderSt.ok) return Promise.reject(new Error(orderSt.reason));
        pickup = { mode: 'asap', time: fromMin(orderSt.earliest) };
      }
      var totals = computeTotals(draft.lines, checkout.voucherSelection || null, checkout.pointSelection || null);
      var zero = totals.total <= 0;
      if (!method.online && !zero) {
        var cod = codEligibility();
        if (!cod.ok) return Promise.reject(new Error(cod.reason));
      }
      var payNow = !!method.online && !zero;
      var st0 = payNow ? 'awaiting_payment' : 'placed';
      var summary = cartSummary(draft);
      var now = new Date().toISOString();
      var order = {
        id: makeOrderId(),
        pickupCode: 'C8-' + String(Math.floor(100 + Math.random() * 900)),
        callName: String(checkout.callName || '').replace(/\s+/g, ' ').trim().slice(0, 30),
        storeId: draft.storeId,
        lines: snapshotLines(draft.lines),
        itemCount: summary.count,
        subtotal: totals.subtotal,
        autoPromotion: totals.autoPromotion,
        voucher: totals.voucher,
        pointVoucher: totals.pointVoucher,
        discount: totals.discount,
        total: totals.total,
        pointsEarned: totals.pointsEarned,
        pointsCredited: false,
        pickupMode: 'counter',
        vatInvoice: checkout.vatInvoice || null,
        pickup: pickup,
        idempotencyKey: idempotencyKey,
        status: st0,
        payment: zero
          ? { method: 'none', label: 'Không cần thanh toán (0đ)', online: false, status: 'paid', zeroTotal: true, paidAt: now, expiresAt: null }
          : {
          method: method.id,
          label: method.name,
          online: !!method.online,
          status: method.online ? 'pending' : 'cod',
          expiresAt: method.online ? new Date(Date.now() + 10 * 60 * 1000).toISOString() : null
        },
        history: [{ status: st0, at: now }],
        createdAt: now
      };
      inFlightOrders[idempotencyKey] = new Promise(function (resolve) {
        setTimeout(function () {
          consumeVoucher(order.voucher); consumeVoucher(order.pointVoucher);
          state.saveOrder(order);
          state.clearDraft();
          resolve(clone(order));
          delete inFlightOrders[idempotencyKey];
        }, 700);
      });
      return inFlightOrders[idempotencyKey];
    },
    /* Kết quả từ cổng thanh toán (giả lập). */
    markPaid: function (orderId, detail) {
      var order = state.getOrder(orderId);
      if (!order || order.status === 'cancelled') return order;
      order.payment.status = 'paid';
      order.payment.paidAt = new Date().toISOString();
      order.payment.detail = detail || null;
      if (order.status === 'awaiting_payment') { order.status = 'placed'; order.history = (order.history || []).concat([{ status: 'placed', at: order.payment.paidAt }]); }
      return state.saveOrder(order);
    },
    failPayment: function (orderId, reason) {
      return this.cancelOrder(orderId, reason || 'Thanh toán bị từ chối', 'payment');
    },
    /* Hủy đơn: trả voucher; đơn đã thanh toán online → ghi nhận hoàn tiền. */
    cancelOrder: function (orderId, reason, by) {
      var order = state.getOrder(orderId);
      if (!order) return null;
      if (order.status !== 'placed' && order.status !== 'awaiting_payment' && by === 'customer') throw new Error('Cửa hàng đã xác nhận đơn, không thể tự hủy. Vui lòng gọi cửa hàng để được hỗ trợ.');
      if (order.status === 'cancelled' || order.status === 'done') return order;
      /* Quán chỉ được hủy khi chưa xác nhận đơn (Đã đặt / Chờ thanh toán). Sau khi xác nhận, đơn phải được thực hiện. */
      if (by === 'store' && order.status !== 'placed' && order.status !== 'awaiting_payment') throw new Error('Cửa hàng chỉ có thể hủy đơn khi chưa xác nhận.');
      order.status = 'cancelled';
      order.cancelReason = reason || 'Đơn đã bị hủy';
      order.cancelledBy = by || 'store';
      order.cancelledAt = new Date().toISOString();
      order.voucherReturned = returnVoucher(order.voucher, order.cancelledBy);
      if (order.pointVoucher) order.voucherReturned = returnVoucher(order.pointVoucher, order.cancelledBy) || order.voucherReturned;
      if (order.payment.status === 'paid_cash') order.payment.status = 'refund_cash_pending';
      else if (order.payment.status === 'pending_collection') order.payment.status = 'not_collected';
      else if (order.payment.status === 'paid' && !order.payment.zeroTotal) order.payment.status = 'refunding';
      else if (order.payment.status === 'pending') order.payment.status = 'failed';
      order.history = (order.history || []).concat([{ status: 'cancelled', at: order.cancelledAt }]);
      return state.saveOrder(order);
    },
    progressOrder: function (orderId) {
      var order = state.getOrder(orderId);
      if (!order) return null;
      /* v1.9.0: đơn tiền mặt tại quán chưa thu tiền → cửa hàng chưa được xác nhận/bắt đầu pha. */
      if ((order.payment && (order.payment.status === 'pending' || order.payment.status === 'pending_collection')) || order.status === 'awaiting_payment') return order;
      var statuses = ['placed', 'making', 'ready', 'done'];
      var index = statuses.indexOf(order.status);
      if (index >= 0 && index < statuses.length - 1) {
        order.status = statuses[index + 1];
        order.history = (order.history || []).concat([{ status: order.status, at: new Date().toISOString() }]);
        if (order.status === 'done') this.creditPoints(order);
        state.saveOrder(order);
      }
      return order;
    },
    setStatus: function (orderId, status) {
      var order = state.getOrder(orderId);
      if (!order || order.status === 'cancelled') return order;
      var statuses = ['placed', 'making', 'ready', 'done'];
      while (order && statuses.indexOf(order.status) < statuses.indexOf(status)) {
        var before = order.status;
        order = this.progressOrder(orderId);
        if (order.payment && (order.payment.status === 'pending' || order.payment.status === 'pending_collection')) break;
        if (order.status === before) break;
      }
      return order;
    },
    /* Đổi phương thức thanh toán online ngay trên đơn đang chờ thanh toán (giữ nguyên hạn 10 phút). */
    changePaymentMethod: function (orderId, methodId) {
      var order = state.getOrder(orderId);
      if (!order || order.status !== 'awaiting_payment') throw new Error('Đơn không còn ở trạng thái chờ thanh toán.');
      var m = paymentMethodById(methodId);
      if (!m || !m.online) throw new Error('Phương thức thanh toán không hợp lệ.');
      order.payment.method = m.id; order.payment.label = m.name;
      return state.saveOrder(order);
    },
    /* ── v1.9.0 Đặt món tại quán (Silence Order) ──────────────────────────
       Đơn kênh SILENCE_QR: gắn tài khoản + vị trí phục vụ hiện tại (có thể bị ghi đè khi cùng tài khoản quét QR mới).
       Online: Chờ thanh toán → Đã đặt khi cổng xác nhận. Tiền mặt: Đã đặt + pending_collection; nhân viên xác nhận thu tiền
       rồi cửa hàng mới xác nhận đơn (progressOrder bị khóa). Không có hẹn giờ, không có bước giao món. */
    placeOnsiteOrder: function (idempotencyKey, checkout) {
      idempotencyKey = idempotencyKey || ('onsite-' + Date.now());
      checkout = checkout || {};
      var existing = state.getOrders().find(function (order) { return order.idempotencyKey === idempotencyKey; });
      if (existing) return Promise.resolve(clone(existing));
      if (inFlightOrders[idempotencyKey]) return inFlightOrders[idempotencyKey];
      var draft = state.getDraft();
      var store = storeById(draft.storeId);
      var loc = checkout.location;
      if (!checkout.customerId) return Promise.reject(new Error('Vui lòng đăng nhập để đặt món.'));
      if (!loc || !loc.stationId) return Promise.reject(new Error('Chưa xác định vị trí phục vụ. Vui lòng quét lại mã QR tại bàn/quầy.'));
      if (!store || checkout.onsiteOpen === false) return Promise.reject(new Error('Cửa hàng đang tạm ngừng nhận đơn tại quán.'));
      if (!draft.lines.length) return Promise.reject(new Error('Giỏ hàng đang trống.'));
      var bad = draft.lines.filter(function (line) { return !isAvailable(draft.storeId, line.productId); });
      if (bad.length) return Promise.reject(new Error('Có món vừa tạm hết: ' + bad.map(function (l) { var it = itemById(l.productId); return it ? it.name : 'Món'; }).join(', ') + '. Vui lòng sửa giỏ hàng.'));
      var totals = computeTotals(draft.lines, checkout.voucherSelection || null, checkout.pointSelection || null);
      if (checkout.expectedTotal != null && checkout.expectedTotal !== totals.total) {
        var err = new Error('Tổng tiền vừa thay đổi: ' + formatVnd(checkout.expectedTotal) + ' → ' + formatVnd(totals.total) + '. Vui lòng xem lại trước khi đặt.');
        err.code = 'TOTAL_CHANGED'; err.total = totals.total; return Promise.reject(err);
      }
      var zero = totals.total <= 0;
      var cash = checkout.paymentMethod === 'cash';
      var method = cash ? { id: 'cash', name: 'Tiền mặt', online: false } : paymentMethodById(checkout.paymentMethod);
      if (!zero && (!method || (!cash && !method.online))) return Promise.reject(new Error('Vui lòng chọn phương thức thanh toán.'));
      if (!zero && cash && checkout.presenceVerified === false) return Promise.reject(new Error('Không xác minh được bạn đang ở cửa hàng nên chưa thể chọn tiền mặt. Hãy dùng thanh toán online.'));
      var payNow = !zero && !cash;
      var st0 = payNow ? 'awaiting_payment' : 'placed';
      var summary = cartSummary(draft);
      var now = new Date().toISOString();
      var order = {
        id: makeOrderId(),
        orderChannel: 'SILENCE_QR',
        customerId: checkout.customerId,
        customerName: checkout.customerName || '',
        onsiteSessionId: checkout.sessionId || null,
        pickupCode: 'C8-' + String(Math.floor(100 + Math.random() * 900)),
        storeId: draft.storeId,
        lines: snapshotLines(draft.lines),
        itemCount: summary.count,
        subtotal: totals.subtotal,
        autoPromotion: totals.autoPromotion,
        voucher: totals.voucher,
        pointVoucher: totals.pointVoucher,
        discount: totals.discount,
        total: totals.total,
        pointsEarned: totals.pointsEarned,
        pointsCredited: false,
        pickupMode: 'onsite',
        pickup: { mode: 'onsite' },
        serviceLocation: clone(loc),
        locationUpdatedAt: now,
        idempotencyKey: idempotencyKey,
        status: st0,
        payment: zero
          ? { method: 'none', label: 'Không cần thanh toán (0đ)', online: false, status: 'paid', zeroTotal: true, paidAt: now, expiresAt: null }
          : cash
            ? { method: 'cash', label: 'Tiền mặt', online: false, status: 'pending_collection', expiresAt: null }
            : { method: method.id, label: method.name, online: true, status: 'pending', expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() },
        history: [{ status: st0, at: now }],
        events: [{ type: 'ORDER_CREATED', at: now, actor: checkout.customerId, source: 'app' }],
        createdAt: now
      };
      inFlightOrders[idempotencyKey] = new Promise(function (resolve) {
        setTimeout(function () {
          consumeVoucher(order.voucher); consumeVoucher(order.pointVoucher);
          state.saveOrder(order);
          state.clearDraft();
          resolve(clone(order));
          delete inFlightOrders[idempotencyKey];
        }, 600);
      });
      return inFlightOrders[idempotencyKey];
    },
    /* Nhân viên xác nhận đã thu tiền mặt tại bàn/quầy → mở khóa "Xác nhận đơn". */
    confirmCashPayment: function (orderId, staffId) {
      var order = state.getOrder(orderId);
      if (!order || order.status === 'cancelled') throw new Error('Đơn không còn hiệu lực.');
      if (order.payment.status !== 'pending_collection') return order;
      var now = new Date().toISOString();
      order.payment.status = 'paid_cash'; order.payment.paidAt = now; order.payment.collectedBy = staffId || 'staff-demo';
      order.payment.collectedAt = order.serviceLocation ? order.serviceLocation.label : '';
      order.events = (order.events || []).concat([{ type: 'CASH_COLLECTED', at: now, actor: staffId || 'staff-demo', source: 'staff' }]);
      return state.saveOrder(order);
    },
    /* Khách hủy sau khi đã đưa tiền mặt (trước khi quán xác nhận) → nhân viên hoàn tiền tại bàn/quầy rồi ghi nhận. */
    confirmCashRefund: function (orderId, staffId) {
      var order = state.getOrder(orderId);
      if (!order || order.payment.status !== 'refund_cash_pending') return order;
      var now = new Date().toISOString();
      order.payment.status = 'refunded_cash'; order.payment.refundedAt = now;
      order.events = (order.events || []).concat([{ type: 'CASH_REFUNDED', at: now, actor: staffId || 'staff-demo', source: 'staff' }]);
      return state.saveOrder(order);
    },
    /* Cùng tài khoản quét QR mới → ghi đè vị trí trên MỌI đơn tại quán chưa kết thúc (không giữ snapshot vị trí cũ). */
    updateOnsiteLocation: function (customerId, loc) {
      var list = state.getOrders(), now = new Date().toISOString(), changed = [];
      list.forEach(function (o) {
        if (o.orderChannel !== 'SILENCE_QR' || o.customerId !== customerId) return;
        if (o.status === 'done' || o.status === 'cancelled') return;
        o.serviceLocation = clone(loc); o.locationUpdatedAt = now;
        o.events = (o.events || []).concat([{ type: 'LOCATION_UPDATED', at: now, actor: customerId, source: 'qr-scan' }]);
        changed.push(o.id);
      });
      if (changed.length) write(ORDERS_KEY, list);
      return changed;
    },
    /* Demo: cổng không phản hồi quá 10 phút. */
    expirePayment: function (orderId) {
      var list = read(ORDERS_KEY, []);
      var o = list.find(function (x) { return x.id === orderId; });
      if (o && o.status === 'awaiting_payment') { o.payment.expiresAt = new Date(Date.now() - 1000).toISOString(); write(ORDERS_KEY, list); }
      return state.getOrder(orderId);
    },
    /* Tích điểm khi đơn Hoàn thành (một lần). COD được xem như đã thu tiền tại quầy. */
    creditPoints: function (order) {
      if (order.pointsCredited || !order.pointsEarned) return;
      if (!isMine(order)) { order.pointsCredited = true; return; } /* demo: điểm của tài khoản khác tích ở máy của họ */
      if (!window.COSMO8_LOYALTY || !window.COSMO8_LOYALTY.earn) return; /* v2.0.0: trang chưa nạp module điểm → tích sau */
      if (order.payment.status === 'cod') order.payment.status = 'paid-at-counter';
      if (window.COSMO8_LOYALTY && window.COSMO8_LOYALTY.earn) {
        var st0 = storeById(order.storeId);
        window.COSMO8_LOYALTY.earn(order.pointsEarned, order.id, { title: order.lines.map(function (l) { var it = itemById(l.productId); return it ? it.name : 'Món'; }).slice(0, 2).join(' + ') + (order.lines.length > 2 ? ' +' + (order.lines.length - 2) : ''), channel: 'cafe', amount: order.total, where: 'Đặt qua app · ' + (st0 ? st0.name.replace('COSMO8 ', '') : 'Cafe') });
      }
      order.pointsCredited = true;
    }
  };
})();
