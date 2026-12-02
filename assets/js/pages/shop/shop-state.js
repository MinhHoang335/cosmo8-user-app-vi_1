/* Đặt mỹ phẩm online — giỏ hàng, tính tiền, vận chuyển, đơn hàng (localStorage, giả lập backend).
   Trạng thái đơn giao hàng: placed (Chờ xác nhận) → confirmed (Chờ lấy hàng) → shipping (Đang giao) → delivered (Đã giao) → done (Hoàn thành).
   Nhận tại cửa hàng:        placed (Chờ xác nhận) → preparing (Đang chuẩn bị) → ready (Sẵn sàng nhận) → done (Hoàn thành). Hủy: cancelled. */
(function () {
  var D = window.COSMO8_SHOP_DATA;
  var P = window.COSMO8_PRODUCTS;
  var S = window.COSMO8_STOCK;
  var CART_KEY = 'cosmo8-shop-cart-v1';
  var ORDERS_KEY = 'cosmo8-shop-orders-v1';
  var CHECKOUT_KEY = 'cosmo8-shop-checkout-v1';
  var USED_KEY = 'cosmo8-shop-used-vouchers-v1';

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function read(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? clone(f) : v; } catch (e) { return clone(f); } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return clone(v); }
  function fmt(v) { return Number(Math.round(v)).toLocaleString('vi-VN') + ' ₫'; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dm(d) { return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); }
  var WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  function now() {
    var demo = null; try { demo = localStorage.getItem('cosmo8-demo-now'); } catch (e) {}
    var d = new Date();
    if (demo && /^\d\d:\d\d$/.test(demo)) d.setHours(+demo.slice(0, 2), +demo.slice(3), 0, 0);
    return d;
  }
  function toMin(t) { return (+t.slice(0, 2)) * 60 + (+t.slice(3, 5)); }

  /* ── Sản phẩm, giá theo phiên bản ── */
  function product(id) { return P.byId(id); }
  function basePrice(p) { return parseInt(String(p.price).replace(/[^\d]/g, ''), 10) || 0; }
  function ml(name) { var m = /([\d.]+)\s*(ml|g|pcs)/i.exec(name || ''); return m ? parseFloat(m[1]) : null; }
  function variants(p) { return S.variantsOf(p); }
  function variantOf(p, variantId) { var vs = (p.variants || []); return vs.find(function (v) { return v.id === variantId; }) || null; }
  function priceOf(p, variantId) {
    var base = basePrice(p);
    var vs = p.variants || [];
    if (!vs.length || !variantId) return base;
    var first = ml(vs[0].name), cur = ml((variantOf(p, variantId) || {}).name);
    if (!first || !cur || first === cur) return base;
    return Math.round(base * Math.pow(cur / first, 0.8) / 1000) * 1000;
  }
  /* v1.4: giảm giá theo danh mục (serum −15%, sữa rửa mặt −25%) là GIÁ BÁN trên từng sản phẩm — hiển thị giống nhau ở danh sách, chi tiết, giỏ hàng, thanh toán. */
  function salePromo(p) { return (D.autoPromotions || []).find(function (pr) { return pr.category && pr.percent && p && p.category === pr.category; }) || null; }
  function salePrice(p, variantId) {
    var list = priceOf(p, variantId), pr = salePromo(p);
    if (!pr) return { list: list, sale: list, percent: 0, promo: null };
    var sale = Math.round(list * (100 - pr.percent) / 100 / 1000) * 1000;
    return { list: list, sale: sale, percent: pr.percent, promo: pr };
  }
  function priceHtml(p, variantId, opts) {
    var sp = salePrice(p, variantId), pre = opts && opts.from ? 'Từ ' : '';
    if (!sp.percent) return '<span class="px-sale">' + pre + fmt(sp.list) + '</span>';
    return '<span class="px-sale">' + pre + fmt(sp.sale) + '</span> <s class="px-list">' + fmt(sp.list) + '</s> <em class="px-off">−' + sp.percent + '%</em>';
  }
  function stores() { return ((window.COSMO8_STORES && window.COSMO8_STORES.all()) || []).filter(function (s) { return s.isActive !== false; }); }
  function storeAvail(p, storeId, variantId) { return S.isAvailable(p, storeId, variantId || ''); }
  /* Giao hàng xuất từ kho tổng: còn hàng nếu còn ở ít nhất 1 cửa hàng. */
  function onlineAvail(p, variantId) { return p.inStock !== false && S.coverage(p, variantId || '').available > 0; }
  function coverage(p, variantId) { return S.coverage(p, variantId || ''); }

  /* ── Giỏ hàng ── */
  function cart() { return read(CART_KEY, []).filter(function (l) { return !!product(l.productId); }); }
  function saveCart(c) { return write(CART_KEY, c); }
  function lineKey(pid, vid) { return pid + '|' + (vid || ''); }
  function addToCart(pid, vid, qty, opts) {
    var c = cart(); var key = lineKey(pid, vid);
    var ex = c.find(function (l) { return l.key === key; });
    if (ex) { ex.qty = Math.min(99, ex.qty + qty); ex.addedAt = Date.now(); }
    else c.unshift({ key: key, productId: pid, variantId: vid || '', qty: qty, selected: true, addedAt: Date.now() });
    if (opts && opts.only) c.forEach(function (l) { l.selected = l.key === key; });
    return saveCart(c);
  }
  function lineView(l) {
    var p = product(l.productId); if (!p) return null;
    var v = variantOf(p, l.variantId);
    var sp = salePrice(p, l.variantId);
    return Object.assign({}, l, { product: p, variantName: v ? v.name : '', unit: sp.sale, listUnit: sp.list, salePercent: sp.percent, available: onlineAvail(p, l.variantId) });
  }
  function selectedLines(c) { return (c || cart()).map(lineView).filter(function (l) { return l && l.selected && l.available; }); }
  /* v1.4: "Mua ngay" đi thẳng thanh toán với đúng SL vừa chọn — không cộng dồn vào giỏ, không bỏ chọn món khác trong giỏ. */
  function checkoutLines(co) {
    co = co || read(CHECKOUT_KEY, {});
    if (co.buyNow && product(co.buyNow.productId)) {
      var l = lineView({ key: lineKey(co.buyNow.productId, co.buyNow.variantId), productId: co.buyNow.productId, variantId: co.buyNow.variantId || '', qty: co.buyNow.qty || 1, selected: true, buyNow: true });
      return l && l.available ? [l] : [];
    }
    return selectedLines();
  }
  function cartCount() { return cart().reduce(function (s, l) { return s + l.qty; }, 0); }

  /* ── Khuyến mãi & voucher ── */
  function subtotal(lines) { return lines.reduce(function (s, l) { return s + (l.listUnit || l.unit) * l.qty; }, 0); }
  function paySubtotal(lines) { return lines.reduce(function (s, l) { return s + l.unit * l.qty; }, 0); }
  function itemCount(lines) { return lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  function autoPromotions(lines) {
    var sub = subtotal(lines), out = [];
    D.autoPromotions.forEach(function (pr) {
      var amount = 0;
      if (pr.category) {
        var catLines = lines.filter(function (l) { return l.product.category === pr.category; });
        if (!catLines.length) return;
        if (pr.bundle) {
          var units = []; catLines.forEach(function (l) { for (var i = 0; i < l.qty; i++) units.push(l.unit); });
          units.sort(function (a, b) { return a - b; });
          var free = Math.floor(units.length / pr.bundle);
          for (var j = 0; j < free; j++) amount += units[j];
        } else {
          amount = catLines.reduce(function (s, l) { return s + ((l.listUnit || l.unit) - l.unit) * l.qty; }, 0);
        }
      } else {
        if (itemCount(lines) >= (pr.minItems || 0) && paySubtotal(lines) >= (pr.minSubtotal || 0)) amount = pr.amount;
      }
      if (amount > 0) out.push({ id: pr.id, title: pr.title, amount: amount });
    });
    return out;
  }
  function promoHints(lines) {
    var sub = paySubtotal(lines), hints = [];
    D.autoPromotions.forEach(function (pr) {
      /* v1.4.1 — Mua 2 tặng 1: đang có 1–2 món thì nhắc mua thêm để nhận quà (trước đây im lặng nên khách tưởng ưu đãi không hoạt động). */
      if (pr.category && pr.bundle) {
        var n = 0; lines.forEach(function (l) { if (l.product.category === pr.category) n += l.qty; });
        if (n > 0 && n % pr.bundle !== 0) hints.push(pr.title + ': mua thêm ' + (pr.bundle - (n % pr.bundle)) + ' ' + (pr.unit || 'sản phẩm') + ' để được tặng 1 (món giá thấp nhất)');
      }
      if (pr.minSubtotal && !pr.category && (itemCount(lines) < pr.minItems || sub < pr.minSubtotal)) {
        var parts = [];
        if (itemCount(lines) < pr.minItems) parts.push('thêm ' + (pr.minItems - itemCount(lines)) + ' sản phẩm');
        if (sub < pr.minSubtotal) parts.push('mua thêm ' + fmt(pr.minSubtotal - sub));
        hints.push(pr.title + ': ' + parts.join(' và '));
      }
    });
    return hints;
  }
  function usedVouchers() { return read(USED_KEY, []); }
  function setUsed(id, on) { var u = usedVouchers().filter(function (x) { return x !== id; }); if (on) u.push(id); write(USED_KEY, u); }
  function walletVouchers() {
    var L = window.COSMO8_LOYALTY; if (!L) return [];
    return L.getState().vouchers.filter(function (v) { return !v.used && !(L.isExpired && L.isExpired(v)); }).map(function (v) {
      var amount = v.points ? L.vndForPoints(v.points) : (parseInt(String(v.value || 0), 10) || 0) * 1000;
      return { id: 'wallet:' + v.id, walletId: v.id, source: 'wallet', title: 'Voucher đổi điểm ' + fmt(amount), desc: 'Đổi từ ' + (v.points || 0) + ' điểm', amount: amount, expiresAt: v.expiresAt, daysLeft: L.daysLeft ? L.daysLeft(v) : null, scope: 'all', stack: true, scopeLabel: 'Cafe & mỹ phẩm · dùng kèm voucher khác' };
    });
  }
  function shopVoucherList() {
    var used = usedVouchers();
    return D.shopVouchers.filter(function (v) { return used.indexOf(v.id) === -1; }).filter(function (v) { return !window.COSMO8_LOYALTY || window.COSMO8_LOYALTY.tierAllows(v); }).map(function (v) { return Object.assign({ source: 'shop', scope: 'retail', stack: false, scopeLabel: 'Chỉ mỹ phẩm · chọn 1, dùng kèm voucher đổi điểm' }, v); });
  }
  function shipVoucherList() {
    var used = usedVouchers();
    return D.shipVouchers.filter(function (v) { return used.indexOf(v.id) === -1; }).map(function (v) { return Object.assign({ source: 'ship', scope: 'retail', stack: true, scopeLabel: 'Chỉ mỹ phẩm giao tận nơi · dùng kèm voucher khác' }, v); });
  }
  function voucherDiscount(v, base) {
    if (!v) return { ok: false, amount: 0, reason: '' };
    if (v.minSubtotal && base < v.minSubtotal) return { ok: false, amount: 0, reason: 'Mua thêm ' + fmt(v.minSubtotal - base) + ' để dùng' };
    var a = v.amount || 0;
    if (v.percent) { a = Math.floor(base * v.percent / 100); if (v.maxDiscount) a = Math.min(a, v.maxDiscount); }
    return { ok: a > 0, amount: Math.min(a, base), reason: '' };
  }
  var FREE_SHIP = D.freeShipThreshold || 500000;
  function freeShip(carrier, goods) { return !carrier.express && goods >= FREE_SHIP; }
  function shipFee(carrier, goods) { return freeShip(carrier, goods) ? 0 : carrier.fee; }
  function shipVoucherDiscount(v, ship, base, goods) {
    if (!v) return { ok: false, amount: 0, reason: '' };
    if (ship.mode !== 'delivery') return { ok: false, amount: 0, reason: 'Chỉ áp dụng khi giao hàng' };
    var carrier = carrierById(ship.carrier);
    if (goods != null && freeShip(carrier, goods)) return { ok: false, amount: 0, reason: 'Đơn đã được miễn phí vận chuyển' };
    if (v.expressOnly && !carrier.express) return { ok: false, amount: 0, reason: 'Chỉ áp dụng giao hỏa tốc' };
    if (v.noExpress && carrier.express) return { ok: false, amount: 0, reason: 'Không áp dụng giao hỏa tốc' };
    if (v.minSubtotal && base < v.minSubtotal) return { ok: false, amount: 0, reason: 'Mua thêm ' + fmt(v.minSubtotal - base) + ' để dùng' };
    var a = v.shipAmount || 0;
    if (v.shipPercent) { a = Math.floor(carrier.fee * v.shipPercent / 100); if (v.maxDiscount) a = Math.min(a, v.maxDiscount); }
    return { ok: true, amount: Math.min(a, carrier.fee), reason: '' };
  }

  /* ── Vận chuyển & thời gian nhận ── */
  function carrierById(id) { return D.carriers.find(function (c) { return c.id === id; }) || D.carriers[1]; }
  function carrierStatus(c, address) {
    if (!c.express) return { ok: true };
    if (address && address.inHcm === false) return { ok: false, reason: 'Hỏa tốc chỉ giao nội thành TP.HCM' };
    var m = now().getHours() * 60 + now().getMinutes();
    if (m < toMin(c.from) || m > toMin(c.to)) return { ok: false, reason: 'Nhận đơn hỏa tốc ' + c.from + '–' + c.to };
    return { ok: true };
  }
  function addWorkDays(d, n) { var x = new Date(d); var added = 0; while (added < n) { x.setDate(x.getDate() + 1); if (x.getDay() !== 0) added++; } return x; }
  function eta(c) {
    var n = now();
    if (c.express) {
      var a = new Date(n.getTime() + c.hours[0] * 3600000), b = new Date(n.getTime() + c.hours[1] * 3600000);
      return { short: 'Trong ' + c.hours[0] + '–' + c.hours[1] + ' giờ', long: 'Nhận hôm nay, ' + hm(a) + '–' + hm(b) };
    }
    var d1 = addWorkDays(n, c.days[0]), d2 = addWorkDays(n, c.days[1]);
    return { short: c.days[0] + '–' + c.days[1] + ' ngày', long: 'Nhận từ ' + WEEKDAY[d1.getDay()] + ' ' + dm(d1) + ' đến ' + WEEKDAY[d2.getDay()] + ' ' + dm(d2) };
  }
  function pickupEta(transfer) {
    var n = now(), pk = D.pickup;
    if (transfer) {
      var t2 = new Date(n.getTime() + 24 * 3600000);
      var tm = t2.getHours() * 60 + t2.getMinutes();
      if (tm < toMin(pk.open)) t2.setHours(+pk.open.slice(0, 2), 0, 0, 0);
      if (tm > toMin(pk.close) - 60) { t2.setDate(t2.getDate() + 1); t2.setHours(+pk.open.slice(0, 2), 0, 0, 0); }
      return { short: 'Sau khoảng 1 ngày', long: 'Chờ chuyển hàng ~1 ngày · sẵn sàng từ ' + WEEKDAY[t2.getDay()] + ' ' + dm(t2) + ' ' + hm(t2) + ' · giữ hàng ' + pk.holdDays + ' ngày' };
    }
    var ready = new Date(n.getTime() + pk.prepHours * 3600000);
    var m = ready.getHours() * 60 + ready.getMinutes();
    if (n.getHours() * 60 + n.getMinutes() < toMin(pk.open)) { ready = new Date(n); ready.setHours(+pk.open.slice(0, 2) + pk.prepHours, 0, 0, 0); return { short: 'Hôm nay từ ' + hm(ready), long: 'Sẵn sàng nhận hôm nay từ ' + hm(ready) + ' · giữ hàng ' + pk.holdDays + ' ngày' }; }
    if (m > toMin(pk.close) || ready.getDate() !== n.getDate()) { var t = new Date(n); t.setDate(t.getDate() + 1); t.setHours(+pk.open.slice(0, 2) + pk.prepHours, 0, 0, 0); return { short: 'Ngày mai từ ' + hm(t), long: 'Sẵn sàng nhận ' + WEEKDAY[t.getDay()] + ' ' + dm(t) + ' từ ' + hm(t) + ' · giữ hàng ' + pk.holdDays + ' ngày' }; }
    return { short: 'Sau khoảng ' + pk.prepHours + ' giờ', long: 'Sẵn sàng nhận hôm nay từ ' + hm(ready) + ' · giữ hàng ' + pk.holdDays + ' ngày' };
  }
  /* Cửa hàng đủ hàng cho toàn bộ món đã chọn. */
  function pickupStores(lines) {
    return stores().map(function (s) {
      var missing = lines.filter(function (l) { return !storeAvail(l.product, s.id, l.variantId); });
      var transfer = !!missing.length && missing.every(function (l) { return onlineAvail(l.product, l.variantId); });
      return { store: s, ok: !missing.length, transfer: transfer, selectable: !missing.length || transfer, missing: missing };
    }).sort(function (a, b) { return (b.ok - a.ok) || a.missing.length - b.missing.length || (parseFloat(String(a.store.distance).replace(',', '.')) - parseFloat(String(b.store.distance).replace(',', '.'))); });
  }

  /* ── Rule tiền mặt (giống đặt nước) — áp dụng khi đơn nhận tại cửa hàng phải chờ chuyển hàng.
     Cho phép nếu khách có ≥ 1 đơn online (đã thanh toán online) hoàn thành, hoặc đã từng tích điểm tại COSMO8. ── */
  function codEligibility() {
    var done = read(ORDERS_KEY, []).concat(read('cosmo8-cafe-orders-v2', [])).filter(function (o) { return o.status === 'done' && o.payment && o.payment.online; }).length;
    if (done > 0) return { ok: true, basis: 'Đã có ' + done + ' đơn online thành công' };
    var demoNew = false; try { demoNew = localStorage.getItem('cosmo8-demo-newcustomer') === '1'; } catch (e) {}
    var L = window.COSMO8_LOYALTY;
    if (!demoNew && L) { var ls = L.getState(); if (ls.balance > 0 || ls.transactions.some(function (t) { return t.type === 'EARN'; })) return { ok: true, basis: 'Đã có giao dịch tích điểm tại COSMO8' }; }
    return { ok: false, reason: 'Đơn cần chuyển hàng giữa chi nhánh chỉ nhận tiền mặt khi bạn đã có ít nhất 1 đơn online thành công hoặc đã từng tích điểm tại COSMO8.' };
  }
  function needsTransfer(lines, ship) {
    if (!ship || ship.mode !== 'pickup' || !ship.storeId) return false;
    var x = pickupStores(lines).find(function (p) { return p.store.id === ship.storeId; });
    return !!(x && x.transfer);
  }

  /* ── Tổng tiền ── */
  function totals(lines, co) {
    co = co || {};
    var ship = co.shipping || { mode: 'delivery', carrier: 'ghn' };
    var sub = subtotal(lines);
    var promos = autoPromotions(lines);
    var promoTotal = promos.reduce(function (s, p) { return s + p.amount; }, 0);
    var afterPromo = Math.max(0, sub - promoTotal);
    var shopV = co.shopVoucherId ? shopVoucherList().find(function (v) { return v.id === co.shopVoucherId; }) : null;
    var sv = voucherDiscount(shopV, afterPromo);
    var carrier0 = carrierById(ship.carrier);
    var isFree = ship.mode === 'delivery' && freeShip(carrier0, afterPromo);
    var shippingFee = ship.mode === 'delivery' ? shipFee(carrier0, afterPromo) : 0;
    var shipV = co.shipVoucherId ? shipVoucherList().find(function (v) { return v.id === co.shipVoucherId; }) : null;
    var fv = shipVoucherDiscount(shipV, ship, afterPromo, afterPromo);
    var afterShopV = Math.max(0, afterPromo - (sv.ok ? sv.amount : 0));
    /* v1.2: voucher đổi điểm dùng KÈM voucher shop. */
    var ptV = co.pointVoucherId ? walletVouchers().find(function (v) { return v.id === co.pointVoucherId; }) : null;
    var ptVAmount = ptV ? Math.min(ptV.amount, afterShopV) : 0;
    var goods = Math.max(0, afterShopV - ptVAmount);
    var L = window.COSMO8_LOYALTY;
    var balance = L ? L.getState().balance : 0;
    var maxPts = Math.min(Math.floor(balance / 100) * 100, window.COSMO8_LOYALTY.redemption().cap_points);
    while (maxPts > 0 && L.vndForPoints(maxPts) > goods * 0.5) maxPts -= 100;
    var usePts = co.usePoints && maxPts > 0 ? maxPts : 0;
    var ptsVnd = usePts ? L.vndForPoints(usePts) : 0;
    var total = Math.max(0, goods - ptsVnd + shippingFee - (fv.ok ? fv.amount : 0));
    return {
      subtotal: sub, promos: promos, promoTotal: promoTotal, hints: promoHints(lines),
      shopVoucher: shopV && sv.ok ? { id: shopV.id, title: shopV.title, source: shopV.source, walletId: shopV.walletId, amount: sv.amount } : null,
      shopVoucherError: shopV && !sv.ok ? sv.reason : '',
      pointVoucher: ptV && ptVAmount > 0 ? { id: ptV.id, title: ptV.title, source: 'wallet', walletId: ptV.walletId, amount: ptVAmount } : null,
      shippingFee: shippingFee, carrierFee: ship.mode === 'delivery' ? carrier0.fee : 0, freeShip: isFree, freeShipThreshold: FREE_SHIP,
      freeShipGap: ship.mode === 'delivery' && !carrier0.express && !isFree ? FREE_SHIP - afterPromo : 0, goodsAfterPromo: afterPromo,
      shipVoucher: shipV && fv.ok ? { id: shipV.id, title: shipV.title, amount: fv.amount } : null,
      shipVoucherError: shipV && !fv.ok ? fv.reason : '',
      maxPoints: maxPts, pointsUsed: usePts, pointsVnd: ptsVnd,
      total: total, itemCount: itemCount(lines),
      saved: promoTotal + (sv.ok ? sv.amount : 0) + (fv.ok ? fv.amount : 0) + ptsVnd,
      pointsEarned: L && L.pointsFor ? L.pointsFor(Math.max(0, total - shippingFee)) : Math.floor(Math.max(0, total - shippingFee) / D.pointsPerVnd)
    };
  }

  /* ── Đơn hàng ── */
  /* v1.4: đơn thanh toán online chưa trả tiền = "Chờ thanh toán", chưa gửi cửa hàng; quá hạn thì tự hủy và trả voucher. */
  var sweeping = false;
  function sweepExpired() {
    if (sweeping) return; sweeping = true;
    try {
      read(ORDERS_KEY, []).forEach(function (o) {
        if (o.status === 'awaiting_payment' && o.payment && o.payment.expiresAt && Date.parse(o.payment.expiresAt) < Date.now()) service.cancelOrder(o.id, 'Quá hạn thanh toán', 'payment');
      });
    } finally { sweeping = false; }
  }
  function orders() { sweepExpired(); return read(ORDERS_KEY, []); }
  function getOrder(id) { return (sweeping ? read(ORDERS_KEY, []) : orders()).find(function (o) { return o.id === id; }) || null; }
  function saveOrder(o) {
    var all = orders(); var i = all.findIndex(function (x) { return x.id === o.id; });
    var prevStatus = i === -1 ? null : all[i].status;
    if (i === -1) all.unshift(o); else all[i] = o; write(ORDERS_KEY, all);
    /* Thông báo khi trạng thái đơn đổi (đặt thành công, xác nhận, đang giao, đã giao, sẵn sàng, hoàn thành, hủy). */
    if (window.COSMO8_NOTIFY) { try { window.COSMO8_NOTIFY.orderStatus(o, 'shop', prevStatus, o.shipping && o.shipping.storeName); } catch (e) {} }
    return clone(o);
  }
  var FLOW = { delivery: ['placed', 'confirmed', 'shipping', 'delivered', 'done'], pickup: ['placed', 'preparing', 'ready', 'done'] };
  var LABEL = { awaiting_payment: 'Chờ thanh toán', placed: 'Chờ xác nhận', confirmed: 'Chờ lấy hàng', shipping: 'Đang giao', delivered: 'Đã giao', preparing: 'Đang chuẩn bị', ready: 'Sẵn sàng nhận', done: 'Hoàn thành', cancelled: 'Đã hủy' };
  function makeId() { var d = new Date(); return 'MP' + pad(d.getDate()) + pad(d.getMonth() + 1) + '-' + String(Math.floor(10000 + Math.random() * 89999)); }

  var service = {
    placeOrder: function (co) {
      var lines = checkoutLines(co);
      if (!lines.length) return Promise.reject(new Error('Chưa có sản phẩm nào được chọn.'));
      var ship = co.shipping;
      var method = (window.COSMO8_CAFE_DATA.paymentMethods || []).find(function (m) { return m.id === co.payment; }) || { id: 'cod', name: 'Thanh toán khi nhận hàng', online: false };
      if (ship.mode === 'pickup') {
        var ps = pickupStores(lines).find(function (x) { return x.store.id === ship.storeId; });
        if (!ps || !ps.selectable) return Promise.reject(new Error('Có sản phẩm đã hết ở mọi chi nhánh. Vui lòng kiểm tra lại giỏ hàng.'));
        if (ps.transfer && !method.online && !codEligibility().ok) return Promise.reject(new Error(codEligibility().reason));
      } else {
        var cs = carrierStatus(carrierById(ship.carrier), co.address);
        if (!cs.ok) return Promise.reject(new Error(cs.reason));
      }
      var t = totals(lines, co);
      var carrier = ship.mode === 'delivery' ? carrierById(ship.carrier) : null;
      var store = ship.mode === 'pickup' ? stores().find(function (s) { return s.id === ship.storeId; }) : null;
      var nowIso = new Date().toISOString();
      var payNow = !!method.online && t.total > 0;
      var st0 = payNow ? 'awaiting_payment' : 'placed';
      var order = {
        id: makeId(), createdAt: nowIso, status: st0, history: [{ status: st0, at: nowIso }],
        lines: lines.map(function (l) { return { productId: l.productId, variantId: l.variantId, variantName: l.variantName, name: l.product.name, brand: l.product.brand, tint: l.product.tint, qty: l.qty, unit: l.unit }; }),
        shipping: ship.mode === 'delivery'
          ? { mode: 'delivery', carrier: carrier.id, carrierName: carrier.name, tier: carrier.tier, express: !!carrier.express, eta: eta(carrier).long, tracking: null }
          : (function () {
              var px = pickupStores(lines).find(function (p) { return p.store.id === store.id; });
              return { mode: 'pickup', storeId: store.id, storeName: store.name, storeAddress: store.address, eta: pickupEta(px.transfer).long, pickupCode: 'MP-' + Math.floor(1000 + Math.random() * 9000),
                transfer: px.transfer ? { items: px.missing.map(function (l) { return l.product.name + (l.variantName ? ' ' + l.variantName : ''); }) } : null };
            })(),
        address: ship.mode === 'delivery' ? clone(co.address) : null,
        note: co.note || '',
        vatInvoice: co.vatInvoice || null,
        totals: t,
        payment: t.total <= 0
          ? { method: 'none', label: 'Không cần thanh toán (0 ₫)', online: false, status: 'paid', paidAt: nowIso, zeroTotal: true, expiresAt: null }
          : { method: method.id, label: method.id === 'cod' ? 'Thanh toán khi nhận hàng' : method.name, online: !!method.online, status: method.online ? 'pending' : 'cod', expiresAt: method.online ? new Date(Date.now() + 10 * 60000).toISOString() : null },
        pointsCredited: false
      };
      return new Promise(function (resolve) {
        setTimeout(function () {
          if (t.shopVoucher) { if (t.shopVoucher.source === 'wallet') window.COSMO8_LOYALTY.markUsed(t.shopVoucher.walletId); else setUsed(t.shopVoucher.id, true); }
          if (t.shipVoucher) setUsed(t.shipVoucher.id, true);
          if (t.pointVoucher) window.COSMO8_LOYALTY.markUsed(t.pointVoucher.walletId);
          if (t.pointsUsed && window.COSMO8_LOYALTY) window.COSMO8_LOYALTY.spend(t.pointsUsed, order.id + ':use');
          if (!co.buyNow) { var keys = lines.map(function (l) { return l.key; }); saveCart(cart().filter(function (l) { return keys.indexOf(l.key) === -1; })); }
          saveOrder(order);
          resolve(clone(order));
        }, 700);
      });
    },
    markPaid: function (id, detail) {
      var o = getOrder(id); if (!o || o.status === 'cancelled') return o;
      o.payment.status = 'paid'; o.payment.paidAt = new Date().toISOString(); o.payment.detail = detail || null;
      if (o.status === 'awaiting_payment') { o.status = 'placed'; o.history.push({ status: 'placed', at: o.payment.paidAt }); }
      return saveOrder(o);
    },
    cancelOrder: function (id, reason, by) {
      var o = getOrder(id); if (!o) return null;
      if (by === 'customer' && o.status !== 'placed' && o.status !== 'awaiting_payment') throw new Error('Đơn đã được xác nhận, không thể tự hủy. Vui lòng liên hệ CSKH.');
      if (o.status === 'cancelled' || o.status === 'done') return o;
      o.status = 'cancelled'; o.cancelReason = reason || 'Đơn đã bị hủy'; o.cancelledBy = by || 'shop'; o.cancelledAt = new Date().toISOString();
      o.history.push({ status: 'cancelled', at: o.cancelledAt });
      var t = o.totals;
      if (t.shopVoucher) { if (t.shopVoucher.source === 'wallet' && window.COSMO8_LOYALTY.restoreVoucher) window.COSMO8_LOYALTY.restoreVoucher(t.shopVoucher.walletId); else setUsed(t.shopVoucher.id, false); }
      if (t.shipVoucher) setUsed(t.shipVoucher.id, false);
      if (t.pointVoucher && window.COSMO8_LOYALTY.restoreVoucher) window.COSMO8_LOYALTY.restoreVoucher(t.pointVoucher.walletId);
      if (t.pointsUsed && window.COSMO8_LOYALTY) window.COSMO8_LOYALTY.earn(t.pointsUsed, o.id + ':refund-points');
      var wasPaid = o.payment.status === 'paid' && !o.payment.zeroTotal;
      if (wasPaid) o.payment.status = 'refunding';
      else if (o.payment.status === 'pending') o.payment.status = 'failed';
      o.refundNote = (t.shopVoucher || t.shipVoucher || t.pointVoucher ? 'Voucher đã được trả về ví' + (t.pointVoucher || (t.shopVoucher && t.shopVoucher.source === 'wallet') ? ' (voucher đổi điểm được gia hạn thêm ' + ((window.COSMO8_LOYALTY && window.COSMO8_LOYALTY.policy.returnExtendDays) || 7) + ' ngày)' : '') + '. ' : '') + (t.pointsUsed ? t.pointsUsed + ' điểm đã được hoàn. ' : '');
      return saveOrder(o);
    },
    changePaymentMethod: function (id, methodId) {
      var o = getOrder(id);
      if (!o || o.status !== 'awaiting_payment') throw new Error('Đơn không còn ở trạng thái chờ thanh toán.');
      var m = (window.COSMO8_CAFE_DATA.paymentMethods || []).find(function (x) { return x.id === methodId; });
      if (!m || !m.online) throw new Error('Phương thức thanh toán không hợp lệ.');
      o.payment.method = m.id; o.payment.label = m.name;
      return saveOrder(o);
    },
    failPayment: function (id, reason) { return this.cancelOrder(id, reason || 'Thanh toán bị từ chối', 'payment'); },
    advance: function (id) {
      var o = getOrder(id); if (!o || o.status === 'cancelled' || o.status === 'done') return o;
      if (o.payment.status === 'pending' || o.status === 'awaiting_payment') return o;
      var flow = FLOW[o.shipping.mode]; var i = flow.indexOf(o.status);
      if (i < flow.length - 1) { o.status = flow[i + 1]; o.history.push({ status: o.status, at: new Date().toISOString() }); }
      /* Mã vận đơn chỉ có khi cửa hàng đã đặt đơn vị vận chuyển (bước "Chờ lấy hàng"). */
      if (o.shipping.mode === 'delivery' && o.status === 'confirmed' && !o.shipping.tracking) {
        var c = carrierById(o.shipping.carrier);
        o.shipping.tracking = (c.logo.replace(/\W/g, '') + Date.now().toString().slice(-9)).toUpperCase();
        o.shipping.trackingAt = new Date().toISOString();
      }
      if (o.status === 'done') this.credit(o);
      return saveOrder(o);
    },
    credit: function (o) {
      if (o.pointsCredited) return;
      if (o.payment.status === 'cod') o.payment.status = 'paid-on-delivery';
      if (o.totals.pointsEarned && window.COSMO8_LOYALTY) window.COSMO8_LOYALTY.earn(o.totals.pointsEarned, o.id, { title: o.lines.map(function (l) { return l.brand + ' ' + l.name; }).slice(0, 1).join('') + (o.lines.length > 1 ? ' +' + (o.lines.length - 1) : ''), channel: 'retail', amount: o.totals.total, where: o.shipping.mode === 'pickup' ? 'Nhận tại cửa hàng · ' + String(o.shipping.storeName || '').replace('COSMO8 ', '') : 'Giao tận nơi' });
      o.pointsCredited = true;
    },
    reorder: function (o) { o.lines.forEach(function (l) { addToCart(l.productId, l.variantId, l.qty); }); var keys = o.lines.map(function (l) { return lineKey(l.productId, l.variantId); }); var c = cart(); c.forEach(function (l) { l.selected = keys.indexOf(l.key) !== -1; }); saveCart(c); }
  };

  window.shopState = {
    fmt: fmt, salePrice: salePrice, priceHtml: priceHtml, checkoutLines: checkoutLines, freeShipThreshold: FREE_SHIP, product: product, variants: variants, variantOf: variantOf, priceOf: priceOf, basePrice: basePrice,
    onlineAvail: onlineAvail, storeAvail: storeAvail, coverage: coverage, stores: stores,
    cart: cart, saveCart: saveCart, addToCart: addToCart, lineView: lineView, selectedLines: selectedLines, cartCount: cartCount, lineKey: lineKey,
    totals: totals, autoPromotions: autoPromotions, shopVoucherList: shopVoucherList, shipVoucherList: shipVoucherList, pointVoucherList: walletVouchers, voucherDiscount: voucherDiscount, shipVoucherDiscount: shipVoucherDiscount,
    carriers: function () { return D.carriers; }, carrierById: carrierById, carrierStatus: carrierStatus, eta: eta, pickupEta: pickupEta, pickupStores: pickupStores, codEligibility: codEligibility, needsTransfer: needsTransfer,
    orders: orders, getOrder: getOrder, saveOrder: saveOrder, FLOW: FLOW, LABEL: LABEL,
    readCheckout: function () { return read(CHECKOUT_KEY, {}); }, writeCheckout: function (c) { return write(CHECKOUT_KEY, c); },
    defaultAddress: function () { return clone(D.defaultAddress); }
  };
  window.shopService = service;

  /* Bộ chuyển cho màn thanh toán dùng chung (cafe-payment.js). */
  window.PAYMENT_ADAPTER = {
    getOrder: function (id) {
      var o = getOrder(id); if (!o) return null;
      return { id: o.id, status: o.status, total: o.totals.total, itemCount: o.totals.itemCount, payment: o.payment, voucherReturned: !!(o.totals.shopVoucher || o.totals.shipVoucher) };
    },
    markPaid: function (id, d) { service.markPaid(id, d); },
    fail: function (id, reason) { var o = service.failPayment(id, reason); return { id: o.id, voucherReturned: !!(o.totals.shopVoucher || o.totals.shipVoucher) }; },
    changeMethod: function (id, methodId) { service.changePaymentMethod(id, methodId); },
    successUrl: function (id) { return './shop-order.html?order=' + encodeURIComponent(id) + '&placed=1'; },
    viewUrl: function (id) { return './shop-order.html?order=' + encodeURIComponent(id); },
    retry: function (id) { service.reorder(getOrder(id)); window.location.href = './shop-checkout.html'; },
    backUrl: './shop-checkout.html',
    merchant: 'COSMO8 Beauty',
    listUrl: './shop-orders.html'
  };
})();
