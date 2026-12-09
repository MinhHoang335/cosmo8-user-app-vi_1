/* Thanh toán đơn mỹ phẩm: địa chỉ, giao hàng / nhận tại cửa hàng, voucher shop + voucher vận chuyển, dùng điểm, phương thức thanh toán. */
(function () {
  var S = window.shopState, svc = window.shopService, ui = window.cafeUi, esc = ui.escapeHtml, fmt = S.fmt;
  var PM = window.COSMO8_CAFE_DATA.paymentMethods;
  var TRUCK_IC = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>', STAR_IC = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>', PCT_IC = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.2"/><circle cx="17" cy="17" r="2.2"/></svg>';
  var co = S.readCheckout();
  if (!co.shipping) co.shipping = { mode: 'delivery', carrier: 'ghn' };
  /* Mỹ phẩm chỉ giao tận nơi: chuyển trạng thái 'nhận tại cửa hàng' cũ (nếu còn lưu) sang giao hàng. */
  if (co.shipping.mode !== 'delivery') { co.shipping = { mode: 'delivery', carrier: co.shipping.carrier || 'ghn' }; S.writeCheckout(co); }
  if (!co.address) co.address = S.defaultAddress();
  if (!co.payment) co.payment = 'vietqr';
  function save() { S.writeCheckout(co); }
  var lines = S.checkoutLines(co);
  if (!lines.length) { if (co.buyNow) { co.buyNow = null; save(); } window.location.replace('./shop-cart.html'); return; }
  if (co.buyNow) document.getElementById('pageBack').setAttribute('href', '../products/product-detail.html?product=' + encodeURIComponent(co.buyNow.productId) + '&back');

  var PM_ICONS = { qr: 'QR', momo: 'MoMo', zalopay: 'Zalo', shopeepay: 'S', applepay: 'Pay', card: 'VISA', atm: 'ATM', cash: '₫' };
  function pmName(m) { return m.id === 'cod' ? 'Thanh toán khi nhận hàng (COD)' : m.name; }
  function pmNote(m) { return m.id === 'cod' ? 'Trả tiền mặt cho shipper hoặc tại quầy khi nhận' : m.note; }
  function pmIcon(m) { return '<span class="pm-icon pm-' + m.icon + '" aria-hidden="true">' + PM_ICONS[m.icon] + '</span>'; }
  function thumb(p) { return (p.image ? '<span class="shop-thumb is-sm has-img" aria-hidden="true"><img src="' + esc(p.image) + '" alt="" loading="lazy"></span>' : '<span class="shop-thumb is-sm tint-' + esc(p.tint || 'rose') + '" aria-hidden="true"><span class="shop-thumb-shape is-' + esc(p.shape || 'bottle') + '"></span></span>'); }
  var CHEV = '<svg class="co-row-chevron" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';

  /* Nếu chế độ nhận tại cửa hàng mà chưa chọn / cửa hàng không đủ hàng → chọn cửa hàng gần nhất đủ hàng. */
  function ensureStore() {
    if (co.shipping.mode !== 'pickup') return;
    var ps = S.pickupStores(lines);
    var cur = ps.find(function (x) { return x.store.id === co.shipping.storeId; });
    if (!cur || !cur.selectable) { var first = ps.find(function (x) { return x.ok; }) || ps.find(function (x) { return x.selectable; }); co.shipping.storeId = first ? first.store.id : null; }
  }
  function ensureCarrier() {
    if (co.shipping.mode !== 'delivery') return;
    var c = S.carrierById(co.shipping.carrier);
    if (!S.carrierStatus(c, co.address).ok) co.shipping.carrier = 'ghn';
  }

  /* v1.4 — voucher không còn đủ điều kiện → tự gỡ, báo lý do (toast + dòng nhắc dưới mục voucher). */
  var removedNote = { shop: '', ship: '' };
  function dropInvalid() {
    if (sheet.classList.contains('is-open')) return;
    var t = S.totals(lines, co), changed = false;
    if (co.shopVoucherId && !t.shopVoucher) { var v = S.shopVoucherList().find(function (x) { return x.id === co.shopVoucherId; }); removedNote.shop = 'Đã gỡ ' + (v ? v.title : 'voucher') + ': ' + (t.shopVoucherError ? t.shopVoucherError.charAt(0).toLowerCase() + t.shopVoucherError.slice(1) : 'không còn dùng được'); co.shopVoucherId = null; changed = true; }
    if (co.pointVoucherId && !t.pointVoucher) { removedNote.shop = (removedNote.shop ? removedNote.shop + ' · ' : '') + 'Đã gỡ voucher đổi điểm (đơn đã được giảm hết) — voucher vẫn còn trong ví'; co.pointVoucherId = null; changed = true; }
    if (co.shipVoucherId && !t.shipVoucher) { var sv = S.shipVoucherList().find(function (x) { return x.id === co.shipVoucherId; }); removedNote.ship = 'Đã gỡ ' + (sv ? sv.title : 'voucher vận chuyển') + ': ' + (t.shipVoucherError ? t.shipVoucherError.charAt(0).toLowerCase() + t.shipVoucherError.slice(1) : 'không còn dùng được'); co.shipVoucherId = null; changed = true; }
    if (changed) { save(); if (window.appToast) window.appToast.info([removedNote.shop, removedNote.ship].filter(Boolean).join(' · ')); }
  }
  function render() {
    ensureStore(); ensureCarrier(); dropInvalid();
    if (co.payment === 'cod' && codBlocked()) { co.payment = 'vietqr'; if (window.appToast) window.appToast.info('Đơn cần chuyển hàng: khách mới chưa dùng được tiền mặt — đã chuyển sang VietQR.'); }
    save();
    var t = S.totals(lines, co);
    var ship = co.shipping;
    /* Địa chỉ */
    var addr = document.getElementById('coAddress');
    addr.hidden = ship.mode !== 'delivery';
    addr.innerHTML = '<span class="shop-addr-pin"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span><span class="co-row-copy"><strong>' + esc(co.address.name) + ' <span class="shop-muted">· ' + esc(co.address.phone) + '</span></strong><span>' + esc(co.address.line + ', ' + co.address.ward + ', ' + co.address.city) + '</span></span>' + CHEV;
    /* Sản phẩm */
    document.getElementById('coItems').innerHTML = lines.map(function (l) {
      return '<div class="shop-co-item">' + thumb(l.product) + '<div class="shop-co-item-main"><strong>' + esc(l.product.name) + '</strong><span>' + esc(l.product.brand) + (l.variantName ? ' · ' + esc(l.variantName) : '') + '</span></div><div class="shop-co-item-price"><span>' + fmt(l.unit) + '</span>' + (l.salePercent ? '<s class="px-list">' + fmt(l.listUnit) + '</s>' : '') + '<span class="shop-muted">x' + l.qty + '</span></div></div>';
    }).join('');
    document.getElementById('coItemsTitle').textContent = 'Sản phẩm (' + t.itemCount + ')';
    /* Hình thức nhận */
    Array.prototype.slice.call(document.querySelectorAll('[data-ship-mode]')).forEach(function (b) { var on = b.getAttribute('data-ship-mode') === ship.mode; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    var row = document.getElementById('coShipRow');
    /* v2.1.0 — Figma: địa chỉ nằm trong mục Giao hàng; đơn vị vận chuyển hiện sẵn dạng danh sách chọn (radio). */
    var shipSec = row.closest('.co-section'), addrBox = document.getElementById('coAddress');
    if (addrBox && addrBox.parentNode !== shipSec) shipSec.insertBefore(addrBox, row);
    var carBox = document.getElementById('coCarriers');
    if (!carBox) { row.insertAdjacentHTML('afterend', '<div class="co-sub-label" id="coCarrierLabel">Đơn vị vận chuyển</div><div class="co-opts" id="coCarriers"></div>'); carBox = document.getElementById('coCarriers'); }
    var TRUCK = '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';
    var isDel = ship.mode === 'delivery';
    carBox.hidden = !isDel; document.getElementById('coCarrierLabel').hidden = !isDel; row.hidden = isDel;
    if (isDel) carBox.innerHTML = S.carriers().map(function (cc) {
      var ee = S.eta(cc), on = cc.id === ship.carrier;
      var when = cc.express ? 'Giao trong ' + cc.hours[0] + (cc.hours[1] > cc.hours[0] + 1 ? '–' + cc.hours[1] : '') + ' giờ (nội thành)' : 'Giao dự kiến ' + ee.long.replace(/^Nhận từ \S+ /, '').replace(/ đến \S+ /, ' – ');
      return '<button type="button" class="co-opt' + (on ? ' is-on' : '') + '" data-carrier="' + esc(cc.id) + '"><span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic">' + TRUCK + '</span><span class="co-opt-copy"><strong>' + esc(cc.name === 'Giao Hàng Tiết Kiệm' ? 'GHTK' : cc.name === 'Giao Hàng Nhanh' ? 'GHN' : cc.name) + '</strong><span>' + esc(when) + '</span></span><span class="co-opt-price">' + fmt(cc.fee) + '</span></button>';
    }).join('') + (t.freeShipGap > 0 ? '<span class="co-freeship-hint">Mua thêm ' + fmt(t.freeShipGap) + ' để được miễn phí vận chuyển</span>' : t.freeShip ? '<span class="co-freeship-hint is-ok">✓ Miễn phí vận chuyển cho đơn từ ' + fmt(t.freeShipThreshold) + '</span>' : '');
    if (ship.mode === 'delivery') {
      var c = S.carrierById(ship.carrier), e = S.eta(c);
      row.innerHTML = '<span class="carrier-logo" style="--c:' + c.color + '">' + esc(c.logo) + '</span><span class="co-row-copy"><strong>' + esc(c.tier) + ' · ' + esc(c.name) + '</strong><span>' + esc(e.long) + '</span></span><span class="co-amount">' + (t.freeShip ? '<s class="shop-muted">' + fmt(c.fee) + '</s> Miễn phí' : t.shipVoucher ? '<s class="shop-muted">' + fmt(c.fee) + '</s> ' + fmt(c.fee - t.shipVoucher.amount) : fmt(c.fee)) + '</span>' + CHEV +
        (t.freeShipGap > 0 ? '<span class="co-freeship-hint">Mua thêm ' + fmt(t.freeShipGap) + ' để được miễn phí vận chuyển</span>' : t.freeShip ? '<span class="co-freeship-hint is-ok">✓ Miễn phí vận chuyển cho đơn từ ' + fmt(t.freeShipThreshold) + '</span>' : '');
    } else {
      var ps = S.pickupStores(lines).find(function (x) { return x.store.id === ship.storeId; });
      var pe = ps ? S.pickupEta(ps.transfer) : null;
      row.innerHTML = ps ? '<span class="carrier-logo" style="--c:var(--rose-pearl)"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg></span><span class="co-row-copy"><strong>' + esc(ps.store.name) + '</strong><span>' + esc(ps.store.address) + '</span>' +
        (ps.transfer ? '<span class="shop-warn">⏳ Thiếu ' + ps.missing.length + ' sản phẩm tại chi nhánh này (' + esc(ps.missing.map(function (l) { return l.product.name; }).join(', ')) + ') — COSMO8 sẽ chuyển từ chi nhánh khác. ' + esc(pe.long) + '</span>' : '<span class="shop-ok">✓ Đủ hàng · ' + esc(pe.long) + '</span>') + '</span><span class="co-amount">Miễn phí</span>' + CHEV
        : '<span class="co-row-copy"><strong>Không có cửa hàng nào đủ hàng</strong><span>Hãy chọn giao tận nơi hoặc bớt sản phẩm.</span></span>' + CHEV;
    }
    /* v2.2.1 — Voucher COSMO8 + voucher ship + đổi điểm gom chung 1 dòng "Voucher & đổi điểm" → 1 bảng chọn. */
    var vparts = [t.shopVoucher, t.shipVoucher, t.pointVoucher].filter(Boolean);
    var Lr = window.COSMO8_LOYALTY, balR = Lr ? (Lr.getState().balance || 0) : 0;
    var nAvail = S.shopVoucherList().length + S.pointVoucherList().length + (ship.mode === 'delivery' ? S.shipVoucherList().length : 0);
    var rmNote = [removedNote.shop, removedNote.ship].filter(Boolean).join(' · ');
    setRow('coShopVoucher', vparts.length ? vparts.map(function (v) { return v.title; }).join(' + ') : 'Chọn voucher, voucher ship hoặc đổi điểm',
      vparts.length ? '−' + fmt(vparts.reduce(function (a, v) { return a + v.amount; }, 0)) : (rmNote || nAvail + ' voucher khả dụng · ' + balR.toLocaleString('vi-VN') + ' điểm'),
      vparts.length > 0, !vparts.length && !!rmNote);
    /* v2.1.0 — Figma: dòng "Tự động" (khuyến mãi tự áp) + dòng Đổi điểm (số điểm hiện có). */
    var ap = document.getElementById('coAutoPromo');
    if (ap) ap.innerHTML = t.promos.map(function (p) { return '<div class="co-auto-row"><span class="promo-auto-badge">Tự động</span><span>' + esc(p.title) + '</span><strong>−' + fmt(p.amount) + '</strong></div>'; }).join('');
    var pv = document.getElementById('coPointsVal'); if (pv && window.COSMO8_LOYALTY) pv.textContent = (window.COSMO8_LOYALTY.getState().balance || 0).toLocaleString('vi-VN') + ' điểm';
    co.usePoints = false; /* v1.3.2: điểm chỉ dùng qua "Đổi điểm lấy voucher" trong mục voucher (giống đặt nước). */
    /* Thanh toán */
    var m = PM.find(function (x) { return x.id === co.payment; }) || PM[0];
    /* v2.1.0 — Figma: phương thức thanh toán hiện sẵn dạng danh sách chọn (radio). */
    var PMIC = { qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/></svg>',
      wallet: '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
      card: '<svg viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg>',
      cash: '<svg viewBox="0 0 24 24"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 6v12M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1-3 2.5 1.3 2 3 2.5 3 1 3 2.5-1.3 2.5-3 2.5-3-1.1-3-2.5"/></svg>' };
    var payList = PM.filter(function (x) { return x.id !== 'applepay' && x.id !== 'atm'; });
    document.getElementById('coPay').innerHTML = '<span class="co-opts">' + payList.map(function (x) {
      var ic = x.icon === 'qr' ? PMIC.qr : x.icon === 'card' ? PMIC.card : x.icon === 'cash' ? PMIC.cash : PMIC.wallet;
      var nm = x.id === 'vietqr' ? 'Chuyển khoản VietQR' : x.id === 'card' ? 'Thẻ ATM / Visa / Mastercard' : x.id === 'cod' ? 'Tiền mặt khi nhận hàng (COD)' : x.name;
      var nt = x.id === 'vietqr' ? 'Quét mã bằng app ngân hàng' : x.id === 'cod' ? 'Trả tiền mặt cho shipper' : '';
      var off = x.id === 'cod' && codBlocked();
      return '<span role="button" tabindex="0" class="co-opt' + (x.id === m.id || (m.id === 'atm' && x.id === 'card') ? ' is-on' : '') + (off ? ' is-off' : '') + '" data-pm="' + esc(x.id) + '"><span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic">' + ic + '</span><span class="co-opt-copy"><strong>' + esc(nm) + '</strong>' + (nt ? '<span>' + esc(nt) + '</span>' : '') + '</span></span>';
    }).join('') + '</span>';
    var paySec = document.getElementById('coPay').closest('.co-section');
    var zeroNote = document.getElementById('coPayZero');
    if (!zeroNote) { paySec.insertAdjacentHTML('afterend', '<section class="co-section" id="coPayZero" hidden><div class="co-head"><h2 class="co-title">Thanh toán</h2></div><div class="co-zero-pay">✓ Đơn 0đ — không cần thanh toán</div></section>'); zeroNote = document.getElementById('coPayZero'); }
    paySec.hidden = !t.total; zeroNote.hidden = !!t.total;
    document.getElementById('coNote').value = co.note || '';
    /* Chi tiết */
    var bill = '<div class="co-bill-row"><span>Tạm tính (' + t.itemCount + ' sản phẩm)</span><strong>' + fmt(t.subtotal) + '</strong></div>';
    var promoSum = t.promos.reduce(function (a, p) { return a + p.amount; }, 0);
    if (promoSum) bill += '<div class="co-bill-row is-discount"><span>Khuyến mãi tự động</span><strong>−' + fmt(promoSum) + '</strong></div>';
    if (t.shopVoucher) bill += '<div class="co-bill-row is-discount"><span>Voucher COSMO8</span><strong>−' + fmt(t.shopVoucher.amount) + '</strong></div>';
    if (t.pointVoucher) bill += '<div class="co-bill-row is-discount"><span>✦ Voucher đổi điểm</span><strong>−' + fmt(t.pointVoucher.amount) + '</strong></div>';
    if (t.pointsUsed) bill += '<div class="co-bill-row is-discount"><span>Dùng ' + t.pointsUsed + ' điểm</span><strong>−' + fmt(t.pointsVnd) + '</strong></div>';
    bill += '<div class="co-bill-row"><span>Phí vận chuyển' + (ship.mode === 'delivery' && S.carrierById(ship.carrier) ? ' (' + (S.carrierById(ship.carrier).name === 'Giao Hàng Nhanh' ? 'GHN' : S.carrierById(ship.carrier).name === 'Giao Hàng Tiết Kiệm' ? 'GHTK' : S.carrierById(ship.carrier).name) + ')' : '') + '</span><strong>' + (ship.mode === 'pickup' ? 'Miễn phí' : t.freeShip ? '<s class="shop-muted">' + fmt(t.carrierFee) + '</s> Miễn phí' : fmt(t.shippingFee)) + '</strong></div>';
    if (t.shipVoucher) bill += '<div class="co-bill-row is-discount"><span>Giảm phí vận chuyển</span><strong>−' + fmt(t.shipVoucher.amount) + '</strong></div>';
    bill += '<div class="co-bill-row is-total"><span>Tổng thanh toán</span><strong>' + fmt(t.total) + '</strong></div>';
    document.getElementById('coBill').innerHTML = bill;
    document.getElementById('coPointsEarn').textContent = 'Dự kiến tích +' + t.pointsEarned + ' điểm khi đơn hoàn thành';
    document.getElementById('coBarTotal').textContent = fmt(t.total);
    document.getElementById('coBarSaved').textContent = t.saved ? 'Tiết kiệm ' + fmt(t.saved) : '';
    var place = document.getElementById('coPlace');
    place.disabled = ship.mode === 'pickup' && !ship.storeId;
    place.textContent = !t.total ? 'Đặt hàng · 0đ' : 'Đặt hàng';
  }
  function setRow(id, title, sub, applied, warn) {
    var el = document.getElementById(id);
    el.classList.toggle('is-applied', applied);
    el.querySelector('strong').textContent = title;
    el.querySelector('.co-row-sub').textContent = sub;
    el.querySelector('.co-row-sub').classList.toggle('co-warn', !!warn);
  }

  /* ── Sheet chọn ── */
  var sheet = document.getElementById('coSheet');
  function openSheet(title, html, onClick, footer) {
    document.getElementById('coSheetTitle').textContent = title;
    var body = document.getElementById('coSheetBody'); body.innerHTML = html;
    body.onclick = onClick;
    document.getElementById('coSheetFoot').innerHTML = footer || '';
    document.getElementById('coSheetFoot').hidden = !footer;
    ui.openSheet(sheet);
  }
  document.getElementById('coSheetClose').addEventListener('click', function () { ui.closeSheet(sheet); });

  function carriersSheet() {
    var html = S.carriers().map(function (c) {
      var st = S.carrierStatus(c, co.address), e = S.eta(c);
      return '<button type="button" class="pm-option' + (co.shipping.carrier === c.id ? ' is-selected' : '') + '" data-carrier="' + c.id + '"' + (st.ok ? '' : ' disabled') + '><span class="carrier-logo" style="--c:' + c.color + '">' + esc(c.logo) + '</span><span class="pm-copy"><strong>' + esc(c.tier) + ' · ' + esc(c.name) + (c.express ? ' <em class="shop-express"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg>Hỏa tốc</em>' : '') + '</strong><span' + (st.ok ? '' : ' class="pm-block"') + '>' + esc(st.ok ? e.long : st.reason) + '</span></span><span class="co-amount">' + fmt(c.fee) + '</span><span class="co-radio" aria-hidden="true"></span></button>';
    }).join('');
    openSheet('Đơn vị vận chuyển', html, function (ev) {
      var b = ev.target.closest('[data-carrier]'); if (!b || b.disabled) return;
      co.shipping.carrier = b.getAttribute('data-carrier'); render(); ui.closeSheet(sheet);
    });
  }
  function storesSheet() {
    var html = '<p class="cafe-variant-hint">Tồn kho kiểm tra theo từng chi nhánh, đúng phân loại bạn chọn. Chi nhánh còn thiếu hàng vẫn chọn được — COSMO8 sẽ chuyển hàng từ chi nhánh khác về, thời gian chờ khoảng 1 ngày.</p>' + S.pickupStores(lines).map(function (x) {
      return '<button type="button" class="pm-option' + (co.shipping.storeId === x.store.id ? ' is-selected' : '') + '" data-store="' + x.store.id + '"' + (x.selectable ? '' : ' disabled') + '><span class="carrier-logo" style="--c:var(--rose-pearl)"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg></span><span class="pm-copy"><strong>' + esc(x.store.name) + ' <span class="shop-muted">· ' + esc(x.store.distance) + '</span></strong><span>' + esc(x.store.address) + '</span>' +
        (x.ok ? '<span class="shop-ok">✓ Đủ hàng · ' + esc(S.pickupEta(false).short) + '</span>' : x.transfer ? '<span class="shop-warn">⏳ Chờ chuyển hàng ~1 ngày · thiếu ' + esc(x.missing.map(function (l) { return l.product.name + (l.variantName ? ' ' + l.variantName : ''); }).join(', ')) + '</span>' : '<span class="pm-block">Hết hàng ở mọi chi nhánh</span>') + '</span><span class="co-radio" aria-hidden="true"></span></button>';
    }).join('');
    openSheet('Chọn cửa hàng nhận', html, function (ev) {
      var b = ev.target.closest('[data-store]'); if (!b || b.disabled) return;
      co.shipping.storeId = b.getAttribute('data-store'); render(); ui.closeSheet(sheet);
      if (S.needsTransfer(lines, co.shipping) && window.appToast) window.appToast.info('Chi nhánh này cần chờ chuyển hàng khoảng 1 ngày');
    });
  }
  /* v1.3.2 — Chọn voucher theo kiểu nháp: chạm để chọn, chỉ áp vào đơn khi bấm "Áp dụng".
     Voucher shop chọn 1 + voucher đổi điểm dùng kèm; đổi điểm ngay trong sheet (giống đặt nước). */
  var vDraft = null;
  /* v2.2.1 — 1 bảng chung: mã · Voucher COSMO8 (chọn 1) · Voucher vận chuyển (chọn 1) · Voucher đổi điểm trong ví (dùng kèm) · Đổi điểm lấy voucher.
     Đổi điểm chạy tuần tự: chọn mức điểm → xác nhận → voucher vào ví (hiện trong mục "Voucher đổi điểm", gắn nhãn Mới, KHÔNG tự chọn)
     → khách chọn voucher → bấm Áp dụng. Chọn trong bảng là nháp, chỉ lưu khi bấm Áp dụng. */
  function voucherSheet(kind, keepDraft) {
    if (!keepDraft || !vDraft) vDraft = { shop: co.shopVoucherId || null, ship: co.shipVoucherId || null, point: co.pointVoucherId || null, msg: '', newId: null };
    var listV = S.shopVoucherList(), listShip = S.shipVoucherList(), pts = S.pointVoucherList();
    var preview = Object.assign({}, co, { shopVoucherId: vDraft.shop, shipVoucherId: vDraft.ship, pointVoucherId: vDraft.point });
    var t = S.totals(lines, preview);
    var base = t.subtotal - t.promoTotal;
    var isDel = co.shipping.mode === 'delivery';
    function tagHtml(v) {
      var tg = [];
      if (v.scopeLabel) tg.push(esc(v.scopeLabel));
      if (v.daysLeft != null) tg.push(v.daysLeft <= 3 ? '<b class="co-exp">Còn ' + Math.max(0, v.daysLeft) + ' ngày</b>' : 'HSD còn ' + v.daysLeft + ' ngày');
      return tg.length ? '<small class="co-scope">' + tg.join(' · ') + '</small>' : '';
    }
    function rowsHtml(list, calc, curId, kind2) {
      var scored = list.map(function (v) { return { v: v, r: calc(v) }; });
      var best = scored.filter(function (x) { return x.r.ok; }).sort(function (a, b) { return b.r.amount - a.r.amount; })[0];
      return scored.map(function (x) {
        var v = x.v, r = x.r, isBest = kind2 !== 'point' && best && best.v.id === v.id, isNew = kind2 === 'point' && vDraft.newId === v.id;
        var ic = kind2 === 'ship' ? TRUCK_IC : (v.source === 'wallet' ? STAR_IC : PCT_IC);
        return '<button type="button" class="co-voucher' + (curId === v.id ? ' is-selected' : '') + (isBest ? ' is-best' : '') + (isNew ? ' is-new' : '') + '" data-vid="' + esc(v.id) + '" data-kind="' + kind2 + '"' + (r.ok ? '' : ' disabled') + '>' + (isBest ? '<span class="co-best">★ Lựa chọn tốt nhất</span>' : '') + (isNew ? '<span class="co-best co-new">Mới · vừa đổi điểm</span>' : '') + '<span class="co-voucher-stub' + (kind2 === 'ship' ? ' is-ship' : '') + '">' + ic + '</span><span class="co-voucher-copy"><strong>' + esc(v.title) + '</strong><span>' + esc(v.desc || '') + (v.expires ? ' · HSD ' + esc(v.expires) : '') + '</span>' + tagHtml(v) + (r.ok ? '<em style="color:var(--success)">Giảm ' + fmt(r.amount) + '</em>' + (r.loss ? '<em class="co-warn">Phần dư ' + fmt(r.loss) + ' sẽ không được hoàn</em>' : '') : '<em>' + esc(r.reason) + '</em>') + '</span><span class="co-radio" aria-hidden="true"></span></button>';
      }).join('');
    }
    var L = window.COSMO8_LOYALTY, bal = L ? L.getState().balance : 0;
    var rem = Math.max(0, base - (t.shopVoucher ? t.shopVoucher.amount : 0));
    var remR = Math.max(0, rem - (t.pointVoucher ? t.pointVoucher.amount : 0));
    var opt = L ? L.redeemOptions(remR, bal) : { fit: [], over: null, rateText: '' };
    var html = '<div class="co-code-row"><input class="field-input" id="coCode" placeholder="Nhập mã (VD: SKIN50)" style="text-transform:uppercase"><button class="btn btn-md btn-secondary" type="button" id="coCodeApply">Dùng mã</button></div><p class="co-code-msg' + (vDraft.msg ? ' is-error' : '') + '" id="coCodeMsg">' + esc(vDraft.msg || '') + '</p>' +
      '<div class="co-vgroup"><div class="co-sub">Voucher COSMO8 · chọn 1</div>' +
      (listV.length ? rowsHtml(listV, function (v) { return S.voucherDiscount(v, base); }, vDraft.shop, 'main') : '<p class="cafe-variant-hint">Bạn chưa có voucher COSMO8.</p>') + '</div>' +
      '<div class="co-vgroup"><div class="co-sub">Voucher vận chuyển · chọn 1</div>' +
      (!isDel ? '<p class="cafe-variant-hint">Không cần — nhận tại cửa hàng miễn phí.</p>'
        : t.freeShip && !vDraft.ship ? '<p class="cafe-variant-hint">Không cần — đơn đã được miễn phí vận chuyển.</p>'
        : listShip.length ? rowsHtml(listShip, function (v) { return S.shipVoucherDiscount(v, co.shipping, t.goodsAfterPromo, t.goodsAfterPromo); }, vDraft.ship, 'ship') : '<p class="cafe-variant-hint">Bạn chưa có voucher vận chuyển.</p>') + '</div>' +
      '<div class="co-vgroup" id="coPointGroup"><div class="co-sub">Voucher đổi điểm trong ví · dùng kèm được</div>' +
      (pts.length ? rowsHtml(pts, function (v) { return { ok: rem > 0, amount: Math.min(v.amount, rem), reason: 'Đơn đã được giảm hết', loss: v.amount > rem && rem > 0 ? v.amount - rem : 0 }; }, vDraft.point, 'point') : '<p class="cafe-variant-hint">Ví chưa có voucher đổi điểm. Đổi điểm bên dưới, voucher sẽ hiện ở đây để bạn chọn.</p>') + '</div>' +
      '<div class="co-vgroup"><div class="co-sub">Đổi điểm lấy voucher</div><div class="co-redeem"><p><strong>' + bal.toLocaleString('vi-VN') + ' điểm</strong> · ' + opt.rateText + '</p>' +
        (opt.fit.length ? '<div class="co-redeem-grid">' + opt.fit.map(function (lv) { return '<button type="button" class="chip" data-redeem="' + lv.points + '">' + lv.points + ' điểm → ' + fmt(lv.vnd) + '</button>'; }).join('') + '</div>'
          : opt.over ? '<p class="co-warn">' + esc(L.lossText(opt.over.vnd, remR)) + '</p><div class="co-redeem-grid"><button type="button" class="chip" data-redeem="' + opt.over.points + '">' + opt.over.points + ' điểm → ' + fmt(opt.over.vnd) + '</button></div>'
          : '<p class="shop-muted">' + (remR <= 0 ? 'Đơn đã được giảm hết.' : 'Chưa đủ điểm để đổi.') + '</p>') +
        '<p class="co-redeem-steps">Đổi điểm → xác nhận → voucher vào ví → chọn voucher → Áp dụng</p></div></div>';
    var sum = (t.shopVoucher ? t.shopVoucher.amount : 0) + (t.shipVoucher ? t.shipVoucher.amount : 0) + (t.pointVoucher ? t.pointVoucher.amount : 0);
    var footer = '<div class="co-sheet-actions"><button class="btn btn-lg btn-neutral" type="button" id="coVoucherNone">Bỏ chọn</button><button class="btn btn-lg btn-primary" type="button" id="coVoucherApply">Áp dụng' + (sum ? ' · −' + fmt(sum) : '') + '</button></div>';
    var body0 = document.getElementById('coSheetBody'), keepTop = keepDraft && sheet.classList.contains('is-open') ? body0.scrollTop : 0;
    openSheet('Voucher & đổi điểm', html, function (ev) {
      var b = ev.target.closest('[data-vid]');
      if (b && !b.disabled) {
        var id = b.getAttribute('data-vid'), k = b.getAttribute('data-kind');
        if (k === 'point') vDraft.point = vDraft.point === id ? null : id;
        else if (k === 'ship') vDraft.ship = vDraft.ship === id ? null : id;
        else vDraft.shop = vDraft.shop === id ? null : id;
        vDraft.msg = ''; voucherSheet(kind, true); return;
      }
      var rb = ev.target.closest('[data-redeem]');
      if (rb && !rb.disabled && window.COSMO8_LOYALTY) {
        var points = Number(rb.getAttribute('data-redeem')), L2 = window.COSMO8_LOYALTY;
        var tNow = S.totals(lines, Object.assign({}, co, { shopVoucherId: vDraft.shop, pointVoucherId: vDraft.point, shipVoucherId: vDraft.ship }));
        var lossT = L2.lossText(L2.vndForPoints(points), tNow.total - tNow.shippingFee + (tNow.shipVoucher ? tNow.shipVoucher.amount : 0));
        ui.confirm({ title: 'Đổi ' + points + ' điểm?', text: 'Nhận voucher ' + fmt(L2.vndForPoints(points)) + ' vào ví (cafe & mỹ phẩm, dùng kèm voucher khác). Sau khi đổi, chọn voucher trong mục "Voucher đổi điểm" rồi bấm Áp dụng. ' + (lossT ? lossT + ' ' : '') + L2.confirmNote, confirmLabel: 'Đổi điểm', cancelLabel: 'Để sau', danger: false }).then(function (yes) {
          if (!yes) return;
          var res = L2.redeemCustom(points);
          if (!res.ok) { if (window.appToast) window.appToast.error('Không đủ điểm để đổi.'); return; }
          vDraft.newId = 'wallet:' + res.voucher.id;   /* vào ví, chưa chọn */
          if (window.appToast) window.appToast.success('Voucher ' + fmt(L2.vndForPoints(points)) + ' đã vào ví · chọn voucher để áp dụng');
          voucherSheet(kind, true);
          var nv = document.querySelector('#coSheetBody .co-voucher.is-new'); if (nv && nv.scrollIntoView) nv.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
        return;
      }
      if (ev.target.id === 'coCodeApply') {
        var code = document.getElementById('coCode').value.trim().toUpperCase();
        var v = listV.find(function (x) { return x.code === code; }) || listShip.find(function (x) { return x.code === code; });
        if (!v) { vDraft.msg = 'Mã không tồn tại, đã dùng hoặc hết hạn.'; voucherSheet(kind, true); return; }
        var isShipCode = listShip.indexOf(v) !== -1;
        var r = isShipCode ? (isDel ? S.shipVoucherDiscount(v, co.shipping, t.goodsAfterPromo, t.goodsAfterPromo) : { ok: false, reason: 'Mã vận chuyển chỉ dùng khi giao tận nơi' }) : S.voucherDiscount(v, base);
        if (!r.ok) { vDraft.msg = 'Chưa áp dụng được: ' + r.reason.toLowerCase(); voucherSheet(kind, true); return; }
        if (isShipCode) vDraft.ship = v.id; else vDraft.shop = v.id;
        vDraft.msg = ''; voucherSheet(kind, true);
      }
    }, footer);
    if (keepTop) document.getElementById('coSheetBody').scrollTop = keepTop;
    document.getElementById('coVoucherNone').onclick = function () { vDraft.shop = null; vDraft.ship = null; vDraft.point = null; vDraft.msg = ''; voucherSheet(kind, true); };
    document.getElementById('coVoucherApply').onclick = function () {
      co.shopVoucherId = vDraft.shop; co.shipVoucherId = vDraft.ship; co.pointVoucherId = vDraft.point; removedNote = { shop: '', ship: '' };
      vDraft = null; render(); ui.closeSheet(sheet);
      if (window.appToast) window.appToast.success('Đã áp dụng voucher');
    };
  }
  function paySheet() {
    var groups = []; PM.forEach(function (m) { if (groups.indexOf(m.group) === -1) groups.push(m.group); });
    var html = groups.map(function (g) {
      return '<div class="pm-group-title">' + esc(g === 'Tiền mặt' ? 'Khi nhận hàng' : g) + '</div>' + PM.filter(function (m) { return m.group === g; }).map(function (m) {
        var block = m.id === 'cod' && codBlocked();
        return '<button type="button" class="pm-option' + (co.payment === m.id ? ' is-selected' : '') + '" data-pm="' + m.id + '"' + (block ? ' disabled' : '') + '>' + pmIcon(m) + '<span class="pm-copy"><strong>' + esc(pmName(m)) + '</strong><span' + (block ? ' class="pm-block"' : '') + '>' + esc(block ? S.codEligibility().reason : pmNote(m)) + '</span></span><span class="co-radio" aria-hidden="true"></span></button>';
      }).join('');
    }).join('') + (S.needsTransfer(lines, co.shipping) ? '<label class="co-demo-toggle"><input type="checkbox" id="demoNewCust"' + (isDemoNew() ? ' checked' : '') + '> <span>Giả lập khách mới (chưa có đơn online thành công, chưa tích điểm) — demo</span></label>' : '');
    openSheet('Phương thức thanh toán', html, function (ev) {
      if (ev.target.id === 'demoNewCust') { try { if (ev.target.checked) localStorage.setItem('cosmo8-demo-newcustomer', '1'); else localStorage.removeItem('cosmo8-demo-newcustomer'); } catch (e) {} render(); paySheet(); return; }
      var b = ev.target.closest('[data-pm]'); if (!b || b.disabled) return; co.payment = b.getAttribute('data-pm'); render(); ui.closeSheet(sheet);
    });
  }
  function isDemoNew() { try { return localStorage.getItem('cosmo8-demo-newcustomer') === '1'; } catch (e) { return false; } }
  /* Rule tiền mặt chỉ áp khi nhận tại chi nhánh phải chờ chuyển hàng. */
  function codBlocked() { return S.needsTransfer(lines, co.shipping) && !S.codEligibility().ok; }
  function addressSheet() {
    var a = co.address;
    var html = '<form class="pay-form" id="addrForm" novalidate><div class="field"><label class="field-label" for="aName">Họ tên người nhận</label><input class="field-input" id="aName" value="' + esc(a.name) + '"></div>' +
      '<div class="field"><label class="field-label" for="aPhone">Số điện thoại</label><input class="field-input" id="aPhone" inputmode="tel" value="' + esc(a.phone) + '"></div>' +
      '<div class="field"><label class="field-label" for="aCity">Tỉnh / Thành phố</label><select class="field-input" id="aCity">' + ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Bình Dương'].map(function (c) { return '<option' + (c === a.city ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="field-label" for="aWard">Phường / Xã</label><input class="field-input" id="aWard" value="' + esc(a.ward) + '"></div>' +
      '<div class="field"><label class="field-label" for="aLine">Số nhà, tên đường</label><input class="field-input" id="aLine" value="' + esc(a.line) + '"></div><p class="pay-error" id="aErr" hidden></p></form>';
    openSheet('Địa chỉ nhận hàng', html, null, '<button class="btn btn-lg btn-primary btn-block" type="button" id="addrSave">Lưu địa chỉ</button>');
    document.getElementById('addrSave').onclick = function () {
      var v = function (id) { return document.getElementById(id).value.trim(); };
      var err = document.getElementById('aErr');
      if (v('aName').length < 2 || !/^0\d[\d ]{7,11}$/.test(v('aPhone')) || v('aLine').length < 4 || v('aWard').length < 2) { err.hidden = false; err.textContent = 'Vui lòng nhập đủ họ tên, số điện thoại hợp lệ và địa chỉ.'; return; }
      co.address = { name: v('aName'), phone: v('aPhone'), city: v('aCity'), ward: v('aWard'), line: v('aLine'), inHcm: v('aCity') === 'TP. Hồ Chí Minh' };
      render(); ui.closeSheet(sheet);
      if (!co.address.inHcm && window.appToast) window.appToast.info('Ngoài TP.HCM chưa hỗ trợ giao hỏa tốc.');
    };
  }

  document.getElementById('coAddress').addEventListener('click', addressSheet);
  document.getElementById('coShipRow').addEventListener('click', function () { if (co.shipping.mode === 'delivery') carriersSheet(); else storesSheet(); });
  Array.prototype.slice.call(document.querySelectorAll('[data-ship-mode]')).forEach(function (b) {
    b.addEventListener('click', function () { co.shipping.mode = b.getAttribute('data-ship-mode'); if (co.shipping.mode === 'pickup') co.shipVoucherId = null; if (!co.shipping.carrier) co.shipping.carrier = 'ghn'; render(); });
  });
  document.getElementById('coShopVoucher').addEventListener('click', function () { voucherSheet('shop'); });
  document.getElementById('coPay').addEventListener('click', function (e) {
    var o = e.target.closest('[data-pm]'); if (!o) return;
    if (o.classList.contains('is-off')) { if (window.appToast) window.appToast.info('Đơn cần chuyển hàng: khách mới chưa dùng được tiền mặt.'); return; }
    co.payment = o.getAttribute('data-pm'); render();
  });
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-carrier]'); if (!c) return;
    co.shipping.carrier = c.getAttribute('data-carrier'); render();
  });
  document.getElementById('coNote').addEventListener('input', function () { co.note = this.value; save(); });
  var vat = window.vatInvoice ? window.vatInvoice.mount(document.getElementById('vatSection')) : null;
  document.getElementById('coPlace').addEventListener('click', function () {
    var vatCheck = vat ? vat.validate() : { ok: true, value: null };
    if (!vatCheck.ok) { if (window.appToast) window.appToast.error(vatCheck.message); return; }
    co.vatInvoice = vatCheck.value;
    var btn = this; btn.disabled = true;
    if (window.appLoading) window.appLoading.show('Đang đặt hàng…');
    svc.placeOrder(co).then(function (order) {
      co.shopVoucherId = null; co.shipVoucherId = null; co.pointVoucherId = null; co.usePoints = false; co.note = ''; co.vatInvoice = null; co.buyNow = null; save();
      if (window.appLoading) window.appLoading.hide();
      /* v1.4: đơn 0đ đã được ghi nhận "Không cần thanh toán" — đi thẳng tới màn đơn. */
      window.location.href = order.status === 'awaiting_payment' ? './shop-payment.html?order=' + encodeURIComponent(order.id) : './shop-order.html?order=' + encodeURIComponent(order.id) + '&placed=1';
    }).catch(function (e) { if (window.appLoading) window.appLoading.hide(); btn.disabled = false; if (window.appToast) window.appToast.error(e.message); });
  });
  /* v1.4.1 — Mua ngay: "Sửa" chỉ sửa món đang mua (phân loại + số lượng) bằng sheet, KHÔNG đi sang giỏ hàng và không đụng giỏ. */
  (function () {
    var link = document.getElementById('coEditItems'), note = document.getElementById('coBuyNowNote');
    if (!co.buyNow || !link) return;
    note.innerHTML = '<p class="shop-buynow-note">Mua ngay · chỉ thanh toán sản phẩm này. Giỏ hàng của bạn được giữ nguyên.</p>';
    var bs = document.createElement('section');
    bs.className = 'sheet co-sheet shop-buy-sheet'; bs.id = 'coBuyNowSheet'; bs.setAttribute('data-cafe-sheet', ''); bs.setAttribute('role', 'dialog'); bs.setAttribute('aria-hidden', 'true'); bs.setAttribute('inert', '');
    document.querySelector('.device').appendChild(bs);
    var dv = '', dq = 1;
    function paint() {
      var p = S.product(co.buyNow.productId), vs = p.variants || [], avail = S.onlineAvail(p, dv), cov = S.coverage(p, dv), unit = S.salePrice(p, dv).sale;
      bs.innerHTML = '<div class="sheet-handle"></div>' +
        '<div class="shop-buy-head">' + thumb(p) + '<div><strong class="shop-price-lg has-sale-price">' + S.priceHtml(p, dv) + '</strong><span class="' + (avail ? 'shop-ok' : 'pm-block') + '">' + (avail ? 'Còn hàng · ' + cov.available + '/' + cov.total + ' cửa hàng có sẵn' : 'Hết hàng phân loại này') + '</span></div><button class="sheet-close" type="button" data-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="m18 6-12 12M6 6l12 12"/></svg></button></div>' +
        '<div class="sheet-body">' + (vs.length ? '<div class="co-sub">Phân loại</div><div class="shop-variant-grid">' + vs.map(function (v) { var ok = S.onlineAvail(p, v.id); return '<button type="button" class="chip' + (v.id === dv ? ' active' : '') + '" data-v="' + esc(v.id) + '"' + (ok ? '' : ' disabled') + '>' + esc(v.name) + (ok ? '' : ' · hết') + '</button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="sheet-footer shop-buy-foot"><div class="shop-qty-row"><span>Số lượng</span><div class="cafe-stepper"><button type="button" data-q="-1"' + (dq <= 1 ? ' disabled' : '') + ' aria-label="Giảm"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><output>' + dq + '</output><button type="button" data-q="1"' + (dq >= 99 ? ' disabled' : '') + ' aria-label="Tăng"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></div></div>' +
        '<button class="btn btn-lg btn-primary btn-block" type="button" data-go' + (avail ? '' : ' disabled') + '>Cập nhật · ' + fmt(unit * dq) + '</button></div>';
    }
    link.addEventListener('click', function (e) { e.preventDefault(); dv = co.buyNow.variantId || ''; dq = co.buyNow.qty || 1; paint(); ui.openSheet(bs); });
    bs.addEventListener('click', function (e) {
      var v = e.target.closest('[data-v]'); if (v && !v.disabled) { dv = v.getAttribute('data-v'); paint(); return; }
      var q = e.target.closest('[data-q]'); if (q && !q.disabled) { dq = Math.max(1, Math.min(99, dq + Number(q.getAttribute('data-q')))); paint(); return; }
      if (e.target.closest('[data-close]')) { ui.closeSheet(bs); return; }
      if (e.target.closest('[data-go]')) {
        co.buyNow.variantId = dv; co.buyNow.qty = dq; save();
        lines = S.checkoutLines(co); ui.closeSheet(bs); render();
      }
    });
  })();
  render();
})();
