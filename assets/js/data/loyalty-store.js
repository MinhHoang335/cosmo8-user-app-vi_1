/* COSMO8 prototype loyalty store.
   Keeps the point balance, wallet and transaction ledger in one atomic record. */
(function () {
  var KEY = 'cosmo8-loyalty-v3';
  var LEGACY_WALLET_KEY = 'cosmo8-wallet';
  var DEFAULT_BALANCE = 450;
  /* BR-05 LY9b: the points→VND rate is a Portal setting (`loyalty_policies.redemption`,
     read via GET /api/v1/promotion/loyalty-policy) — never a constant in the app.
     The prototype stands in for that response with one object; every price below
     is derived from it. */
  /* 2026-10-06 (BR-05 LY51a): rate + STEP + CAP — the shape of the published policy
     (dev policy v4: 100 points = 50,000 VND, step 100, cap 5,000). The redeem tab
     builds one card per step up to the cap from these numbers; no reward catalog.
     Prototype-only: ?rate_points= &rate_vnd= &step= &cap= try another policy. */
  var q = new URLSearchParams(window.location.search);
  function num(name, fallback) { var v = parseInt(q.get(name), 10); return v > 0 ? v : fallback; }
  var REDEMPTION = {
    rate_points: num('rate_points', 100),
    rate_vnd: num('rate_vnd', 10000),   /* v1.4: chính sách hiện hành 100 điểm = 10.000đ */
    step_points: num('step', 100),
    cap_points: num('cap', 5000)
  };
  /* Kept for older callers: the same rate under its previous names. */
  REDEMPTION.points_per_voucher = REDEMPTION.rate_points;
  REDEMPTION.voucher_value_vnd = REDEMPTION.rate_vnd;
  function vndForPoints(points) {
    return Math.floor(points * REDEMPTION.rate_vnd / REDEMPTION.rate_points);
  }
  function pointsForVnd(vnd) {
    return Math.ceil(vnd * REDEMPTION.rate_points / REDEMPTION.rate_vnd);
  }
  /* LY51a: start at one step, add a step for each next card, stop at the cap. */
  function levels() {
    var out = [];
    for (var pts = REDEMPTION.step_points; pts <= REDEMPTION.cap_points; pts += REDEMPTION.step_points) {
      out.push({ points: pts, vnd: vndForPoints(pts) });
    }
    return out;
  }

  /* v1.4 — Gợi ý mức đổi điểm tại thanh toán: chỉ các mức ≤ số tiền còn phải trả; nếu không mức nào vừa, trả về mức nhỏ nhất kèm cảnh báo mất phần dư. */
  function redeemOptions(remaining, balance) {
    var all = levels().filter(function (lv) { return lv.points <= balance; });
    var fit = all.filter(function (lv) { return lv.vnd <= remaining; });
    if (fit.length > 6) fit = fit.slice(fit.length - 6);
    var over = !fit.length && all.length && remaining > 0 ? all[0] : null;
    return { fit: fit, over: over, remaining: remaining, rateText: '100 điểm = ' + vndForPoints(100).toLocaleString('vi-VN') + 'đ' };
  }
  function lossText(vnd, remaining) {
    return vnd > remaining ? 'Voucher ' + vnd.toLocaleString('vi-VN') + 'đ lớn hơn số tiền còn lại ' + Math.max(0, remaining).toLocaleString('vi-VN') + 'đ — phần dư ' + (vnd - Math.max(0, remaining)).toLocaleString('vi-VN') + 'đ sẽ không được hoàn.' : '';
  }
  var CONFIRM_NOTE = 'Điểm đã đổi không hoàn lại. Nếu đơn bị huỷ, voucher được trả về ví với hạn cũ.';

  /* v2.4.0 — SRS v0.6 BR-LOY-01/02: 5 hạng STAR → MOON → VENUS → SUN → GALAXY, xét theo điểm tích lũy hợp lệ 12 tháng gần nhất.
     STAR 0 · MOON 100 · VENUS 300 · SUN 1.000 · GALAXY 2.000. Mỗi 10.000 ₫ = 1 điểm cho mọi hạng (không còn hệ số nhân theo hạng).
     Đổi điểm không làm tụt hạng. Thay hệ Bạc / Vàng / Kim cương cũ. */
  var TIERS = [
    /* v2.4.1 — quyền lợi theo SRS BR-LOY-13 / Figma "Các hạng thành viên" (53:32455) */
    { key: 'star', name: 'Star', min: 0, multiplier: 1, note: 'khi đăng ký thành viên', benefits: ['Tích điểm, đổi voucher và dùng AI Curator miễn phí'] },
    { key: 'moon', name: 'Moon', min: 100, multiplier: 1, benefits: ['Voucher sinh nhật 30K', 'Nhận thông tin khuyến mãi sớm'] },
    { key: 'venus', name: 'Venus', min: 300, multiplier: 1, benefits: ['Voucher sinh nhật 50K', 'Tặng 1 đồ uống khi lên hạng', 'Ưu tiên nhận sample và trải nghiệm sản phẩm mới'] },
    { key: 'sun', name: 'Sun', min: 1000, multiplier: 1, benefits: ['Voucher sinh nhật 100K', 'Voucher lên hạng 100K', 'Ưu tiên tham gia workshop và sự kiện thương hiệu'] },
    { key: 'galaxy', name: 'Galaxy', min: 2000, multiplier: 1, benefits: ['Voucher sinh nhật 200K', 'Voucher lên hạng 200K', 'Quà tri ân VIP và sự kiện độc quyền', 'Trải nghiệm sản phẩm trước khi ra mắt'] }
  ];
  var EARN_VND_PER_POINT = 10000;   /* 1 điểm gốc / 10.000đ chi tiêu, nhân hệ số hạng */
  var VOUCHER_DAYS = 30;            /* HSD voucher đổi điểm */
  var RETURN_EXTEND_DAYS = 7;       /* BR-VOU-07: chỉ khi chi nhánh huỷ và hạn cũ còn dưới 7 ngày → hạn = lúc huỷ + 7 ngày */
  var EXPIRY_WARN_DAYS = 3;
  function tierOf(lifetime) {
    var cur = TIERS[0];
    TIERS.forEach(function (t) { if (lifetime >= t.min) cur = t; });
    var idx = TIERS.indexOf(cur), next = TIERS[idx + 1] || null;
    return { key: cur.key, name: cur.name, min: cur.min, multiplier: cur.multiplier, next: next ? { key: next.key, name: next.name, min: next.min } : null, toNext: next ? Math.max(0, next.min - lifetime) : 0, lifetime: lifetime };
  }
  function pointsFor(vnd, lifetime) {
    var t = tierOf(lifetime == null ? read().lifetime : lifetime);
    return Math.floor(Math.max(0, vnd) / EARN_VND_PER_POINT * t.multiplier);
  }
  function daysFromNow(n) { return new Date(Date.now() + n * 864e5).toISOString(); }
  function isExpired(v) { return !!(v && v.expiresAt && Date.parse(v.expiresAt) < Date.now()); }
  function daysLeft(v) { return v && v.expiresAt ? Math.ceil((Date.parse(v.expiresAt) - Date.now()) / 864e5) : null; }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  /* Lịch sử mẫu khớp số dư: tích 550, đổi 100 → còn 450 điểm, hạng Venus (tích lũy 550). */
  function seed() {
    var d = function (days, h) { var x = new Date(Date.now() - days * 864e5); x.setHours(h, 15, 0, 0); return x.toISOString(); };
    var tx = [
      { type: 'EARN', points: 74, title: 'COSRX Advanced Snail 96 Mucin', channel: 'retail', amount: 640000, where: 'Mua tại cửa hàng · Nguyễn Huệ', createdAt: d(3, 10) },
      { type: 'EARN', points: 10, title: 'Latte yến mạch + Bánh bông lan', channel: 'cafe', amount: 89000, where: 'Mua tại quầy · Nguyễn Huệ', createdAt: d(4, 15) },
      { type: 'REDEEM_VOUCHER', points: -100, title: 'Đổi voucher 10.000đ', channel: 'all', createdAt: d(9, 9) },
      { type: 'EARN', points: 47, title: 'Anua Heartleaf 77% Toner', channel: 'retail', amount: 475000, where: 'Mua tại cửa hàng · Thảo Điền', createdAt: d(12, 14) },
      { type: 'EARN', points: 112, title: 'Round Lab Birch Juice Sunscreen +3', channel: 'retail', amount: 1120000, where: 'Giao tận nơi', createdAt: d(25, 16) },
      { type: 'EARN', points: 6, title: 'Americano đá + Cookie', channel: 'cafe', amount: 65000, where: 'Mua tại quầy · Crescent Mall', createdAt: d(26, 11) },
      { type: 'EARN', points: 301, title: 'Combo chăm da Skin1004 + Beauty of Joseon', channel: 'retail', amount: 3010000, where: 'Mua tại cửa hàng · Nguyễn Huệ', createdAt: d(40, 9) }
    ].map(function (t, i) { return Object.assign({ id: 'seed-' + i }, t); });
    return { balance: 450, lifetime: 550, vouchers: [], transactions: tx };
  }

  function read() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && Array.isArray(saved.vouchers) && Array.isArray(saved.transactions)) { if (saved.lifetime == null) saved.lifetime = saved.balance; return saved; }
    } catch (err) {}
    return seed();
  }

  function write(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
    /* Keep the old key in sync for older prototype screens/bookmarks. */
    localStorage.setItem(LEGACY_WALLET_KEY, JSON.stringify(state.vouchers));
    return clone(state);
  }

  function voucherId(prefix) {
    return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  }

  function redeem(voucher) {
    var state = read();
    var existing = state.vouchers.some(function (item) {
      return item.offerId === voucher.offerId;
    });
    if (existing) return { ok: false, reason: 'duplicate', state: clone(state) };
    if (!voucher.points || voucher.points > state.balance) {
      return { ok: false, reason: 'balance', state: clone(state) };
    }

    var issued = Object.assign({}, voucher, {
      id: voucherId('wv'),
      redeemedAt: new Date().toISOString(),
      expiresAt: daysFromNow(VOUCHER_DAYS),
      scope: 'all',
      used: false
    });
    state.balance -= voucher.points;
    state.vouchers.unshift(issued);
    state.transactions.unshift({
      id: voucherId('tx'),
      type: 'REDEEM_VOUCHER',
      points: -voucher.points,
      voucherId: issued.id,
      title: 'Đổi voucher ' + vndForPoints(voucher.points).toLocaleString('vi-VN') + 'đ',
      channel: 'all',
      createdAt: issued.redeemedAt
    });
    return { ok: true, voucher: issued, state: write(state) };
  }

  function redeemCustom(points) {
    return redeem({
      offerId: 'custom-' + points + '-' + Date.now(),
      title: 'Voucher ' + vndForPoints(points).toLocaleString('vi-VN') + 'đ',
      desc: 'Đổi từ ' + points.toLocaleString('vi-VN') + ' điểm · dùng cho cafe & mỹ phẩm · dùng kèm voucher khác',
      meta: points.toLocaleString('vi-VN') + ' điểm',
      value: Math.round(vndForPoints(points) / 1000) + 'k',
      points: points
    });
  }

  function markUsed(id) {
    var state = read();
    var voucher = state.vouchers.filter(function (item) { return item.id === id; })[0];
    if (!voucher) return { ok: false, reason: 'not-found', state: clone(state) };
    if (voucher.used) return { ok: true, replay: true, state: clone(state) };
    voucher.used = true;
    voucher.usedAt = new Date().toISOString();
    state.transactions.unshift({
      id: voucherId('tx'),
      type: 'USE_VOUCHER',
      points: 0,
      voucherId: id,
      createdAt: voucher.usedAt
    });
    return { ok: true, state: write(state) };
  }

  /* Bổ sung cho đặt nước: trả voucher khi đơn bị huỷ, tích điểm khi đơn hoàn thành.
     v2.4.0 — SRS BR-VOU-07: voucher quay về ví với ĐÚNG HẠN CŨ (đã quá hạn thì thành Hết hạn).
     Riêng đơn do CHI NHÁNH huỷ (by = 'store' / 'shop'): hạn cũ còn dưới 7 ngày thì nâng thành lúc huỷ + 7 ngày, mỗi voucher chỉ nâng 1 lần.
     Khách tự huỷ hoặc hết thời gian thanh toán: không cộng ngày. Lưu bên huỷ, hạn trước và sau khi gia hạn. */
  function restoreVoucher(id, by) {
    var state = read();
    var voucher = state.vouchers.filter(function (item) { return item.id === id; })[0];
    if (!voucher || !voucher.used) return false;
    voucher.used = false;
    delete voucher.usedAt;
    var byStore = by === 'store' || by === 'shop';
    var before = voucher.expiresAt || null, extended = false;
    if (byStore && voucher.expiresAt && !voucher.extendedOnce) {
      var limit = Date.now() + RETURN_EXTEND_DAYS * 86400000;
      if (Date.parse(voucher.expiresAt) < limit) { voucher.expiresAt = new Date(limit).toISOString(); voucher.extendedOnce = true; extended = true; }
    }
    voucher.returnedAt = new Date().toISOString();
    voucher.returnLog = { by: by || 'customer', expiresBefore: before, expiresAfter: voucher.expiresAt || null };
    state.transactions.unshift({ id: voucherId('tx'), type: 'RETURN_VOUCHER', points: 0, voucherId: id, title: extended ? 'Voucher được trả về ví (cửa hàng huỷ đơn, gia hạn tới ' + new Date(voucher.expiresAt).toLocaleDateString('vi-VN') + ')' : 'Voucher được trả về ví (giữ hạn cũ)', createdAt: new Date().toISOString() });
    write(state);
    return true;
  }
  function earn(points, ref, meta) {
    var state = read();
    points = Math.max(0, Math.floor(points || 0));
    if (!points) return clone(state);
    if (ref && state.transactions.some(function (t) { return t.type === 'EARN' && t.ref === ref; })) return clone(state);
    var tierBefore = tierOf(state.lifetime || 0);
    /* v1.6: điểm âm do trả hàng (khách đã tiêu điểm của đơn) được cấn trừ vào điểm phát sinh tiếp theo. */
    var offset = Math.min(state.debt || 0, points);
    if (offset) { state.debt -= offset; meta = Object.assign({}, meta || {}, { offset: offset }); }
    state.balance += points - offset;
    if (!/refund/.test(String(ref || ''))) state.lifetime = (state.lifetime || 0) + points;
    state.transactions.unshift(Object.assign({ id: voucherId('tx'), type: 'EARN', points: points, ref: ref || null, createdAt: new Date().toISOString() }, meta || {}));
    var saved = write(state);
    /* Thông báo: nhận điểm / hoàn điểm và lên hạng (biểu ngữ + mục Thông báo). */
    if (window.COSMO8_NOTIFY) { try { window.COSMO8_NOTIFY.points(points, state.balance, ref, meta, tierBefore, tierOf(state.lifetime || 0)); } catch (e) {} }
    return saved;
  }

  function spend(points, ref) {
    var state = read();
    points = Math.max(0, Math.floor(points || 0));
    if (!points || points > state.balance) return { ok: false, state: clone(state) };
    state.balance -= points;
    state.transactions.unshift({ id: voucherId('tx'), type: 'SPEND', points: -points, ref: ref || null, createdAt: new Date().toISOString() });
    return { ok: true, state: write(state) };
  }

  /* v1.6 — Trừ lại điểm khi đơn được hoàn tiền (đổi/trả). Trừ vào số dư; phần thiếu (khách đã tiêu) ghi thành điểm âm chờ cấn trừ. */
  function adjust(points, ref, meta) {
    var state = read();
    points = Math.max(0, Math.floor(points || 0));
    if (!points) return { ok: true, deducted: 0, owed: 0, state: clone(state) };
    if (ref && state.transactions.some(function (t) { return t.type === 'ADJUST' && t.ref === ref; })) return { ok: true, deducted: 0, owed: 0, state: clone(state) };
    var take = Math.min(points, Math.max(0, state.balance));
    var owed = points - take;
    state.balance -= take;
    state.debt = (state.debt || 0) + owed;
    state.lifetime = Math.max(0, (state.lifetime || 0) - points);
    state.transactions.unshift(Object.assign({ id: voucherId('tx'), type: 'ADJUST', points: -points, ref: ref || null, owed: owed, createdAt: new Date().toISOString() }, meta || {}));
    return { ok: true, deducted: take, owed: owed, state: write(state) };
  }

  window.COSMO8_LOYALTY = {
    adjust: adjust,
    redeemOptions: redeemOptions,
    lossText: lossText,
    confirmNote: CONFIRM_NOTE,
    tiers: function () { return clone(TIERS); },
    tier: function () { return tierOf(read().lifetime || 0); },
    tierOf: tierOf,
    /* Voucher đặc quyền hạng: chỉ hiện cho khách đang ở đúng hạng đó. */
    tierAllows: function (v) { return !v || !v.tier || v.tier === tierOf(read().lifetime || 0).key; },
    pointsFor: pointsFor,
    isExpired: isExpired,
    daysLeft: daysLeft,
    policy: { returnExtendDays: RETURN_EXTEND_DAYS, voucherDays: VOUCHER_DAYS, expiryWarnDays: EXPIRY_WARN_DAYS, earnVndPerPoint: EARN_VND_PER_POINT },
    spend: spend,
    restoreVoucher: restoreVoucher,
    earn: earn,
    getState: function () { return clone(read()); },
    redeem: redeem,
    redeemCustom: redeemCustom,
    vndForPoints: vndForPoints,
    pointsForVnd: pointsForVnd,
    redemption: function () { return clone(REDEMPTION); },
    levels: levels,
    markUsed: markUsed
  };
})();
