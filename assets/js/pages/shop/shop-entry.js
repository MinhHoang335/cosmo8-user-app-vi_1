/* Lối vào mua hàng trên trang Sản phẩm & Chi tiết sản phẩm:
   - Icon giỏ hàng (có số lượng) + Đơn mua ở đầu trang.
   - Chi tiết sản phẩm: thanh "Thêm vào giỏ / Mua ngay" + sheet chọn phân loại, số lượng, xem tồn kho theo chi nhánh. */
(function () {
  var S = window.shopState; if (!S) return;
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = S.fmt;
  var inDetail = !!document.querySelector('.product-detail-screen');
  var base = '../shop/';
  var CART = '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.2 10.6a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2L21 8H6.2"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>';
  var BOX = '<svg viewBox="0 0 24 24"><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></svg>';
  var GIFT = '<svg viewBox="0 0 24 24"><rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M12 9v11M3.5 13h17M12 9C10.5 5.5 7 5 7 7.2 7 8.6 9.5 9 12 9zM12 9c1.5-3.5 5-4 5-1.8 0 1.4-2.5 1.8-5 1.8z"/></svg>';

  function cartBtn() {
    var a = document.createElement('a');
    a.className = 'icon-btn shop-cart-btn'; a.href = base + 'shop-cart.html'; a.setAttribute('aria-label', 'Giỏ hàng');
    a.innerHTML = CART + '<span class="shop-cart-badge" id="shopCartBadge" hidden>0</span>';
    return a;
  }
  window.c8RefreshCartBadge = function () { refreshBadge(); };
  function refreshBadge() {
    var b = document.getElementById('shopCartBadge'); if (!b) return;
    var n = S.cartCount(); b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
    if (window.appFx) window.appFx.bump(b);
  }
  if (inDetail) {
    var actions = document.querySelector('.pd-top-actions');
    if (actions) actions.insertBefore(cartBtn(), actions.firstChild);
  } else {
    var title = document.querySelector('.screen-title');
    if (title) {
      var row = document.createElement('div'); row.className = 'shop-title-row';
      title.parentNode.insertBefore(row, title); row.appendChild(title);
      var box = document.createElement('div'); box.className = 'shop-head-actions';
      var orders = document.createElement('a'); orders.className = 'icon-btn'; orders.href = base + 'shop-orders.html'; orders.setAttribute('aria-label', 'Đơn mua'); orders.innerHTML = BOX;
      box.appendChild(orders); box.appendChild(cartBtn()); row.appendChild(box);
    }
  }
  refreshBadge();

  var device = document.querySelector('.device');
  var product = null, variants = [], vid = '', qty = 1, mode = 'cart';
  function firstVariant(p) { var vs = p.variants || []; return (vs.find(function (v) { return S.onlineAvail(p, v.id); }) || vs[0] || { id: '' }).id; }

  /* Sheet chọn phân loại (dùng chung cho danh sách và chi tiết) */
  var sheet = document.createElement('section');
  sheet.className = 'sheet co-sheet shop-buy-sheet'; sheet.id = 'shopBuySheet'; sheet.setAttribute('data-cafe-sheet', ''); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-hidden', 'true'); sheet.setAttribute('inert', '');
  device.appendChild(sheet);
  function openBuy(p, m) {
    product = p; variants = p.variants || []; vid = firstVariant(p); qty = 1; mode = m || 'cart';
    renderSheet(); window.cafeUi.openSheet(sheet);
  }
  function quickAdd(p, btn) {
    if ((p.variants || []).length > 1) { openBuy(p, 'cart'); return; }
    var v = firstVariant(p);
    if (!S.onlineAvail(p, v)) { if (window.appToast) window.appToast.error('Sản phẩm tạm hết hàng'); return; }
    S.addToCart(p.id, v, 1); refreshBadge(); if (window.c8SyncCardQty) window.c8SyncCardQty();
    if (btn && window.appFx) window.appFx.bump(btn);
    if (window.appToast) window.appToast.success('Đã thêm vào giỏ hàng');
  }

  /* Nút "+ giỏ" trên từng thẻ ở danh sách sản phẩm */
  if (!inDetail) {
    Array.prototype.slice.call(document.querySelectorAll('[data-product-card]')).forEach(function (card) {
      var brand = (card.querySelector('.catalog-product-brand') || {}).textContent || '';
      var name = (card.querySelector('.catalog-product-name') || {}).textContent || '';
      var p = window.COSMO8_PRODUCTS.find(brand.trim() + ' ' + name.trim());
      if (!p) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'catalog-add'; b.setAttribute('aria-label', 'Thêm ' + p.name + ' vào giỏ');
      b.dataset.pid = p.id; b.dataset.vid = firstVariant(p) || '';
      b.innerHTML = CART + '<span>+</span>';
      if (!S.onlineAvail(p, firstVariant(p))) { b.disabled = true; b.title = 'Tạm hết hàng'; }
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); if (window.c8QuickAdd) window.c8QuickAdd(p.id, b.dataset.vid); else quickAdd(p, b); }, true);   /* v2.4.0 — mở sheet Thêm vào giỏ nhanh */
      ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(function (t) { b.addEventListener(t, function (ev) { ev.stopPropagation(); }); });
      var price = card.querySelector('.catalog-product-price');
      if (price) {
        var multi = (p.variants || []).length > 1;
        var lowV = multi ? p.variants.slice().sort(function (a, b2) { return S.priceOf(p, a.id) - S.priceOf(p, b2.id); })[0].id : firstVariant(p);
        price.innerHTML = S.priceHtml(p, lowV, { from: multi });
        price.classList.add('has-sale-price');
      }
      (card.querySelector('.catalog-product-body') || card).appendChild(b);
    });
  }

  if (inDetail) {
    product = window.COSMO8_CURRENT_PRODUCT; if (!product) return;
    variants = product.variants || []; vid = firstVariant(product);
  /* Thanh mua hàng cố định */
  var bar = document.createElement('div');
  bar.className = 'shop-buybar';
  bar.innerHTML = '<a class="shop-buybar-chat" href="./store-availability.html?product=' + encodeURIComponent(product.id) + '" aria-label="Tồn kho chi nhánh"><svg viewBox="0 0 24 24"><path d="M3 9l1.5-5h15L21 9M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M3 9h18M9 20v-5h6v5"/></svg><span>Chi nhánh</span></a>' +
    '<button class="shop-buybar-cart" type="button" data-mode="cart">' + CART + '<span>Thêm vào giỏ</span></button>' +
    '<button class="shop-buybar-buy" type="button" data-mode="buy"><span>Mua ngay</span><small id="buyPrice"></small></button>';
  device.appendChild(bar);
  var content = document.querySelector('.pd-content'); if (content) content.classList.add('has-buybar');

  /* v1.4: giá chi tiết = giá phân loại đang chọn, có giá gốc gạch ngang nếu đang giảm — khớp danh sách, giỏ hàng, thanh toán. */
  function paintDetailPrice() {
    var priceEl = document.querySelector('.pd-price'); if (priceEl) { priceEl.innerHTML = S.priceHtml(product, vid); priceEl.classList.add('has-sale-price'); }
    var bp = document.getElementById('buyPrice'); if (bp) bp.textContent = fmt(S.salePrice(product, vid).sale);
  }
    paintDetailPrice();

    /* v1.4.1 — Ưu đãi liên quan hiển thị ngay dưới giá: giảm theo danh mục / mua 2 tặng 1 của sản phẩm này, rồi ưu đãi toàn đơn và miễn phí giao hàng. */
    (function () {
      var D = window.COSMO8_SHOP_DATA || {}, price = document.querySelector('.pd-price'); if (!price) return;
      var IC = {
        pct: '<svg viewBox="0 0 24 24"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m15 9-6 6M9 9h.01M15 15h.01"/></svg>',
        gift: GIFT,
        ship: '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>'
      };
      var own = [], general = [];
      (D.autoPromotions || []).forEach(function (pr) {
        if (pr.category) { if (pr.category === product.category) own.push({ k: pr.bundle ? 'gift' : 'pct', t: pr.title, d: pr.desc }); }
        else general.push({ k: 'pct', t: pr.title, d: pr.desc });
      });
      var rows = own.concat(general).concat([{ k: 'ship', t: 'Miễn phí giao hàng', d: 'Đơn từ ' + fmt(S.freeShipThreshold) + ' · Tiêu chuẩn, Tiết kiệm, Nhanh' }]);
      price.insertAdjacentHTML('afterend', '<div class="pd-promos" aria-label="Ưu đãi">' + rows.map(function (r) {
        return '<div class="pd-promo is-' + r.k + '"><span class="pd-promo-ic">' + IC[r.k] + '</span><span class="pd-promo-copy"><strong>' + esc(r.t) + '</strong><small>' + esc(r.d) + '</small></span></div>';
      }).join('') + '</div>');
    })();

    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]'); if (!b) return;
      openBuy(product, b.getAttribute('data-mode'));
    });

    /* v2.4.0 — Figma PDP: chọn PHÂN LOẠI (chip 32) và MÀU SẮC (ô màu 40, hết hàng có gạch chéo) ngay trên trang, dưới giá/điểm. */
    shade = product.shades ? (product.defaultShade || product.shades[0].id) : '';
    if (product.defaultVariant && S.onlineAvail(product, product.defaultVariant)) vid = product.defaultVariant;
    paintDetailPrice();
    setTimeout(paintPick, 0);
  }
  var shade;
  function pickHtml(prefix) {
    var h = '';
    if (variants.length > 1) {
      var cv = variants.filter(function (v) { return v.id === vid; })[0];
      h += '<div class="c8-pick"><div class="c8-pick-label"><b>PHÂN LOẠI</b><span>' + esc(cv ? cv.name : '') + '</span></div><div class="c8-qa-chips">' +
        variants.map(function (v) { var ok = S.onlineAvail(product, v.id); return '<button type="button" class="c8-qa-chip' + (v.id === vid ? ' is-on' : '') + '" data-' + prefix + 'v="' + esc(v.id) + '"' + (ok ? '' : ' disabled') + '>' + esc(v.name) + '</button>'; }).join('') + '</div></div>';
    }
    if (product.shades) {
      var cs = product.shades.filter(function (x) { return x.id === shade; })[0];
      h += '<div class="c8-pick"><div class="c8-pick-label"><b>MÀU SẮC</b><span>' + esc(cs ? cs.name : '') + '</span></div><div class="c8-swatches">' +
        product.shades.map(function (x) { return '<button type="button" class="c8-swatch' + (x.id === shade ? ' is-on' : '') + (x.out ? ' is-out' : '') + '" data-' + prefix + 's="' + esc(x.id) + '" aria-label="' + esc(x.name) + (x.out ? ' (hết hàng)' : '') + '"' + (x.out ? ' disabled' : '') + '><i style="background:' + x.hex + '"></i></button>'; }).join('') + '</div></div>';
    }
    return h;
  }
  function paintPick() {
    if (!inDetail || !product) return;
    var host = document.getElementById('c8PdPick');
    if (!host) {
      host = document.createElement('div'); host.id = 'c8PdPick'; host.className = 'c8-pd-pick';
      var anchorEl = document.querySelector('.pd-promos') || document.querySelector('.pd-earn') || document.querySelector('.pd-price');
      if (!anchorEl) return;
      if (anchorEl.classList.contains('pd-promos')) anchorEl.parentNode.insertBefore(host, anchorEl); else anchorEl.insertAdjacentElement('afterend', host);
      host.addEventListener('click', function (e) {
        var v = e.target.closest('[data-pv]'); if (v && !v.disabled) { vid = v.getAttribute('data-pv'); paintDetailPrice(); paintPick(); return; }
        var sw = e.target.closest('[data-ps]'); if (sw && !sw.disabled) { shade = sw.getAttribute('data-ps'); paintPick(); }
      });
    }
    host.innerHTML = pickHtml('p');
    host.hidden = !host.innerHTML;
  }

  /* v1.4.1 — Mua 2 tặng 1: sheet cho biết đang đủ quà chưa, hay cần chọn thêm bao nhiêu. */
  function bundleNote() {
    var pr = ((window.COSMO8_SHOP_DATA || {}).autoPromotions || []).filter(function (x) { return x.category === product.category && x.bundle; })[0];
    if (!pr) return '';
    var n = qty;
    if (mode === 'cart') S.cart().forEach(function (l) { var lp = S.product(l.productId); if (lp && lp.category === pr.category) n += l.qty; });
    var unit = pr.unit || 'sản phẩm', free = Math.floor(n / pr.bundle), left = n % pr.bundle;
    if (free > 0 && left === 0) return '<div class="shop-bundle-note is-on">' + GIFT + '<span>Đã đủ ưu đãi mua ' + (pr.bundle - 1) + ' tặng 1: tặng ' + free + ' ' + unit + ' (món giá thấp nhất).</span></div>';
    return '<div class="shop-bundle-note">' + GIFT + '<span>Mua ' + (pr.bundle - 1) + ' tặng 1: ' + (free > 0 ? 'chọn thêm ' : 'chọn đủ ' + pr.bundle + ' ' + unit + ' — hiện có ' + n + ', thêm ') + (pr.bundle - left) + ' ' + unit + ' để được tặng 1.</span></div>';
  }
  function renderSheet() {
    /* v2.4.0 — Figma "Chi tiết sản phẩm — Chọn phân loại (sheet)": ảnh 72 · giá Bold 18 · "phân loại · màu" · còn hàng tại chi nhánh · link tình trạng;
       PHÂN LOẠI / MÀU SẮC; Số lượng; 2 nút L: THÊM VÀO GIỎ (viền) + MUA NGAY (đen). */
    var avail = S.onlineAvail(product, vid);
    var cov = S.coverage(product, vid);
    var cv = variants.filter(function (v) { return v.id === vid; })[0], cs = (product.shades || []).filter(function (x) { return x.id === shade; })[0];
    var sub = [cv ? cv.name : '', cs ? cs.name : ''].filter(Boolean).join(' · ');
    var near = (S.stores ? S.stores() : []).filter(function (st) { return S.storeAvail && S.storeAvail(product, st.id, vid); })[0];
    var unit = S.salePrice(product, vid).sale;
    sheet.innerHTML = '<div class="sheet-handle"></div>' +
      '<div class="c8-qa-head">' + (product.image ? '<span class="c8-qa-img"><img src="' + esc(product.image) + '" alt=""></span>' : '') +
        '<div class="c8-qa-info"><div class="c8-qa-price">' + fmt(unit) + '</div>' + (sub ? '<div class="c8-qa-sub">' + esc(sub) + '</div>' : '') +
        '<div class="c8-qa-stock' + (avail ? '' : ' is-out') + '">' + (avail ? (near ? 'Còn hàng tại ' + esc(near.name) : 'Còn hàng · giao tận nơi 1–3 ngày') : 'Tạm hết hàng online') + '</div>' +
        '<a class="c8-qa-link" href="' + base.replace('shop/', 'products/') + 'store-availability.html?product=' + encodeURIComponent(product.id) + (vid ? '&variant=' + encodeURIComponent(vid) : '') + '">Xem tình trạng tại cửa hàng ›</a></div>' +
        '<button type="button" class="c8-qa-close" data-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
      '<div class="c8-qa-div"></div>' + pickHtml('') + (variants.length > 1 || product.shades ? '<div class="c8-qa-div"></div>' : '') +
      bundleNote() +
      '<div class="c8-qa-qty"><span>Số lượng</span><button type="button" class="c8-qa-qbtn" data-q="-1"' + (qty <= 1 ? ' disabled' : '') + ' aria-label="Giảm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 12h14"/></svg></button><b>' + qty + '</b><button type="button" class="c8-qa-qbtn" data-q="1" aria-label="Tăng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg></button></div>' +
      '<div class="c8-qa-pair"><button class="btn btn-lg btn-secondary" type="button" data-go="cart"' + (avail ? '' : ' disabled') + '>Thêm vào giỏ</button><button class="btn btn-lg btn-primary" type="button" data-go="buy"' + (avail ? '' : ' disabled') + '>Mua ngay</button></div>';
    sheet.classList.add('c8-qa-sheet', 'c8-buy-sheet');
  }
  sheet.addEventListener('click', function (e) {
    var v = e.target.closest('[data-v]'); if (v && !v.disabled) { vid = v.getAttribute('data-v'); if (inDetail) { paintDetailPrice(); paintPick(); } renderSheet(); return; }
    var sw = e.target.closest('[data-s]'); if (sw && !sw.disabled) { shade = sw.getAttribute('data-s'); if (inDetail) paintPick(); renderSheet(); return; }
    var q = e.target.closest('[data-q]'); if (q && !q.disabled) { qty = Math.max(1, Math.min(99, qty + Number(q.getAttribute('data-q')))); renderSheet(); return; }
    if (e.target.closest('[data-close]')) { window.cafeUi.closeSheet(sheet); return; }
    var go = e.target.closest('[data-go]');
    if (go) { mode = go.getAttribute('data-go') === 'buy' ? 'buy' : 'cart'; }
    if (go) {
      /* v1.4: Mua ngay = thanh toán riêng đúng SL vừa chọn; giỏ hàng giữ nguyên (không cộng dồn, không bỏ chọn món khác). */
      if (mode === 'buy') { var co = S.readCheckout(); co.buyNow = { productId: product.id, variantId: vid, qty: qty, shade: shade }; co.shopVoucherId = null; co.pointVoucherId = null; co.shipVoucherId = null; S.writeCheckout(co); location.href = base + 'shop-checkout.html'; return; }
      S.addToCart(product.id, vid, qty, { shade: shade });
      window.cafeUi.closeSheet(sheet); refreshBadge();
      if (window.appToast) window.appToast.success('Đã thêm ' + qty + ' sản phẩm vào giỏ hàng');
    }
  });
})();
