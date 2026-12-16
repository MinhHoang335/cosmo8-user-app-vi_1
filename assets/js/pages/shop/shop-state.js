/* Đặt mỹ phẩm online — giỏ hàng, tính tiền, vận chuyển, đơn hàng (localStorage, giả lập backend).
   Trạng thái đơn giao hàng: placed (Đã đặt) → confirmed (Chờ lấy hàng) → shipping (Đang giao) → delivered (Đã giao) → done (Đã nhận hàng).
   v1.6: khách bấm "Đã nhận được hàng" hoặc app tự xác nhận sau 72 giờ kể từ Đã giao → mở đổi/trả 72 giờ (hồ sơ riêng, key cosmo8-shop-returns-v1).
   Nhận tại cửa hàng:        placed (Đã đặt) → preparing (Đang chuẩn bị) → ready (Sẵn sàng) → done (Hoàn thành). Huỷ: cancelled. */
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
  function fmt(v) { return Number(Math.round(v)).toLocaleString('vi-VN') + 'đ'; }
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
    var vv = variantOf(p, variantId); if (vv && vv.price) return vv.price;   /* v2.4.0 — phân loại có giá riêng */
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
  function onlineAvail(p, variantId) { var vv = variantOf(p, variantId); if (vv && vv.out) return false; return p.inStock !== false && S.coverage(p, variantId || '').available > 0; }
  function coverage(p, variantId) { return S.coverage(p, variantId || ''); }

  /* ── Giỏ hàng ── */
  function cart() { return read(CART_KEY, []).filter(function (l) { return !!product(l.productId); }); }
  function saveCart(c) { return write(CART_KEY, c); }
  function lineKey(pid, vid, shade) { return pid + '|' + (vid || '') + (shade ? '@' + shade : ''); }
  function shadeOf(p, id) { return ((p && p.shades) || []).filter(function (x) { return x.id === id; })[0] || null; }
  function addToCart(pid, vid, qty, opts) {
    /* v2.4.0 — sản phẩm có màu sắc (Figma PDP): mỗi tổ hợp phân loại × màu là một dòng giỏ riêng */
    var pp = product(pid), shade = (opts && opts.shade) || (pp && pp.shades ? pp.defaultShade || '' : '');
    var c = cart(); var key = lineKey(pid, vid, shade);
    var ex = c.find(function (l) { return l.key === key; });
    if (ex) { ex.qty = Math.min(99, ex.qty + qty); ex.addedAt = Date.now(); }
    else c.unshift({ key: key, productId: pid, variantId: vid || '', shade: shade || '', qty: qty, selected: true, addedAt: Date.now() });
    if (opts && opts.only) c.forEach(function (l) { l.selected = l.key === key; });
    return saveCart(c);
  }
  function lineView(l) {
    var p = product(l.productId); if (!p) return null;
    var v = variantOf(p, l.variantId);
    var sp = salePrice(p, l.variantId);
    var sh = shadeOf(p, l.shade);
    return Object.assign({}, l, { product: p, variantName: (v ? v.name : '') + (sh ? (v ? ' · ' : '') + sh.name : ''), unit: sp.sale, listUnit: sp.list, salePercent: sp.percent, available: onlineAvail(p, l.variantId) });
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
        /* v2.1.0 — câu gợi ý theo Figma: "Thêm 1 sản phẩm (đơn từ 500.000đ) để được giảm 50.000đ — Trọn bộ chu trình" */
        var p0 = parts.join(' và '); p0 = p0.charAt(0).toUpperCase() + p0.slice(1);
        hints.push(p0 + (pr.minSubtotal ? ' (đơn từ ' + fmt(pr.minSubtotal) + ')' : '') + (pr.amount ? ' để được giảm ' + fmt(pr.amount) : '') + ' — ' + pr.title);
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
    /* v2.4.0 — SRS BR-VOU-01: mỗi đơn chỉ 1 voucher giảm giá (voucher cửa hàng tặng HOẶC voucher đổi điểm) + 1 voucher vận chuyển. Đã có voucher cửa hàng thì bỏ qua voucher đổi điểm. */
    var ptV = co.pointVoucherId && !co.shopVoucherId ? walletVouchers().find(function (v) { return v.id === co.pointVoucherId; }) : null;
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
  /* v1.4: đơn thanh toán online chưa trả tiền = "Chờ thanh toán", chưa gửi cửa hàng; quá hạn thì tự huỷ và trả voucher. */
  var sweeping = false;
  function sweepExpired() {
    if (sweeping) return; sweeping = true;
    try {
      read(ORDERS_KEY, []).forEach(function (o) {
        if (o.status === 'awaiting_payment' && o.payment && o.payment.expiresAt && Date.parse(o.payment.expiresAt) < Date.now()) service.cancelOrder(o.id, 'Quá hạn thanh toán', 'payment');
        /* v1.6: quá 72 giờ kể từ "Đã giao" mà khách chưa xác nhận và không báo "Chưa nhận được hàng" → tự chuyển "Đã nhận hàng". */
        if (o.status === 'delivered') { var rs = receiveState(o); if (rs && !rs.issue && Date.parse(rs.autoAt) <= Date.now()) service.markReceived(o.id, 'auto', rs.autoAt); }
      });
    } finally { sweeping = false; }
  }
  function orders() { sweepExpired(); return read(ORDERS_KEY, []); }
  function getOrder(id) { return (sweeping ? read(ORDERS_KEY, []) : orders()).find(function (o) { return o.id === id; }) || null; }
  function saveOrder(o) {
    var all = orders(); var i = all.findIndex(function (x) { return x.id === o.id; });
    var prevStatus = i === -1 ? null : all[i].status;
    if (i === -1) all.unshift(o); else all[i] = o; write(ORDERS_KEY, all);
    /* Thông báo khi trạng thái đơn đổi (đặt thành công, xác nhận, đang giao, đã giao, sẵn sàng, hoàn thành, huỷ). */
    /* v2.2.0: module thông báo chưa nạp (đang tải trang) → báo sau DOMContentLoaded. */
    var fire = function () { if (window.COSMO8_NOTIFY) { try { window.COSMO8_NOTIFY.orderStatus(o, 'shop', prevStatus, o.shipping && o.shipping.storeName); } catch (e) {} } };
    if (window.COSMO8_NOTIFY || document.readyState !== 'loading') fire(); else document.addEventListener('DOMContentLoaded', fire);
    return clone(o);
  }
  var FLOW = { delivery: ['placed', 'confirmed', 'shipping', 'delivered', 'done'], pickup: ['placed', 'preparing', 'ready', 'done'] };
  var LABEL = { awaiting_payment: 'Chờ thanh toán', placed: 'Đã đặt', confirmed: 'Chờ lấy hàng', shipping: 'Đang giao', delivered: 'Đã giao', preparing: 'Đang chuẩn bị', ready: 'Sẵn sàng', done: 'Đã nhận hàng', cancelled: 'Đã huỷ' };
  var nextOrderCode = function (prefix) {
    /* v2.4.0 — SRS BR-ORD-03: mã đơn = tiền tố (C8C đặt nước · C8S Silence Order · C8M mỹ phẩm) + YYMMDD + số thứ tự 4 chữ số trong ngày của loại đơn, bắt đầu 0001. */
    var d = new Date(), ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var key = 'cosmo8-order-seq-v1', seq = {};
    try { seq = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
    var k = prefix + '-' + ymd, n = (seq[k] || 0) + 1; seq[k] = n;
    try { localStorage.setItem(key, JSON.stringify(seq)); } catch (e) {}
    return k + '-' + String(n).padStart(4, '0');
  };
  function makeId() { return nextOrderCode('C8M'); }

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
          ? { method: 'none', label: 'Không cần thanh toán (0đ)', online: false, status: 'paid', paidAt: nowIso, zeroTotal: true, expiresAt: null }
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
      if (by === 'customer' && o.status !== 'placed' && o.status !== 'awaiting_payment') throw new Error('Đơn đã được xác nhận, không thể tự huỷ. Vui lòng liên hệ CSKH.');
      if (o.status === 'cancelled' || o.status === 'done') return o;
      o.status = 'cancelled'; o.cancelReason = reason || 'Đơn đã bị huỷ'; o.cancelledBy = by || 'shop'; o.cancelledAt = new Date().toISOString();
      o.history.push({ status: 'cancelled', at: o.cancelledAt });
      var t = o.totals;
      if (t.shopVoucher) { if (t.shopVoucher.source === 'wallet' && window.COSMO8_LOYALTY.restoreVoucher) window.COSMO8_LOYALTY.restoreVoucher(t.shopVoucher.walletId, o.cancelledBy); else setUsed(t.shopVoucher.id, false); }
      if (t.shipVoucher) setUsed(t.shipVoucher.id, false);
      if (t.pointVoucher && window.COSMO8_LOYALTY.restoreVoucher) window.COSMO8_LOYALTY.restoreVoucher(t.pointVoucher.walletId, o.cancelledBy);
      if (t.pointsUsed && window.COSMO8_LOYALTY) window.COSMO8_LOYALTY.earn(t.pointsUsed, o.id + ':refund-points');
      var wasPaid = o.payment.status === 'paid' && !o.payment.zeroTotal;
      if (wasPaid) o.payment.status = 'refunding';
      else if (o.payment.status === 'pending') o.payment.status = 'failed';
      o.refundNote = (t.shopVoucher || t.shipVoucher || t.pointVoucher ? 'Voucher đã được trả về ví' + (o.cancelledBy === 'shop' || o.cancelledBy === 'store' ? ' (giữ hạn cũ; hạn còn dưới 7 ngày thì được nâng thành 7 ngày kể từ lúc huỷ)' : ' với hạn cũ') + '. ' : '') + (t.pointsUsed ? t.pointsUsed + ' điểm đã được hoàn. ' : '');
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
      if (o.status === 'delivered') return this.markReceived(id, 'customer');
      if (i < flow.length - 1) { o.status = flow[i + 1]; o.history.push({ status: o.status, at: new Date().toISOString() }); }
      if (o.status === 'delivered') o.deliveredAt = o.history[o.history.length - 1].at;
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

  /* ══════════ v1.6 — Xác nhận nhận hàng & Đổi / trả hàng ══════════
     Nguồn: "COSMO8 E-commerce — Quy trình đổi trả" (03/12/2026).
     - Đơn chỉ mở đổi/trả khi ở "Đã nhận hàng"; hạn gửi yêu cầu 72 giờ kể từ lúc chuyển sang "Đã nhận hàng".
     - Hồ sơ đổi/trả là bản ghi riêng gắn mã đơn gốc; đơn gốc giữ nguyên trạng thái, chỉ thêm badge.
     - Trả hàng: shipper lấy tận nơi hoặc mang tới cửa hàng. Đổi hàng: chỉ tại cửa hàng.
     - Không tự đánh dấu hoàn tiền / đổi hàng thành công: mọi bước do cửa hàng / cổng thanh toán cập nhật. */
  var RETURNS_KEY = 'cosmo8-shop-returns-v1';
  var HOUR = 3600000;
  /* v2.3.0 — theo "COSMO8 – Chính sách đổi, trả và hoàn tiền": đổi ý trong 15 ngày kể từ ngày nhận hàng; khiếu nại chất lượng/an toàn
     tiếp nhận cả khi đã mở hoặc quá 15 ngày; COSMO8 xác nhận tiếp nhận ≤3 ngày làm việc; lệnh hoàn ≤3 ngày làm việc sau khi duyệt. */
  var RT_POLICY = { autoReceiveHours: 72, windowHours: 15 * 24, windowDays: 15, ackWorkDays: 3, refundWorkDays: 3, returnShipFee: 25000, tz: 'Asia/Ho_Chi_Minh', hotline: '1900 0888', visitDays: 3 };
  /* v2.0.3 — Ràng buộc ảnh/video bằng chứng đổi/trả (Hoàng chốt 08/12/2026; dùng cho SRS):
     ảnh: ≥1, tối đa 6, ≤10 MB/ảnh, JPG/PNG/HEIC, app nén về cạnh dài 1920px;
     video: tối đa 1, ≤50 MB, ≤60 giây, MP4/MOV, nén về 720p (production);
     tổng mỗi yêu cầu ≤100 MB; lý do "Thiếu hàng" / "Giao sai" bắt buộc có video mở hộp; lưu file 90 ngày sau khi đóng hồ sơ (chờ pháp chế). */
  var RT_EVIDENCE = {
    maxImages: 6, maxImageBytes: 10 * 1024 * 1024, imageExt: ['jpg', 'jpeg', 'png', 'heic', 'heif'], imageMaxEdge: 1920,
    maxVideos: 1, maxVideoBytes: 50 * 1024 * 1024, maxVideoSec: 60, videoExt: ['mp4', 'mov'],
    maxTotalBytes: 100 * 1024 * 1024, videoRequiredReasons: ['missing', 'wrong_item'], retentionDays: 90
  };
  function evKind(f) {
    var ext = String(f.name || '').split('.').pop().toLowerCase(), t = String(f.type || '');
    if (/^image\//.test(t) || RT_EVIDENCE.imageExt.indexOf(ext) !== -1) return RT_EVIDENCE.imageExt.indexOf(ext) !== -1 || /^image\/(jpeg|png|heic|heif)$/.test(t) ? 'image' : 'bad-image';
    if (/^video\//.test(t) || RT_EVIDENCE.videoExt.indexOf(ext) !== -1) return RT_EVIDENCE.videoExt.indexOf(ext) !== -1 || /^video\/(mp4|quicktime)$/.test(t) ? 'video' : 'bad-video';
    return 'bad';
  }
  /* Kiểm tra cả bộ bằng chứng; trả về danh sách lỗi (rỗng = hợp lệ). reasonId để biết có bắt buộc video không. */
  function evidenceErrors(list, reasonId) {
    var e = [], imgs = list.filter(function (f) { return evKind(f) === 'image'; }), vids = list.filter(function (f) { return evKind(f) === 'video'; });
    var total = list.reduce(function (n, f) { return n + (f.size || 0); }, 0);
    if (!imgs.length) e.push('Cần ít nhất 1 ảnh.');
    if (imgs.length > RT_EVIDENCE.maxImages) e.push('Tối đa ' + RT_EVIDENCE.maxImages + ' ảnh.');
    if (vids.length > RT_EVIDENCE.maxVideos) e.push('Tối đa ' + RT_EVIDENCE.maxVideos + ' video.');
    if (list.some(function (f) { return evKind(f) === 'image' && f.size > RT_EVIDENCE.maxImageBytes; })) e.push('Ảnh vượt 10 MB.');
    if (list.some(function (f) { return evKind(f) === 'video' && f.size > RT_EVIDENCE.maxVideoBytes; })) e.push('Video vượt 50 MB.');
    if (list.some(function (f) { return evKind(f) === 'video' && f.duration > RT_EVIDENCE.maxVideoSec; })) e.push('Video dài hơn 60 giây — vui lòng cắt ngắn.');
    if (list.some(function (f) { return /^bad/.test(evKind(f)); })) e.push('Chỉ nhận ảnh JPG, PNG, HEIC hoặc video MP4, MOV.');
    if (total > RT_EVIDENCE.maxTotalBytes) e.push('Tổng dung lượng vượt 100 MB.');
    if (RT_EVIDENCE.videoRequiredReasons.indexOf(reasonId) !== -1 && !vids.length) e.push('Lý do này cần 1 video quay lúc mở hộp.');
    return e;
  }
  /* v2.4.4 — Danh sách lý do đổi/trả theo Figma (9 lý do cố định, KHÔNG có "Lý do khác"); id cũ giữ nguyên để hồ sơ đã tạo vẫn đọc được. */
  var RT_REASONS = [
    { id: 'missing', label: 'Thiếu hàng', fault: true },
    { id: 'wrong_item', label: 'Người bán gửi sai hàng', fault: true },
    { id: 'damaged', label: 'Hàng bể vỡ', fault: true },
    { id: 'expiry', label: 'Hết hạn sử dụng / Hạn sử dụng gần', fault: true },
    { id: 'not_as_described', label: 'Khác với mô tả', fault: true },
    { id: 'used', label: 'Hàng đã qua sử dụng', fault: true },
    { id: 'irritation', label: 'Sản phẩm gây kích ứng', fault: true },
    { id: 'defect', label: 'Lỗi nhà sản xuất', fault: true },
    { id: 'change_mind', label: 'Đổi ý (sản phẩm còn nguyên tem, nhãn mác, bao bì)', fault: false }
  ];
  /* hồ sơ cũ chọn "Lý do khác" vẫn hiện nhãn */
  var RT_REASON_LEGACY = { other: 'Lý do khác' };
  var RT_LABEL = {
    submitted: 'Đã gửi yêu cầu', reviewing: 'Chờ cửa hàng duyệt',
    approved_ship: 'Đã duyệt — chờ gửi hàng', in_transit: 'Đang vận chuyển hoàn', received: 'Cửa hàng đã nhận', inspecting: 'Đang kiểm tra',
    refunding: 'Đang hoàn tiền', refunded: 'Đã hoàn tiền', refund_failed: 'Hoàn tiền lỗi — CSKH đang xử lý',
    approved_visit: 'Đã duyệt — chờ khách đến cửa hàng', exchanging: 'Đang đổi hàng', exchanged: 'Đã đổi hàng',
    rejected: 'Bị từ chối', cancelled: 'Khách đã huỷ yêu cầu'
  };
  var RT_VOID = ['cancelled', 'rejected'];
  var RT_FINAL = ['refunded', 'exchanged', 'rejected', 'cancelled'];
  /* Cổng hỗ trợ hoàn tiền tự động về phương thức gốc (VietQR chuyển khoản tay và COD thì không). */
  var REFUNDABLE_GATEWAYS = ['momo', 'zalopay', 'shopeepay', 'applepay', 'card', 'atm'];
  var VISIT_SLOTS = ['10:00–12:00', '14:00–17:00', '18:00–21:00'];
  var PICKUP_SLOTS = ['08:00–12:00', '13:00–17:00', '18:00–21:00'];

  function rtLabel(r, st) {
    st = st || r.status;
    if (st === 'approved_ship' && r.method === 'store') return 'Đã duyệt — chờ mang tới cửa hàng';
    if (st === 'rejected' && r.rejectStage === 'inspection') return 'Không đạt kiểm tra — từ chối hoàn tiền';
    return RT_LABEL[st] || st;
  }
  /* Hiển thị giờ theo Asia/Ho_Chi_Minh: "15:30 ngày 06/12/2026". */
  function vnTime(iso) {
    try {
      var parts = new Intl.DateTimeFormat('vi-VN', { timeZone: RT_POLICY.tz, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(iso));
      var g = function (t) { return (parts.find(function (x) { return x.type === t; }) || {}).value; };
      return g('hour') + ':' + g('minute') + ' ngày ' + g('day') + '/' + g('month') + '/' + g('year');
    } catch (e) { var d = new Date(iso); return hm(d) + ' ngày ' + dm(d) + '/' + d.getFullYear(); }
  }
  /* v2.4.4 — Hạn đổi/trả (Hoàng chốt): hết 23:59:59 ngày thứ 15 kể từ ngày nhận hàng, theo giờ Việt Nam (UTC+7);
     ngày nhận hàng tính là ngày thứ 1 → nhận 01/12 thì hạn 23:59 ngày 15/12. Trước đây tính tròn 15 × 24 giờ từ giờ nhận. */
  function returnDeadline(receivedIso) {
    var VN = 7 * HOUR, DAY = 24 * HOUR;
    var dayStartVN = Math.floor((Date.parse(receivedIso) + VN) / DAY) * DAY;
    return dayStartVN + RT_POLICY.windowDays * DAY - 1000 - VN;
  }
  function lastAt(o, st) { for (var i = o.history.length - 1; i >= 0; i--) if (o.history[i].status === st) return o.history[i].at; return null; }
  /* Trạng thái nhận hàng của đơn giao: chờ xác nhận (Đã giao) hoặc đã nhận + hạn đổi/trả. */
  function receiveState(o) {
    if (!o || !o.shipping || o.shipping.mode !== 'delivery') return null;
    if (o.status === 'delivered') {
      var at = o.deliveredAt || lastAt(o, 'delivered') || o.createdAt;
      var issue = o.deliveryIssue && !o.deliveryIssue.resolvedAt ? o.deliveryIssue : null;
      return { pending: true, deliveredAt: at, autoAt: new Date(Date.parse(at) + RT_POLICY.autoReceiveHours * HOUR).toISOString(), issue: issue };
    }
    if (o.status === 'done') {
      var r = o.receivedAt || lastAt(o, 'done') || o.createdAt;
      var dl = new Date(returnDeadline(r));
      return { received: true, receivedAt: r, by: o.receivedBy || 'customer', deadline: dl.toISOString(), open: Date.now() < dl.getTime() };
    }
    return null;
  }

  /* ── Hồ sơ đổi/trả ── */
  function returnsAll() { return read(RETURNS_KEY, []); }
  function returnsFor(orderId) { return returnsAll().filter(function (r) { return r.orderId === orderId; }); }
  function getReturn(id) { return returnsAll().find(function (r) { return r.id === id; }) || null; }
  var RT_NOTE = {
    reviewing: ['Đã gửi yêu cầu đổi/trả', function (r) { return 'Hồ sơ ' + r.id + ' đang chờ cửa hàng duyệt.'; }],
    approved_ship: ['Yêu cầu trả hàng được duyệt', function (r) { return r.method === 'store' ? 'Mang hàng tới ' + r.store.name + ' và đưa mã ' + r.id + ' cho nhân viên.' : 'Shipper sẽ tới lấy hàng ' + r.pickup.date + ' · ' + r.pickup.slot + '.'; }],
    approved_visit: ['Yêu cầu đổi hàng được duyệt', function (r) { return 'Hẹn bạn tại ' + r.store.name + ' ' + r.visit.date + ' · ' + r.visit.slot + '. Hàng đổi đang được giữ.'; }],
    received: ['Cửa hàng đã nhận hàng hoàn', function (r) { return 'Hồ sơ ' + r.id + ': hàng đang chờ kiểm tra.'; }],
    inspecting: ['Đang kiểm tra hàng', function (r) { return 'Hồ sơ ' + r.id + ' đang được kiểm tra tình trạng.'; }],
    refunding: ['Đang hoàn tiền', function (r) { return fmt(r.settlement.refund) + ' đang được hoàn về ' + r.refundTo.label + '.'; }],
    refunded: ['Hoàn tiền thành công', function (r) { return fmt(r.settlement.refund) + ' đã về ' + r.refundTo.label + '.'; }],
    refund_failed: ['Hoàn tiền chưa thành công', function (r) { return 'CSKH đang xử lý hồ sơ ' + r.id + ' và sẽ liên hệ bạn.'; }],
    exchanged: ['Đổi hàng thành công', function (r) { return 'Hồ sơ ' + r.id + ' đã hoàn tất tại ' + r.store.name + '.'; }],
    rejected: ['Yêu cầu đổi/trả bị từ chối', function (r) { return 'Hồ sơ ' + r.id + ': ' + (r.rejectReason || '') + '.'; }],
    cancelled: ['Đã huỷ yêu cầu đổi/trả', function (r) { return 'Hồ sơ ' + r.id + ' đã được huỷ theo yêu cầu của bạn.'; }]
  };
  function notifyReturn(r, key, custom) {
    if (!window.COSMO8_NOTIFY) return;
    var row = custom || RT_NOTE[key || r.status]; if (!row) return;
    try { window.COSMO8_NOTIFY.push({ id: 'rt-' + r.id + '-' + (key || r.status) + '-' + r.history.length, type: 'order', title: row[0], text: typeof row[1] === 'function' ? row[1](r) : row[1], href: '../shop/shop-order.html?order=' + encodeURIComponent(r.orderId) + '&rt=' + encodeURIComponent(r.id) }); } catch (e) {}
  }
  function saveReturn(r, opts) {
    var all = returnsAll(); var i = all.findIndex(function (x) { return x.id === r.id; });
    var prev = i === -1 ? null : all[i].status;
    if (i === -1) all.unshift(r); else all[i] = r;
    write(RETURNS_KEY, all);
    if (!(opts && opts.silent) && r.status !== prev) notifyReturn(r);
    return clone(r);
  }
  function pushRt(r, st, note, extra) { r.status = st; r.history.push(Object.assign({ status: st, at: new Date().toISOString(), note: note || '' }, extra || {})); }
  function needStatus(r, list, msg) { if (!r) throw new Error('Không tìm thấy hồ sơ đổi/trả.'); if (list.indexOf(r.status) === -1) throw new Error(msg || 'Hồ sơ không ở bước phù hợp.'); }
  /* Số lượng còn được đổi/trả của từng dòng (trừ các hồ sơ chưa huỷ / chưa bị từ chối). */
  function returnedQty(orderId, idx, exceptId) {
    return returnsFor(orderId).filter(function (r) { return r.id !== exceptId && RT_VOID.indexOf(r.status) === -1; })
      .reduce(function (s, r) { return s + r.items.filter(function (it) { return it.idx === idx; }).reduce(function (a, it) { return a + it.qty; }, 0); }, 0);
  }
  function returnableLines(o) { return o.lines.map(function (l, idx) { return { idx: idx, line: l, max: Math.max(0, l.qty - returnedQty(o.id, idx)) }; }); }
  function canReturn(o) {
    var rs = receiveState(o);
    if (!rs) return { ok: false, reason: 'Đổi/trả chỉ áp dụng cho đơn giao tận nơi.' };
    if (rs.pending) return { ok: false, reason: 'Xác nhận "Đã nhận được hàng" để mở đổi/trả.' };
    if (!returnableLines(o).some(function (x) { return x.max > 0; })) return { ok: false, reason: 'Tất cả sản phẩm trong đơn đã có yêu cầu đổi/trả.' };
    /* v2.3.0: quá 15 ngày vẫn tiếp nhận khiếu nại chất lượng/an toàn (lỗi, sai/thiếu, hết hạn khi bán, kích ứng); chỉ khoá lý do đổi ý/khác. */
    if (!rs.open) return { ok: true, qualityOnly: true, expired: true, deadline: rs.deadline, reason: 'Đã quá ' + RT_POLICY.windowDays + ' ngày (' + vnTime(rs.deadline) + '): chỉ tiếp nhận khiếu nại chất lượng/an toàn.' };
    return { ok: true, deadline: rs.deadline };
  }
  /* v2.0.4 — Còn huỷ được không + lý do (dùng chung cho nút huỷ ở app và kiểm tra phía xử lý). */
  function canCancelReturn(r) {
    if (!r) return { ok: false, reason: 'Không tìm thấy hồ sơ đổi/trả.' };
    if (r.pickedUpAt || r.status === 'in_transit') return { ok: false, reason: 'Hàng đã giao cho bên vận chuyển nên không thể huỷ yêu cầu. Vui lòng liên hệ CSKH nếu cần hỗ trợ.' };
    if (['submitted', 'reviewing', 'approved_ship', 'approved_visit'].indexOf(r.status) === -1) {
      if (RT_FINAL.indexOf(r.status) !== -1) return { ok: false, reason: 'Hồ sơ đã kết thúc.' };
      return { ok: false, reason: 'Cửa hàng đã tiếp nhận hàng hoặc đang xử lý nên không thể huỷ. Vui lòng liên hệ CSKH nếu cần hỗ trợ.' };
    }
    var until = r.type === 'exchange' ? 'trước khi cửa hàng bắt đầu đổi hàng cho bạn' : r.method === 'courier' ? 'trước khi giao hàng cho shipper' : 'trước khi cửa hàng nhận hàng hoàn';
    return { ok: true, until: until };
  }
  function returnBadge(orderId) {
    var rs = returnsFor(orderId).filter(function (r) { return r.status !== 'cancelled'; });
    if (!rs.length) return null;
    if (rs.some(function (r) { return RT_FINAL.indexOf(r.status) === -1; })) return { label: 'Đang đổi/trả', tone: 'wait' };
    if (rs.some(function (r) { return r.status === 'refunded'; })) return { label: 'Đã hoàn tiền', tone: 'ok' };
    if (rs.some(function (r) { return r.status === 'exchanged'; })) return { label: 'Đã đổi hàng', tone: 'ok' };
    return { label: 'Đổi/trả bị từ chối', tone: 'bad' };
  }

  /* ── Bảng quyết toán ──
     Tính theo dòng & số lượng được duyệt, giá thực trả (không dùng giá niêm yết). Tách: tiền hàng, khuyến mãi tự động mất điều kiện,
     voucher (mất điều kiện → trừ toàn bộ & trả voucher về ví), voucher đổi điểm và điểm đã dùng (phân bổ theo tỷ lệ), phí giao ban đầu, phí ship hoàn. */
  function orderLineViews(o, qtyOf) {
    return o.lines.map(function (l, idx) {
      var p = product(l.productId) || { category: '' };
      return { product: p, qty: qtyOf(idx, l), unit: l.unit, listUnit: l.unit };
    }).filter(function (l) { return l.qty > 0; });
  }
  /* Giá trị hàng sau khuyến mãi tự động (giảm % theo danh mục đã nằm trong đơn giá). */
  function goodsValue(lines) {
    var pay = paySubtotal(lines);
    var promo = autoPromotions(lines).filter(function (p) { var d = D.autoPromotions.find(function (x) { return x.id === p.id; }); return !(d && d.percent); }).reduce(function (s, p) { return s + p.amount; }, 0);
    return Math.max(0, pay - promo);
  }
  function voucherDef(sv) {
    if (!sv) return null;
    if (sv.source === 'wallet') return { amount: sv.amount };
    return D.shopVouchers.find(function (v) { return v.id === sv.id; }) || { amount: sv.amount };
  }
  function settle(o, picks, opts) {
    opts = opts || {};
    var t = o.totals;
    var prior = returnsFor(o.id).filter(function (r) { return r.id !== opts.exceptId && RT_VOID.indexOf(r.status) === -1 && r.type === 'refund'; });
    var priorQty = function (idx) { return prior.reduce(function (s, r) { return s + r.items.filter(function (it) { return it.idx === idx; }).reduce(function (a, it) { return a + it.qty; }, 0); }, 0); };
    var pickQty = function (idx) { var p = picks.find(function (x) { return x.idx === idx; }); return p ? p.qty : 0; };
    var G0 = goodsValue(orderLineViews(o, function (idx, l) { return l.qty; }));
    var Gbefore = goodsValue(orderLineViews(o, function (idx, l) { return l.qty - priorQty(idx); }));
    var Gafter = goodsValue(orderLineViews(o, function (idx, l) { return Math.max(0, l.qty - priorQty(idx) - pickQty(idx)); }));
    var itemsValue = picks.reduce(function (s, p) { return s + o.lines[p.idx].unit * p.qty; }, 0);
    var goods = Math.max(0, Gbefore - Gafter);
    var promoLoss = Math.max(0, itemsValue - goods);
    var fullReturn = Gafter === 0;
    var reason = RT_REASONS.find(function (x) { return x.id === opts.reasonId; }) || {};
    var res = { itemsValue: itemsValue, promoLoss: promoLoss, goods: goods, voucherClaw: 0, voucherLost: false, voucherBack: null, pointVoucherShare: 0, pointVoucherBack: false, pointsUsedShare: 0, pointsUsedBack: 0, originalShip: 0, returnShipFee: 0, refund: 0, needsReview: false, pointsClaw: 0, fault: !!reason.fault, fullReturn: fullReturn };
    if (opts.type === 'exchange') return res;
    /* Voucher COSMO8 (theo rule của voucher). */
    var voucherGone = prior.some(function (r) { return r.settlement && r.settlement.voucherLost; });
    if (t.shopVoucher && !voucherGone) {
      var def = voucherDef(t.shopVoucher);
      if (!Gafter || (def.minSubtotal && Gafter < def.minSubtotal)) { res.voucherClaw = t.shopVoucher.amount; res.voucherLost = true; res.voucherBack = { title: t.shopVoucher.title || 'Voucher COSMO8', amount: t.shopVoucher.amount }; }
      else if (def.percent) { var keep = Math.floor(Gafter * def.percent / 100); if (def.maxDiscount) keep = Math.min(keep, def.maxDiscount); res.voucherClaw = Math.max(0, t.shopVoucher.amount - keep - prior.reduce(function (s, r) { return s + ((r.settlement && r.settlement.voucherClaw) || 0); }, 0)); }
    }
    /* Voucher đổi điểm & điểm đã dùng: phân bổ theo tỷ lệ tiền hàng hoàn. */
    var share = G0 ? goods / G0 : 0;
    if (t.pointVoucher) { res.pointVoucherShare = Math.round(t.pointVoucher.amount * share); res.pointVoucherBack = fullReturn; }
    if (t.pointsUsed) { res.pointsUsedShare = Math.round(t.pointsVnd * share); res.pointsUsedBack = Math.round(t.pointsUsed * share); }
    /* Phí giao ban đầu: hoàn khi lỗi từ COSMO8 và trả toàn bộ đơn. Phí ship hoàn: khách chịu khi đổi ý/khác + shipper lấy. */
    if (res.fault && fullReturn) res.originalShip = Math.max(0, (t.shippingFee || 0) - (t.shipVoucher ? t.shipVoucher.amount : 0));
    if (opts.method === 'courier' && !res.fault) res.returnShipFee = RT_POLICY.returnShipFee;
    var goodsRefund = goods - res.voucherClaw - res.pointVoucherShare - res.pointsUsedShare;
    var gross = goodsRefund + res.originalShip - res.returnShipFee;
    if (gross < 0 || goodsRefund < 0) { res.needsReview = true; res.refund = 0; }
    else res.refund = gross;
    /* Điểm: trừ theo tiền hàng thực hoàn, không tính phí ship, theo tỷ lệ tích của đơn gốc. */
    var earnBase = Math.max(0, (t.total || 0) - (t.shippingFee || 0));
    if (o.pointsCredited && t.pointsEarned && earnBase) res.pointsClaw = Math.floor(Math.max(0, goodsRefund) * t.pointsEarned / earnBase);
    return res;
  }
  /* Cách nhận tiền hoàn theo phương thức thanh toán gốc. */
  function refundOptions(o) {
    var out = [];
    if (o.payment && o.payment.online && REFUNDABLE_GATEWAYS.indexOf(o.payment.method) !== -1) out.push({ kind: 'original', label: o.payment.label + ' (phương thức đã thanh toán)', note: 'Thời gian dự kiến 1–3 ngày làm việc (ví điện tử) hoặc 5–7 ngày làm việc (thẻ).' });
    out.push({ kind: 'bank', label: 'Chuyển khoản ngân hàng', note: o.payment && o.payment.online ? 'Tài khoản phải đứng tên chủ đơn và được xác minh. Dự kiến 1–3 ngày làm việc.' : 'Đơn COD hoàn qua tài khoản đã xác minh. Dự kiến 1–3 ngày làm việc.' });
    out.push({ kind: 'credit', label: 'Ví COSMO8 (số dư mua hàng)', note: 'Tự nguyện. Có ngay sau khi hoàn, dùng cho đơn sau.' });
    return out;
  }
  /* v2.3.0: chính sách — COSMO8 gửi lệnh hoàn trong 3 ngày làm việc sau khi hoàn tất kiểm tra và chấp thuận; tiền về tuỳ đơn vị thanh toán. */
  function refundEta(kind) { return kind === 'credit' ? 'Ngay khi hoàn tất' : 'Lệnh hoàn trong ' + RT_POLICY.refundWorkDays + ' ngày làm việc sau khi duyệt; tiền về tuỳ ' + (kind === 'bank' ? 'ngân hàng' : 'đơn vị thanh toán'); }
  /* Chi nhánh đổi hàng: còn hàng của phân loại muốn đổi. */
  function exchangeStores(productId, variantId) {
    var p = product(productId); if (!p) return [];
    return stores().map(function (s) { return { store: s, ok: storeAvail(p, s.id, variantId) }; })
      .sort(function (a, b) { return (b.ok - a.ok) || (parseFloat(String(a.store.distance).replace(',', '.')) - parseFloat(String(b.store.distance).replace(',', '.'))); });
  }
  function visitDays() { var out = [], n = now(); for (var i = 0; i <= RT_POLICY.visitDays; i++) { var d = new Date(n); d.setDate(d.getDate() + i); out.push({ key: d.toISOString().slice(0, 10), label: (i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : WEEKDAY[d.getDay()]) + ' ' + dm(d) }); } return out; }
  function nextReturnId(o) {
    var base = 'RT-' + String(o.id).split('-')[0];
    var n = returnsAll().filter(function (r) { return r.id.indexOf(base + '-') === 0; }).length + 1;
    return base + '-' + String(n).padStart(4, '0');
  }

  Object.assign(service, {
    /* ── Nhận hàng ── */
    markReceived: function (id, by, atIso) {
      var o = getOrder(id); if (!o || o.status !== 'delivered') return o;
      var at = atIso || new Date().toISOString();
      if (o.deliveryIssue && !o.deliveryIssue.resolvedAt) { o.deliveryIssue.resolvedAt = at; o.deliveryIssue.outcome = by === 'verified' ? 'verified' : 'customer_found'; }
      o.status = 'done'; o.receivedAt = at; o.receivedBy = by || 'customer';
      o.history.push({ status: 'done', at: at, by: o.receivedBy });
      this.credit(o);
      return saveOrder(o);
    },
    reportNotReceived: function (id, note) {
      var o = getOrder(id); var rs = receiveState(o);
      if (!rs || !rs.pending) throw new Error('Chỉ báo "Chưa nhận được hàng" khi đơn đang ở trạng thái Đã giao.');
      if (Date.parse(rs.autoAt) <= Date.now()) throw new Error('Đơn đã quá mốc tự xác nhận. Vui lòng liên hệ CSKH.');
      var at = new Date().toISOString();
      o.deliveryIssue = { at: at, note: note || '', ticket: 'GH-' + String(o.id).split('-').pop() };
      o.history.push({ status: 'issue', at: at });
      saveOrder(o);
      if (window.COSMO8_NOTIFY) { try { window.COSMO8_NOTIFY.push({ id: 'issue-' + o.id + '-' + at, type: 'order', title: 'Đã ghi nhận "Chưa nhận được hàng"', text: 'Đơn #' + o.id + ': tạm dừng tự xác nhận, CSKH sẽ xác minh với đơn vị vận chuyển.', href: '../shop/shop-order.html?order=' + encodeURIComponent(o.id) }); } catch (e) {} }
      return clone(o);
    },
    /* Demo: CSKH xác minh đã giao thành công → đơn chuyển "Đã nhận hàng", mở đổi/trả. */
    verifyDelivered: function (id) { return this.markReceived(id, 'verified'); },
    /* Demo: tua nhanh thời gian của đơn (lùi các mốc giao/nhận) để thử mốc 72 giờ. */
    demoShift: function (id, hours) {
      var o = getOrder(id); if (!o) return o;
      var ms = hours * HOUR, back = function (iso) { return iso ? new Date(Date.parse(iso) - ms).toISOString() : iso; };
      o.history.forEach(function (h) { h.at = back(h.at); });
      o.createdAt = back(o.createdAt); o.deliveredAt = back(o.deliveredAt); o.receivedAt = back(o.receivedAt);
      if (o.deliveryIssue) o.deliveryIssue.at = back(o.deliveryIssue.at);
      var all = read(ORDERS_KEY, []); var i = all.findIndex(function (x) { return x.id === o.id; }); if (i !== -1) { all[i] = o; write(ORDERS_KEY, all); }
      return getOrder(id);
    },

    /* ── Hồ sơ đổi/trả: khách ── */
    createReturn: function (orderId, form) {
      var o = getOrder(orderId), cr = canReturn(o);
      if (!cr.ok) throw new Error(cr.reason);
      var avail = returnableLines(o);
      var picks = (form.items || []).filter(function (p) { return p.qty > 0; });
      if (!picks.length) throw new Error('Chọn ít nhất một sản phẩm.');
      picks.forEach(function (p) { var a = avail.find(function (x) { return x.idx === p.idx; }); if (!a || p.qty > a.max) throw new Error('Số lượng đổi/trả vượt quá số lượng còn lại.'); });
      if (form.type !== 'refund' && form.type !== 'exchange') throw new Error('Chọn Trả hàng / Hoàn tiền hoặc Đổi hàng.');
      var reason = RT_REASONS.find(function (x) { return x.id === form.reasonId; });
      if (!reason) throw new Error('Chọn lý do đổi/trả.');
      if (cr.qualityOnly && !reason.fault) throw new Error('Đã quá ' + RT_POLICY.windowDays + ' ngày kể từ khi nhận hàng: chỉ tiếp nhận khiếu nại sản phẩm lỗi, sai/thiếu, hết hạn hoặc kích ứng.');
      if (!form.evidence || !form.evidence.length) throw new Error('Cần ít nhất một ảnh hoặc video.');
      var evErr = evidenceErrors(form.evidence, reason.id); /* v2.0.3: phía xử lý kiểm tra lại, không tin dữ liệu app gửi */
      if (evErr.length) throw new Error(evErr[0]);
      if (reason.id === 'change_mind' && !form.conditionsAck) throw new Error('Xác nhận sản phẩm còn seal, chưa sử dụng và đủ hộp/phụ kiện/quà tặng.');
      var store = null;
      if (form.type === 'exchange' || form.method === 'store') { store = stores().find(function (s) { return s.id === form.storeId; }); if (!store) throw new Error('Chọn chi nhánh.'); }
      var r = {
        id: nextReturnId(o), orderId: o.id, createdAt: new Date().toISOString(), deadline: cr.deadline, qualityClaim: !!cr.qualityOnly,
        type: form.type, reasonId: reason.id, reasonLabel: reason.label, fault: reason.fault, note: String(form.note || '').slice(0, 300), conditionsAck: !!form.conditionsAck,
        items: picks.map(function (p) { var l = o.lines[p.idx]; return { idx: p.idx, productId: l.productId, variantId: l.variantId, variantName: l.variantName, name: l.name, brand: l.brand, tint: l.tint, qty: p.qty, unit: l.unit }; }),
        evidence: form.evidence.map(function (f) { return { name: f.name, type: f.type, kind: evKind(f), size: f.size, originalSize: f.originalSize || f.size, duration: f.duration || null, thumb: f.thumb || null, uploadedAt: f.uploadedAt || new Date().toISOString() }; }),
        method: form.type === 'exchange' ? 'store' : form.method,
        pickup: form.type === 'refund' && form.method === 'courier' ? { address: o.address, date: form.pickupDate, slot: form.pickupSlot } : null,
        store: store ? { id: store.id, name: store.name, address: store.address, hours: store.hours, phone: store.phone } : null,
        visit: form.type === 'exchange' ? { date: form.visitDate, slot: form.visitSlot } : null,
        exchange: null, refundTo: null, history: [], status: 'submitted'
      };
      if (form.type === 'refund') {
        if (form.method !== 'courier' && form.method !== 'store') throw new Error('Chọn cách gửi hàng hoàn.');
        if (form.method === 'courier' && (!form.pickupDate || !form.pickupSlot)) throw new Error('Chọn ngày và khung giờ shipper tới lấy.');
        var opt = refundOptions(o).find(function (x) { return x.kind === form.refundKind; });
        if (!opt) throw new Error('Chọn cách nhận tiền hoàn.');
        r.refundTo = { kind: opt.kind, label: opt.label, eta: refundEta(opt.kind) };
        if (opt.kind === 'bank') {
          var b = form.bank || {};
          if (!b.bankName || !/^\d{6,19}$/.test(String(b.account || '').replace(/\s/g, '')) || !b.holder) throw new Error('Nhập đủ ngân hàng, số tài khoản (6–19 số) và tên chủ tài khoản.');
          r.refundTo.bank = { bankName: b.bankName, account: String(b.account).replace(/\s/g, ''), holder: String(b.holder).toUpperCase(), verified: true, verifiedAt: new Date().toISOString() };
          r.refundTo.label = 'Chuyển khoản ' + b.bankName + ' ••' + r.refundTo.bank.account.slice(-4);
        }
        r.settlement = settle(o, picks, { type: 'refund', reasonId: reason.id, method: form.method });
      } else {
        if (picks.length !== 1) throw new Error('Mỗi hồ sơ đổi hàng chọn một sản phẩm.');
        var line = o.lines[picks[0].idx], p = product(line.productId);
        var vId = form.exchangeVariantId != null ? form.exchangeVariantId : line.variantId;
        var v = p ? variantOf(p, vId) : null;
        var newUnit = p ? salePrice(p, vId).sale : line.unit;
        var ex = exchangeStores(line.productId, vId).find(function (x) { return x.store.id === form.storeId; });
        if (!ex || !ex.ok) throw new Error('Chi nhánh đã chọn hết phân loại muốn đổi. Chọn chi nhánh khác hoặc chuyển sang trả hàng.');
        if (!form.visitDate || !form.visitSlot) throw new Error('Chọn ngày và khung giờ tới cửa hàng.');
        var diff = (newUnit - line.unit) * picks[0].qty;
        r.exchange = { productId: line.productId, variantId: vId, variantName: v ? v.name : line.variantName, name: line.name, unit: newUnit, diff: diff, reservedAt: null, readyAt: null };
        if (diff < 0) {
          var opt2 = refundOptions(o).find(function (x) { return x.kind === form.refundKind; }) || refundOptions(o)[0];
          r.refundTo = { kind: opt2.kind, label: opt2.label, eta: refundEta(opt2.kind) };
        }
        r.settlement = settle(o, picks, { type: 'exchange' });
      }
      pushRt(r, 'submitted');
      pushRt(r, 'reviewing');
      return saveReturn(r);
    },
    /* v2.0.4 — Khách huỷ được khi hàng CHƯA vào quy trình tiếp nhận về cửa hàng: chưa giao cho shipper (gửi hoàn qua shipper),
       chưa mang tới / cửa hàng chưa nhận (gửi tại cửa hàng), chưa bắt đầu đổi tại quầy (đổi hàng). Huỷ thì: trả lại hàng đang giữ để đổi,
       huỷ lịch shipper lấy hàng, ghi thời điểm + người huỷ. */
    cancelReturn: function (rid) {
      var r = getReturn(rid), cc = canCancelReturn(r);
      if (!cc.ok) throw new Error(cc.reason);
      var now = new Date().toISOString();
      if (r.exchange && r.exchange.reservedAt && !r.exchange.releasedAt) r.exchange.releasedAt = now;
      if (r.pickup && !r.pickedUpAt) r.pickup.cancelledAt = now;
      r.cancelledAt = now; r.cancelledBy = 'customer';
      pushRt(r, 'cancelled', 'Khách huỷ yêu cầu' + (r.exchange && r.exchange.releasedAt ? ' · đã trả lại hàng giữ để đổi' : '') + (r.pickup && r.pickup.cancelledAt ? ' · đã huỷ lịch shipper' : ''));
      return saveReturn(r);
    },
    /* Sau khi kiểm tra không đạt: khách chọn nhận lại hàng hoặc khiếu nại. */
    returnFailChoice: function (rid, choice) {
      var r = getReturn(rid); if (!r || r.status !== 'rejected' || r.rejectStage !== 'inspection') throw new Error('Không có lựa chọn cho hồ sơ này.');
      r.failChoice = { choice: choice, at: new Date().toISOString() };
      r.history.push({ status: 'note', at: r.failChoice.at, note: choice === 'take_back' ? 'Khách chọn nhận lại hàng' : 'Khách gửi khiếu nại tới CSKH' });
      return saveReturn(r, { silent: true });
    },

    /* ── Hồ sơ đổi/trả: phía cửa hàng / kho / vận chuyển (mô phỏng) ── */
    storeApprove: function (rid) {
      var r = getReturn(rid); needStatus(r, ['reviewing']);
      if (r.type === 'exchange') { r.exchange.reservedAt = new Date().toISOString(); pushRt(r, 'approved_visit', 'Đã giữ hàng đổi tại ' + r.store.name); }
      else pushRt(r, 'approved_ship', r.method === 'courier' ? 'Đã đặt shipper lấy hàng' : 'Chờ khách mang hàng tới ' + r.store.name);
      return saveReturn(r);
    },
    storeReject: function (rid, reason) {
      var r = getReturn(rid); needStatus(r, ['reviewing']);
      if (!reason) throw new Error('Từ chối phải có lý do cụ thể.');
      r.rejectReason = reason; r.rejectStage = 'review';
      pushRt(r, 'rejected', reason);
      return saveReturn(r);
    },
    courierPickedUp: function (rid) {
      var r = getReturn(rid); needStatus(r, ['approved_ship']);
      if (r.method !== 'courier') throw new Error('Hồ sơ trả tại cửa hàng.');
      r.tracking = 'GHN-RT' + Date.now().toString().slice(-8); r.pickedUpAt = new Date().toISOString();
      pushRt(r, 'in_transit', 'Mã vận đơn hoàn ' + r.tracking);
      return saveReturn(r);
    },
    storeReceived: function (rid) {
      var r = getReturn(rid); needStatus(r, ['approved_ship', 'in_transit']);
      if (r.method === 'courier' && r.status !== 'in_transit') throw new Error('Shipper chưa lấy hàng.');
      pushRt(r, 'received', r.method === 'store' ? 'Nhân viên ' + r.store.name + ' đã quét mã hồ sơ' : 'Kho đã nhận kiện hoàn');
      return saveReturn(r);
    },
    exchangeReady: function (rid) {
      var r = getReturn(rid); needStatus(r, ['approved_visit']);
      r.exchange.readyAt = new Date().toISOString();
      r.history.push({ status: 'note', at: r.exchange.readyAt, note: 'Hàng đổi đã sẵn sàng tại quầy' });
      saveReturn(r, { silent: true });
      notifyReturn(r, 'ready', ['Hàng đổi đã sẵn sàng', 'Mời bạn tới ' + r.store.name + ' ' + r.visit.date + ' · ' + r.visit.slot + ', đưa mã ' + r.id + '.']);
      return clone(r);
    },
    customerArrived: function (rid) {
      var r = getReturn(rid); needStatus(r, ['approved_visit']);
      pushRt(r, 'inspecting', 'Khách đã tới quầy, nhân viên kiểm tra sản phẩm');
      return saveReturn(r);
    },
    startInspection: function (rid) {
      var r = getReturn(rid); needStatus(r, ['received']);
      pushRt(r, 'inspecting');
      return saveReturn(r);
    },
    inspect: function (rid, pass, detail) {
      var r = getReturn(rid); needStatus(r, ['received', 'inspecting']);
      if (r.status === 'received') pushRt(r, 'inspecting');
      r.inspection = Object.assign({ ok: !!pass, at: new Date().toISOString() }, detail || {});
      if (!pass) {
        if (!detail || !detail.reason) throw new Error('Kết luận không đạt phải có lý do.');
        r.rejectReason = detail.reason; r.rejectStage = 'inspection';
        pushRt(r, 'rejected', detail.reason);
      } else if (r.type === 'exchange') pushRt(r, 'exchanging', 'Kiểm tra đạt, đang đổi hàng tại quầy');
      else {
        r.history.push({ status: 'note', at: r.inspection.at, note: 'Kiểm tra đạt: ' + (detail && detail.summary || 'đúng mô tả') });
        r.status = 'inspecting';
      }
      var saved = saveReturn(r, { silent: pass && r.type === 'refund' });
      if (pass && r.type === 'refund') notifyReturn(r, 'inspect_ok', ['Kết quả kiểm tra: đạt', 'Hồ sơ ' + r.id + ' đạt kiểm tra, COSMO8 đang chuẩn bị hoàn ' + fmt(r.settlement.refund) + '.']);
      return saved;
    },
    /* Chỉ chuyển "Đang hoàn tiền" khi đã gửi lệnh cho cổng/ngân hàng. */
    refundSent: function (rid) {
      var r = getReturn(rid); needStatus(r, ['inspecting', 'refund_failed']);
      if (r.type !== 'refund') throw new Error('Không phải hồ sơ hoàn tiền.');
      if (!r.inspection || !r.inspection.ok) throw new Error('Cần kết luận kiểm tra đạt trước khi hoàn tiền.');
      if (r.settlement.needsReview) throw new Error('Khoản trừ voucher lớn hơn tiền hoàn — cần CSKH kiểm tra thủ công.');
      r.refundRef = 'RF' + Date.now().toString().slice(-9);
      pushRt(r, 'refunding', 'Đã gửi lệnh hoàn ' + fmt(r.settlement.refund) + ' · mã giao dịch ' + r.refundRef);
      return saveReturn(r);
    },
    /* Chỉ chuyển "Đã hoàn tiền" khi cổng báo thành công; lúc này mới trừ điểm, trả voucher, hoàn điểm đã dùng. */
    refundSucceeded: function (rid) {
      var r = getReturn(rid); needStatus(r, ['refunding']);
      var s = r.settlement, L = window.COSMO8_LOYALTY, o = getOrder(r.orderId);
      if (s.voucherBack && o && o.totals.shopVoucher) { if (o.totals.shopVoucher.source === 'wallet' && L && L.restoreVoucher) L.restoreVoucher(o.totals.shopVoucher.walletId); else setUsed(o.totals.shopVoucher.id, false); }
      if (s.pointVoucherBack && o && o.totals.pointVoucher && L && L.restoreVoucher) L.restoreVoucher(o.totals.pointVoucher.walletId);
      if (s.pointsUsedBack && L) L.earn(s.pointsUsedBack, r.id + ':refund-points', { title: 'Hoàn điểm đã dùng · ' + r.id, channel: 'retail' });
      if (s.pointsClaw && L && L.adjust) { var adj = L.adjust(s.pointsClaw, r.id + ':claw', { title: 'Trừ điểm do hoàn tiền · ' + r.id, channel: 'retail', where: 'Đơn ' + r.orderId }); s.pointsOwed = adj.owed; }
      r.refundedAt = new Date().toISOString();
      pushRt(r, 'refunded', 'Cổng thanh toán xác nhận thành công');
      return saveReturn(r);
    },
    refundFailed: function (rid) {
      var r = getReturn(rid); needStatus(r, ['refunding']);
      pushRt(r, 'refund_failed', 'Cổng/ngân hàng báo lỗi, chuyển CSKH');
      return saveReturn(r);
    },
    exchangeDone: function (rid) {
      var r = getReturn(rid); needStatus(r, ['exchanging']);
      pushRt(r, 'exchanged', r.exchange.diff > 0 ? 'Khách trả chênh lệch ' + fmt(r.exchange.diff) + ' tại quầy' : r.exchange.diff < 0 ? 'Hoàn chênh lệch ' + fmt(-r.exchange.diff) + ' về ' + r.refundTo.label : 'Đổi ngang giá');
      return saveReturn(r);
    }
  });

  window.shopState = {
    fmt: fmt, salePrice: salePrice, priceHtml: priceHtml, checkoutLines: checkoutLines, freeShipThreshold: FREE_SHIP, product: product, variants: variants, variantOf: variantOf, priceOf: priceOf, basePrice: basePrice,
    onlineAvail: onlineAvail, storeAvail: storeAvail, coverage: coverage, stores: stores,
    cart: cart, saveCart: saveCart, addToCart: addToCart, lineView: lineView, selectedLines: selectedLines, cartCount: cartCount, lineKey: lineKey,
    totals: totals, autoPromotions: autoPromotions, shopVoucherList: shopVoucherList, shipVoucherList: shipVoucherList, pointVoucherList: walletVouchers, voucherDiscount: voucherDiscount, shipVoucherDiscount: shipVoucherDiscount,
    carriers: function () { return D.carriers; }, carrierById: carrierById, carrierStatus: carrierStatus, eta: eta, pickupEta: pickupEta, pickupStores: pickupStores, codEligibility: codEligibility, needsTransfer: needsTransfer,
    orders: orders, getOrder: getOrder, saveOrder: saveOrder, FLOW: FLOW, LABEL: LABEL,
    readCheckout: function () { return read(CHECKOUT_KEY, {}); }, writeCheckout: function (c) { return write(CHECKOUT_KEY, c); },
    defaultAddress: function () { return clone(D.defaultAddress); },
    /* v1.6 — nhận hàng & đổi/trả */
    receiveState: receiveState, returnDeadline: returnDeadline, vnTime: vnTime, RT_POLICY: RT_POLICY, RT_REASONS: RT_REASONS, RT_EVIDENCE: RT_EVIDENCE, evidenceErrors: evidenceErrors, evKind: evKind, rtLabel: rtLabel, RT_FINAL: RT_FINAL,
    returnsFor: returnsFor, getReturn: getReturn, canCancelReturn: canCancelReturn, returnableLines: returnableLines, canReturn: canReturn, returnBadge: returnBadge, settle: settle,
    refundOptions: refundOptions, refundEta: refundEta, exchangeStores: exchangeStores, visitDays: visitDays, VISIT_SLOTS: VISIT_SLOTS, PICKUP_SLOTS: PICKUP_SLOTS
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
