/* Giỏ hàng mỹ phẩm: chọn từng món / chọn tất cả, đổi số lượng (giảm về 0 → hỏi xóa), xóa, khuyến mãi tự động, mua hàng. */
(function () {
  var S = window.shopState, ui = window.cafeUi, esc = ui.escapeHtml, fmt = S.fmt;
  var list = document.getElementById('cartList');
  var ICON_MINUS = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  var editing = false;
  /* v1.4: vào giỏ hàng là thoát chế độ "Mua ngay". */
  (function () { var co = S.readCheckout(); if (co.buyNow) { co.buyNow = null; S.writeCheckout(co); } })();

  /* v2.4.0 — Figma Giỏ hàng: hàng "Sản phẩm (n)" + link SỬA nằm trên danh sách (không còn ở thanh tiêu đề) */
  document.getElementById('headerRight').innerHTML = '';
  list.insertAdjacentHTML('beforebegin', '<div class="c8-cart-head"><strong>Sản phẩm <span id="cartHeadCount"></span></strong><button class="co-link" type="button" id="cartEdit">Sửa</button></div>');
  document.getElementById('cartEdit').addEventListener('click', function () { editing = !editing; this.textContent = editing ? 'Xong' : 'Sửa'; render(); });

  function thumb(p) { return (p.image ? '<span class="shop-thumb has-img" aria-hidden="true"><img src="' + esc(p.image) + '" alt="" loading="lazy"></span>' : '<span class="shop-thumb tint-' + esc(p.tint || 'rose') + '" aria-hidden="true"><span class="shop-thumb-shape is-' + esc(p.shape || 'bottle') + '"></span></span>'); }
  function lineMarkup(l) {
    var cov = S.coverage(l.product, l.variantId);
    return '<article class="shop-line' + (l.available ? '' : ' is-out') + '" data-key="' + esc(l.key) + '">' +
      '<label class="shop-check"><input type="checkbox" data-select' + (l.selected && l.available ? ' checked' : '') + (l.available ? '' : ' disabled') + ' aria-label="Chọn ' + esc(l.product.name) + '"><span></span></label>' +
      '<a class="shop-line-thumb" href="../products/product-detail.html?product=' + encodeURIComponent(l.productId) + '">' + thumb(l.product) + '</a>' +
      '<div class="shop-line-main"><span class="shop-line-brand">' + esc(l.product.brand) + '</span><strong class="shop-line-name">' + esc(l.variantName ? String(l.product.name).replace(/\s+\d+(?:[.,]\d+)?\s?(ml|g)$/i, '') : l.product.name) + '</strong>' +
        (l.variantName ? '<button class="shop-variant-chip" type="button" data-variant>Phân loại: ' + esc(l.variantName) + '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>' : '') +
        (l.available ? '' : '<span class="shop-line-stock">Hết hàng — không thể đặt</span>') +
        '<div class="shop-line-foot"><span class="shop-price-wrap"><strong class="shop-price">' + fmt(l.unit) + '</strong>' + (l.salePercent ? ' <s class="px-list">' + fmt(l.listUnit) + '</s> <em class="px-off">−' + l.salePercent + '%</em>' : '') + '</span>' +
        (editing ? '<button class="btn btn-sm btn-danger-soft" type="button" data-remove>Xóa</button>' :
          '<div class="cafe-stepper shop-stepper"><button type="button" data-dec aria-label="Giảm">' + ICON_MINUS + '</button><output>' + l.qty + '</output><button type="button" data-inc aria-label="Tăng"' + (l.available ? '' : ' disabled') + '>' + ICON_PLUS + '</button></div>') +
        '</div></div></article>';
  }
  function render() {
    var lines = S.cart().map(S.lineView).filter(Boolean);
    document.getElementById('cartEmpty').hidden = !!lines.length;
    /* v2.1.0 — Figma "Giỏ hàng trống": gợi ý "Có thể bạn thích" (2 sản phẩm), ẩn nút Sửa. */
    var ym = document.getElementById('cartYmal');
    if (ym && !lines.length && !ym.innerHTML) {
      var CAT = { toner: 'Toner', sunscreen: 'Chống nắng', serum: 'Serum', cleanser: 'Sữa rửa mặt', moisturizer: 'Kem dưỡng' };
      var picks = ['anua-heartleaf-77-soothing-toner', 'round-lab-birch-juice-sunscreen-spf50'].map(function (id) { return S.product(id); }).filter(Boolean);
      ym.innerHTML = picks.length ? '<h2 class="c8-ymal-title">Có thể bạn thích</h2><div class="c8-ymal-grid">' + picks.map(function (p) {
        return '<a class="c8-ymal-card" href="../products/product-detail.html?product=' + encodeURIComponent(p.id) + '"><span class="c8-ymal-img">' + (p.image ? '<img src="' + p.image + '" alt="">' : '') + '<span class="c8-ymal-cat">' + (CAT[p.category] || p.category || '') + '</span><span class="c8-ymal-plus">+</span></span><span class="c8-ymal-brand">' + (p.brand || '') + '</span><span class="c8-ymal-name">' + (p.name || '') + '</span><strong>' + S.fmt(S.salePrice(p).sale) + '</strong></a>';
      }).join('') + '</div>' : '';
    }
    var edit = document.querySelector('.shop-edit-btn, #cartEdit'); if (edit) edit.hidden = !lines.length;
    var hd = document.querySelector('.c8-cart-head'); if (hd) hd.hidden = !lines.length;
    var hc = document.getElementById('cartHeadCount'); if (hc) hc.textContent = '(' + lines.length + ')';
    /* v2.4.0 — Figma: rail "Gợi ý cho bạn" (thẻ nhỏ 112) dưới khuyến mãi */
    var sg = document.getElementById('c8CartSuggest');
    if (!sg) { sg = document.createElement('section'); sg.id = 'c8CartSuggest'; sg.className = 'pd-also c8-cart-suggest'; var pb = document.getElementById('cartPromoBox'); if (pb) pb.insertAdjacentElement('afterend', sg); }
    sg.hidden = !lines.length;
    if (lines.length && !sg.innerHTML) {
      var inCart = lines.map(function (l) { return l.productId; });
      var picks = (window.COSMO8_PRODUCTS.all ? window.COSMO8_PRODUCTS.all() : []).filter(function (p) { return p.image && p.inStock !== false && inCart.indexOf(p.id) === -1; }).slice(0, 6);
      sg.innerHTML = '<div class="pd-also-head"><h2>Gợi ý cho bạn</h2></div><div class="pd-related">' + picks.map(function (p) {
        return '<a class="pd-related-card" href="../products/product-detail.html?product=' + encodeURIComponent(p.id) + '"><span class="pd-related-visual"><img src="' + esc(p.image) + '" alt=""><button type="button" class="pd-related-add" data-quick="' + esc(p.id) + '" aria-label="Thêm vào giỏ">' + ICON_PLUS + '</button></span><span class="pd-related-brand">' + esc(p.brand) + '</span><span class="pd-related-name">' + esc(p.name) + '</span><span class="pd-related-price">' + fmt(S.salePrice(p, '').sale) + '</span></a>';
      }).join('') + '</div>';
      sg.addEventListener('click', function (e) { var b = e.target.closest('[data-quick]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (window.c8QuickAdd) window.c8QuickAdd(b.getAttribute('data-quick')); });
    }
    document.getElementById('cartBar').hidden = !lines.length;
    document.getElementById('cartPromoBox').hidden = !lines.length;
    list.innerHTML = lines.map(lineMarkup).join('');
    var sel = S.selectedLines();
    var t = S.totals(sel, { shipping: { mode: 'pickup' } });
    var avail = lines.filter(function (l) { return l.available; });
    document.getElementById('cartAll').checked = avail.length > 0 && avail.every(function (l) { return l.selected; });
    document.getElementById('cartTotal').textContent = fmt(t.subtotal - t.promoTotal);
    document.getElementById('cartSaved').textContent = t.promoTotal ? 'Tiết kiệm ' + fmt(t.promoTotal) : '';
    var buy = document.getElementById('cartBuy');
    buy.textContent = 'Mua hàng (' + t.itemCount + ')';
    buy.disabled = !sel.length;
    var promo = t.promos.map(function (p) { return '<div class="shop-promo-row is-on"><span class="promo-auto-badge">Tự động</span><span>' + esc(p.title) + '</span><strong>−' + fmt(p.amount) + '</strong></div>'; }).join('');
    promo += t.hints.map(function (h) { return '<div class="shop-promo-row"><span class="promo-auto-badge is-hint">Gợi ý</span><span>' + esc(h) + '</span></div>'; }).join('');
    document.getElementById('cartPromo').innerHTML = promo || '<div class="shop-promo-row"><span>Chọn sản phẩm để xem khuyến mãi áp dụng.</span></div>';
    var badge = document.getElementById('cartCountTitle'); if (badge) badge.textContent = S.cartCount() ? ' (' + S.cartCount() + ')' : '';
  }
  function update(key, fn) { var c = S.cart(); var l = c.find(function (x) { return x.key === key; }); if (!l) return; fn(l, c); S.saveCart(c); render(); }
  function askRemove(key) {
    var l = S.lineView(S.cart().find(function (x) { return x.key === key; }));
    ui.confirm({ title: 'Xóa sản phẩm khỏi giỏ?', text: 'Bạn có chắc muốn xóa "' + l.product.name + (l.variantName ? ' (' + l.variantName + ')' : '') + '" khỏi giỏ hàng?', confirmLabel: 'Xóa', cancelLabel: 'Giữ lại' })
      .then(function (yes) { if (yes) { S.saveCart(S.cart().filter(function (x) { return x.key !== key; })); if (window.appToast) window.appToast.info('Đã xóa khỏi giỏ hàng'); render(); } });
  }
  list.addEventListener('click', function (e) {
    var row = e.target.closest('[data-key]'); if (!row) return;
    var key = row.getAttribute('data-key');
    if (e.target.closest('[data-inc]')) update(key, function (l) { l.qty = Math.min(99, l.qty + 1); });
    else if (e.target.closest('[data-dec]')) { var cur = S.cart().find(function (x) { return x.key === key; }); if (cur.qty <= 1) askRemove(key); else update(key, function (l) { l.qty -= 1; }); }
    else if (e.target.closest('[data-remove]')) askRemove(key);
    else if (e.target.closest('[data-variant]')) openVariant(key);
  });
  list.addEventListener('change', function (e) {
    if (!e.target.matches('[data-select]')) return;
    var key = e.target.closest('[data-key]').getAttribute('data-key');
    update(key, function (l) { l.selected = e.target.checked; });
  });
  document.getElementById('cartAll').addEventListener('change', function (e) {
    var on = e.target.checked; var c = S.cart();
    c.forEach(function (l) { var v = S.lineView(l); l.selected = on && v && v.available; });
    S.saveCart(c); render();
  });
  document.getElementById('cartBuy').addEventListener('click', function () { var co = S.readCheckout(); if (co.buyNow) { co.buyNow = null; S.writeCheckout(co); } window.location.href = './shop-checkout.html'; });

  /* Đổi phân loại ngay trong giỏ (như Shopee). */
  var vSheet = document.getElementById('variantSheet'); var vKey = null;
  function openVariant(key) {
    vKey = key; var l = S.lineView(S.cart().find(function (x) { return x.key === key; }));
    document.getElementById('variantOptions').innerHTML = (l.product.variants || []).map(function (v) {
      var ok = S.onlineAvail(l.product, v.id);
      return '<button type="button" class="chip' + (v.id === l.variantId ? ' active' : '') + '" data-v="' + esc(v.id) + '"' + (ok ? '' : ' disabled') + '>' + esc(v.name) + ' · ' + fmt(S.priceOf(l.product, v.id)) + (ok ? '' : ' (hết)') + '</button>';
    }).join('');
    ui.openSheet(vSheet);
  }
  document.getElementById('variantOptions').addEventListener('click', function (e) {
    var b = e.target.closest('[data-v]'); if (!b || b.disabled) return;
    var c = S.cart(); var l = c.find(function (x) { return x.key === vKey; }); var nv = b.getAttribute('data-v');
    var nk = S.lineKey(l.productId, nv); var ex = c.find(function (x) { return x.key === nk; });
    if (ex && ex !== l) { ex.qty += l.qty; c = c.filter(function (x) { return x !== l; }); } else { l.variantId = nv; l.key = nk; }
    S.saveCart(c); ui.closeSheet(vSheet); render();
  });
  document.getElementById('variantClose').addEventListener('click', function () { ui.closeSheet(vSheet); });
  render();
  /* v2.4.3 — thêm sản phẩm từ "Gợi ý cho bạn" (sheet Thêm nhanh) → vẽ lại giỏ ngay */
  document.addEventListener('c8:cart-changed', function () { render(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) render(); });
})();
