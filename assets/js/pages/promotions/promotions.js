/* v1.8.6 — Ưu đãi (dựng lại theo thiết kế của PM):
   • Trang Ưu đãi: 2 tab "Ưu đãi" (khuyến mãi đang chạy, chia nhóm Mỹ phẩm / Café / Dịch vụ) và "Đổi điểm".
   • Voucher RIÊNG của khách nằm trong Ví (icon góc phải header) → wallet.html, chia "Đang có" / "Đã dùng".
   • Đổi điểm: voucher đổi được hiện bình thường, chưa đủ điểm thì xám mờ; bấm ĐỔI hoặc nút ĐỔI ĐIỂM → sheet chọn số điểm.
   • Chi tiết ưu đãi: promotions.html?promo=<id>. Chi tiết voucher: wallet.html?v=<id> (wallet.js).
   File này cũng khai báo window.C8Promo (dữ liệu + hàm vẽ dùng chung) cho wallet.js. */
(function () {
  var L = window.COSMO8_LOYALTY;
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function vnd(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function read(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function dmy(iso) { var d = new Date(iso); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function kShort(n) { return n >= 1000000 ? (n / 1000000) + 'TR' : Math.round(n / 1000) + 'K'; }

  var IC = {
    back: '<svg viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
    truck: '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>'
  };

  /* Khuyến mãi đang chạy (Portal quản lý; prototype khai báo tại đây). */
  var PROMOS = [
    { id: 'mp-10', group: 'Mỹ phẩm', big: '10%', unit: 'GIẢM', kind: 'GIẢM HOÁ ĐƠN', title: 'Giảm 10% hoá đơn từ 500K', desc: 'Hoá đơn mỹ phẩm từ 500.000đ, áp dụng mọi cửa hàng.', long: 'Áp dụng cho hoá đơn mỹ phẩm từ 500.000đ tại mọi cửa hàng COSMO8.', hsd: '01/01/2027', where: 'MỌI CH', type: 'Ưu đãi thành viên', scope: 'Mọi cửa hàng · Mỹ phẩm' },
    { id: 'mp-15', group: 'Mỹ phẩm', big: '15%', unit: 'THÀNH VIÊN', kind: 'ƯU ĐÃI THÀNH VIÊN', title: 'Ưu đãi thành viên — giảm 15%', desc: 'Giảm 15% hoá đơn cho thành viên app, tự áp dụng khi quét QR.', long: 'Giảm 15% hoá đơn mỹ phẩm cho thành viên app COSMO8, tự áp dụng khi đưa mã QR tích điểm cho thu ngân.', hsd: '01/01/2027', where: 'MỌI CH', type: 'Ưu đãi thành viên', scope: 'Mọi cửa hàng · Mỹ phẩm' },
    { id: 'mp-mask', group: 'Mỹ phẩm', big: '2+1', unit: 'MẶT NẠ', kind: 'MUA 2 TẶNG 1', title: 'Mua 2 mặt nạ tặng 1', desc: 'Mua 2 mặt nạ bất kỳ, tặng thêm 1 mặt nạ cùng loại.', long: 'Mua 2 mặt nạ bất kỳ, tặng thêm 1 mặt nạ cùng loại có giá thấp nhất.', hsd: '01/01/2027', where: '2 CH', type: 'Khuyến mãi sản phẩm', scope: 'Nguyễn Huệ, Thảo Điền · Mặt nạ' },
    { id: 'mp-sale', group: 'Mỹ phẩm', big: 'SALE', unit: 'SKINCARE', kind: 'SALE SKINCARE', title: 'Sale skincare — riêng Quận 1', desc: 'Giảm giá skincare chọn lọc, chỉ tại cửa hàng Quận 1.', long: 'Giảm giá các sản phẩm skincare chọn lọc, chỉ áp dụng tại cửa hàng COSMO8 Quận 1.', hsd: '01/01/2027', where: 'Q.1', type: 'Khuyến mãi cửa hàng', scope: 'Cửa hàng Quận 1 · Skincare' },
    { id: 'mp-free', group: 'Mỹ phẩm', big: 'FREE', unit: 'ĐỒ UỐNG', kind: 'TẶNG ĐỒ UỐNG', title: 'Tặng 1 đồ uống cho bill 500K', desc: 'Hoá đơn từ 500.000đ được tặng 1 đồ uống tại quầy café.', long: 'Hoá đơn mỹ phẩm từ 500.000đ được tặng 1 đồ uống tại quầy café cùng cửa hàng.', hsd: '31/12/2026', where: '1 CH', type: 'Quà tặng', scope: 'Nguyễn Huệ · Mỹ phẩm + Café' },
    { id: 'cf-30', group: 'Café', big: '30%', unit: 'GIẢM', kind: 'GIẢM ĐỒ UỐNG', title: 'Giảm 30% đồ uống', desc: 'Giảm 30% toàn bộ đồ uống tại quầy café.', long: 'Giảm 30% toàn bộ đồ uống tại quầy café COSMO8.', hsd: '31/12/2026', where: 'MỌI CH', type: 'Khuyến mãi café', scope: 'Mọi cửa hàng · Café' },
    { id: 'cf-25', group: 'Café', big: '25K', unit: 'VNĐ', kind: 'VOUCHER ĐỒ UỐNG', title: 'Voucher 25K đồ uống', desc: 'Giảm 25.000đ cho hoá đơn café đủ điều kiện.', long: 'Giảm 25.000đ cho hoá đơn café đủ điều kiện tại quầy hoặc đặt qua app.', hsd: '31/12/2026', where: 'MỌI CH', type: 'Khuyến mãi café', scope: 'Mọi cửa hàng · Café' }
  ];
  var SERVICES = [{ title: 'Chuyển hàng giữa cửa hàng', desc: 'Đặt sản phẩm từ cửa hàng COSMO8 khác và nhận tại cửa hàng bạn chọn.', note: 'PHÍ & TỒN KHO DO NHÂN VIÊN XÁC NHẬN' }];
  var REDEEM_POINTS = [100, 200, 300, 500, 1000, 2000, 5000];

  /* Voucher riêng của khách: voucher đổi điểm + voucher cá nhân (café, mỹ phẩm theo hạng). */
  function walletVouchers() {
    var active = [], used = [];
    if (L) L.getState().vouchers.forEach(function (v) {
      var amount = v.points ? L.vndForPoints(v.points) : 0;
      var item = { id: v.id, big: kShort(amount), unit: 'VNĐ', kind: 'VOUCHER ĐỔI ĐIỂM', head: vnd(amount), title: 'Voucher ' + vnd(amount),
        desc: 'Đổi từ ' + (v.points || 0) + ' điểm · ' + dmy(v.redeemedAt) + '. Dùng cho 1 hoá đơn.', long: 'Giảm ' + vnd(amount) + ' cho 1 hoá đơn mỹ phẩm hoặc café tại COSMO8.',
        source: 'Đổi ' + (v.points || 0) + ' điểm · ' + dmy(v.redeemedAt), hsd: v.expiresAt ? dmy(v.expiresAt) : '—' };
      if (v.used) { item.state = 'ĐÃ DÙNG ' + (v.usedAt ? dmy(v.usedAt) : ''); used.push(item); }
      else if (L.isExpired(v)) { item.state = 'HẾT HẠN ' + item.hsd; used.push(item); }
      else active.push(item);
    });
    var usedCafe = read('cosmo8-cafe-used-vouchers-v1', []), usedShop = read('cosmo8-shop-used-vouchers-v1', []);
    ((window.COSMO8_CAFE_DATA || {}).personalVouchers || []).filter(function (v) { return !L || L.tierAllows(v); }).forEach(function (v) {
      var big = v.type === 'free-drink' ? 'GIFT' : v.percent ? v.percent + '%' : kShort(v.amount), unit = v.type === 'free-drink' ? 'ĐỒ UỐNG' : v.percent ? 'GIẢM' : 'VNĐ';
      var item = { id: v.id, big: big, unit: unit, kind: 'VOUCHER CAFÉ', head: big === 'GIFT' ? 'Tặng đồ uống' : big, title: v.title, desc: v.desc, long: v.desc + ' Áp dụng cho đơn café tại quầy hoặc đặt qua app.', source: 'Quà thành viên COSMO8', hsd: v.expires };
      if (usedCafe.indexOf(v.id) > -1) { item.state = 'ĐÃ DÙNG'; used.push(item); } else active.push(item);
    });
    ((window.COSMO8_SHOP_DATA || {}).shopVouchers || []).filter(function (v) { return v.personal && (!L || L.tierAllows(v)); }).forEach(function (v) {
      var big = v.percent ? v.percent + '%' : kShort(v.amount);
      var item = { id: v.id, big: big, unit: v.percent ? 'GIẢM' : 'VNĐ', kind: 'VOUCHER MỸ PHẨM', head: big, title: v.title, desc: v.desc, long: v.desc + ' Áp dụng cho đơn mỹ phẩm tại cửa hàng hoặc online.', source: 'Ưu đãi hạng thành viên', hsd: v.expires };
      if (usedShop.indexOf(v.id) > -1) { item.state = 'ĐÃ DÙNG'; used.push(item); } else active.push(item);
    });
    /* Lịch sử mẫu (prototype) để tab "Đã dùng" có dữ liệu minh hoạ. */
    [{ id: 'h-30', amount: 30000, pts: 300, at: '02/11/2026', state: 'ĐÃ DÙNG 28/11/2026', hsd: '02/12/2026' },
     { id: 'h-10', amount: 10000, pts: 100, at: '20/10/2026', state: 'ĐÃ DÙNG 15/11/2026', hsd: '19/11/2026' },
     { id: 'h-20', amount: 20000, pts: 200, at: '01/10/2026', state: 'HẾT HẠN 31/10/2026', hsd: '31/10/2026' }].forEach(function (h) {
      used.push({ id: h.id, big: kShort(h.amount), unit: 'VNĐ', kind: 'VOUCHER ĐỔI ĐIỂM', head: vnd(h.amount), title: 'Voucher ' + vnd(h.amount), desc: 'Đổi từ ' + h.pts + ' điểm · ' + h.at + '.', long: 'Giảm ' + vnd(h.amount) + ' cho 1 hoá đơn mỹ phẩm hoặc café tại COSMO8.', source: 'Đổi ' + h.pts + ' điểm · ' + h.at, hsd: h.hsd, state: h.state });
    });
    return { active: active, used: used };
  }

  function card(o, extra) {
    return '<span class="pv-stub"><strong>' + esc(o.big) + '</strong><small>' + esc(o.unit) + '</small></span>' +
      '<span class="pv-body"><strong>' + esc(o.title) + '</strong><span>' + esc(o.desc) + '</span>' + (extra || '') + '</span>';
  }
  function conditions(list) { return '<div class="pv-cond"><h3>Điều kiện</h3><ul>' + list.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>'; }
  function detail(o, rows, conds) {
    return '<div class="pv-detail"><div class="pv-ticket"><div class="pv-ticket-top"><div class="pv-ticket-big">' + esc(o.head || o.big) + '</div><div class="pv-ticket-kind">' + esc(o.kind) + '</div>' +
      '<h2>' + esc(o.title) + '</h2><p>' + esc(o.long || o.desc) + '</p></div><div class="pv-ticket-cut"></div><dl class="pv-ticket-rows">' +
      rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl></div>' + conditions(conds) + '</div>' +
      '<div class="pv-detail-cta"><a class="btn btn-lg btn-primary btn-block" href="../qr/member-card.html">Mở mã QR tích điểm</a></div>';
  }
  function header(title, sub, backHref, right) {
    return '<div class="promotion-sticky-region"><div class="promotion-sticky-header">' +
      (backHref ? '<a href="' + backHref + '" data-back class="icon-btn fav-back" aria-label="Quay lại">' + IC.back + '</a>' : '') +
      '<div class="pv-head"><div class="screen-title">' + esc(title) + '</div>' + (sub ? '<div class="pv-sub">' + esc(sub) + '</div>' : '') + '</div>' + (right || '') + '</div></div>';
  }
  window.C8Promo = { esc: esc, vnd: vnd, IC: IC, walletVouchers: walletVouchers, card: card, detail: detail, header: header };

  var screen = document.getElementById('pvScreen');
  if (!screen) return;   /* wallet.html chỉ dùng phần khai báo phía trên */
  var q = new URLSearchParams(location.search);

  /* ── Chi tiết ưu đãi ── */
  var promoId = q.get('promo');
  if (promoId) {
    var p = PROMOS.filter(function (x) { return x.id === promoId; })[0] || PROMOS[0];
    document.querySelector('.device').classList.add('pv-no-tabbar');
    screen.classList.add('is-subpage');
    screen.innerHTML = header('Chi tiết ưu đãi', '', './promotions.html?back') + '<div class="screen-content pv-content">' +
      detail(p, [['Hạn dùng', p.hsd + ' 23:59'], ['Loại', p.type], ['Áp dụng', p.scope]],
        ['Đưa mã QR tích điểm cho thu ngân — ưu đãi tự áp dụng.', 'Mỗi hoá đơn dùng 1 lần, không quy đổi thành tiền mặt.', 'Không áp dụng cùng chương trình khác trừ khi có ghi chú.']) + '</div>';
    return;
  }

  /* ── Trang Ưu đãi ── */
  var mode = q.get('mode') === 'redeem' ? 'redeem' : 'offers';
  function state() { return L ? L.getState() : { balance: 0, lifetime: 0, vouchers: [] }; }
  function render() {
    var st = state(), tier = L ? L.tier() : { name: '' }, wallet = walletVouchers().active.length;
    var groups = {};
    PROMOS.forEach(function (p) { (groups[p.group] = groups[p.group] || []).push(p); });
    var offers = Object.keys(groups).map(function (g) {
      return '<section class="pv-group"><h2>' + esc(g) + ' <small>' + groups[g].length + '</small></h2>' + groups[g].map(function (p) {
        return '<a class="pv-card" href="./promotions.html?promo=' + p.id + '">' + card(p, '<em>HSD ' + esc(p.hsd) + ' · ' + esc(p.where) + '</em>') + '</a>';
      }).join('') + '</section>';
    }).join('') + '<section class="pv-group"><h2>Dịch vụ <small>' + SERVICES.length + '</small></h2>' + SERVICES.map(function (s) {
      return '<div class="pv-service"><span class="pv-service-ic">' + IC.truck + '</span><span class="pv-body"><strong>' + esc(s.title) + '</strong><span>' + esc(s.desc) + '</span><em>' + esc(s.note) + '</em></span></div>';
    }).join('') + '</section>';
    var rate = L ? L.vndForPoints(100) : 10000;
    var redeem = '<div class="pv-points"><div><small>Điểm khả dụng</small><strong>' + st.balance.toLocaleString('vi-VN') + '</strong><span>≈ ' + vnd(L ? L.vndForPoints(st.balance) : 0) + ' · Hạng ' + esc(tier.name) + '</span></div>' +
      '<button class="pv-points-btn" type="button" data-redeem="0"' + (st.balance < 100 ? ' disabled' : '') + '>Đổi điểm</button></div>' +
      '<p class="pv-note">100 điểm = ' + vnd(rate) + ' · đổi theo bội số 100 điểm, tối đa 5.000 điểm mỗi lần. Voucher vào Ví ưu đãi.</p>' +
      '<section class="pv-group"><h2>Voucher đổi điểm <small>' + REDEEM_POINTS.length + '</small></h2>' + REDEEM_POINTS.map(function (pts) {
        var amount = L ? L.vndForPoints(pts) : pts * 100, ok = pts <= st.balance;
        return '<div class="pv-card pv-redeem' + (ok ? '' : ' is-locked') + '">' + card({ big: kShort(amount), unit: 'VNĐ', title: 'Voucher ' + vnd(amount), desc: '' },
          '<em>' + (ok ? pts.toLocaleString('vi-VN') + ' điểm' : 'Cần thêm ' + (pts - st.balance).toLocaleString('vi-VN') + ' điểm') + '</em>') +
          '<button class="pv-redeem-btn" type="button" data-redeem="' + pts + '"' + (ok ? '' : ' disabled') + '>Đổi</button></div>';
      }).join('') + '</section>';
    /* v2.0.2: Ưu đãi giờ mở từ lối tắt Trang chủ (không còn là tab) → có nút quay lại về trang trước. */
    screen.innerHTML = header('Ưu đãi', PROMOS.length + ' ưu đãi đang chạy', '../home/home.html?back',
      '<a href="./wallet.html" class="icon-btn pv-wallet-link" aria-label="Ví ưu đãi">' + IC.wallet + (wallet ? '<span class="pv-badge">' + wallet + '</span>' : '') + '</a>') +
      '<div class="screen-content pv-content"><div class="pv-tabs" role="tablist"><button type="button" role="tab" data-mode="offers" class="' + (mode === 'offers' ? 'is-active' : '') + '">Ưu đãi</button>' +
      '<button type="button" role="tab" data-mode="redeem" class="' + (mode === 'redeem' ? 'is-active' : '') + '">Đổi điểm</button></div>' +
      '<div class="pv-panel">' + (mode === 'offers' ? offers : redeem) + '</div></div>';
  }
  screen.addEventListener('click', function (e) {
    var t = e.target.closest('[data-mode]');
    if (t) { mode = t.getAttribute('data-mode'); render(); try { history.replaceState(null, '', mode === 'redeem' ? '?mode=redeem' : location.pathname); } catch (x) {} return; }
    var r = e.target.closest('[data-redeem]');
    if (r && !r.disabled) openRedeem(+r.getAttribute('data-redeem'));
  });

  /* ── Sheet đổi điểm + màn thành công ── */
  var backdrop = document.createElement('div'); backdrop.className = 'sheet-backdrop';
  var sheet = document.createElement('section'); sheet.className = 'sheet pv-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-hidden', 'true');
  var device = document.querySelector('.device'); device.appendChild(backdrop); device.appendChild(sheet);
  var pts = 0;
  function maxPts() { return Math.min(5000, Math.floor(state().balance / 100) * 100); }
  function open() { sheet.classList.add('is-open'); backdrop.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false'); }
  function close() { sheet.classList.remove('is-open'); backdrop.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true'); }
  function paintRedeem() {
    var bal = state().balance, rate = L ? L.vndForPoints(100) : 10000;
    sheet.innerHTML = '<div class="sheet-handle"></div><div class="sheet-header"><div class="sheet-title">Đổi điểm</div><button class="sheet-close" type="button" data-close aria-label="Đóng">' + IC.close + '</button></div>' +
      '<div class="sheet-body"><div class="pv-avail"><span>Điểm khả dụng</span><strong>' + bal.toLocaleString('vi-VN') + '</strong></div>' +
      '<div class="pv-step-label">Số điểm muốn đổi</div><div class="pv-stepper"><button type="button" data-step="-100" aria-label="Bớt 100 điểm"' + (pts <= 100 ? ' disabled' : '') + '>' + IC.minus + '</button>' +
      '<div><strong>' + pts.toLocaleString('vi-VN') + '</strong><small>điểm</small></div><button type="button" data-step="100" aria-label="Thêm 100 điểm"' + (pts >= maxPts() ? ' disabled' : '') + '>' + IC.plus + '</button></div>' +
      '<p class="pv-step-hint">Bội số 100 điểm, tối đa 5.000 điểm mỗi lần.</p>' +
      '<dl class="pv-sum"><div><dt>Tỉ lệ quy đổi</dt><dd>100 điểm = ' + vnd(rate) + '</dd></div><div><dt>Điểm còn lại sau khi đổi</dt><dd>' + (bal - pts).toLocaleString('vi-VN') + '</dd></div><div><dt>Giá trị voucher</dt><dd>' + vnd(L ? L.vndForPoints(pts) : 0) + '</dd></div></dl></div>' +
      '<div class="sheet-footer"><button class="btn btn-lg btn-primary btn-block" type="button" data-confirm>Xác nhận đổi ' + pts.toLocaleString('vi-VN') + ' điểm</button></div>';
  }
  function openRedeem(preset) {
    var m = maxPts(); if (m < 100) return;
    pts = preset && preset <= m ? preset : m;
    paintRedeem(); open();
  }
  sheet.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { close(); return; }
    if (e.target.closest('[data-goto-wallet]')) { location.href = './wallet.html'; return; }
    var s = e.target.closest('[data-step]');
    if (s && !s.disabled) { pts = Math.max(100, Math.min(maxPts(), pts + +s.getAttribute('data-step'))); paintRedeem(); return; }
    if (e.target.closest('[data-confirm]')) {
      var res = L.redeemCustom(pts);
      if (!res.ok) { if (window.appToast) window.appToast.error('Không đủ điểm để đổi'); return; }
      var amount = L.vndForPoints(pts), left = res.state.balance;
      sheet.innerHTML = '<div class="sheet-handle"></div><div class="sheet-body pv-done"><span class="pv-done-ic">' + IC.check + '</span><h2>Đổi điểm thành công</h2>' +
        '<p>Voucher ' + vnd(amount) + ' đã vào Ví ưu đãi. Bạn còn ' + left.toLocaleString('vi-VN') + ' điểm.</p>' +
        '<div class="pv-card pv-mini">' + card({ big: kShort(amount), unit: '', title: 'Voucher ' + vnd(amount), desc: '' }, '<em>HSD ' + dmy(res.voucher.expiresAt) + '</em>') + '</div></div>' +
        '<div class="sheet-footer pv-done-actions"><button class="btn btn-lg btn-secondary" type="button" data-close>Đóng</button><button class="btn btn-lg btn-primary" type="button" data-goto-wallet>Xem ví</button></div>';
      render();
    }
  });
  backdrop.addEventListener('click', close);
  render();
})();
