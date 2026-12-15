(function () {
  var params = new URLSearchParams(location.search);
  var selected = null;
  try { selected = JSON.parse(sessionStorage.getItem('cosmo8-selected-product') || 'null'); } catch (err) {}
  var requestedId = params.get('product');
  var product = requestedId
    ? window.COSMO8_PRODUCTS.byId(requestedId)
    : window.COSMO8_PRODUCTS.find(selected && (selected.id || selected.brand + ' ' + selected.name));
  if (!product) { window.location.replace('./products.html?invalid-product=1'); return; }
  window.COSMO8_CURRENT_PRODUCT = product;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function visualMarkup(item) {
    /* Ảnh thật thắng. BR-13 CT29: `shape` đã bỏ — hình lọ vẽ bằng CSS chỉ còn là
       khung trống cho sản phẩm CHƯA có ảnh, ⛔ không phải một thuộc tính sản phẩm. */
    if (item.image) {
      return '<img class="pd-photo" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name || '') + '" loading="lazy">';
    }
    var shape = item.shape === 'tube' ? 'cosmetic-tube' : item.shape === 'jar' ? 'cosmetic-jar' : 'cosmetic-bottle';
    var variant = item.shape === 'dropper' ? ' dropper' : item.tint === 'ice' ? ' ice' : item.tint === 'lav' ? ' lav' : item.tint === 'champ' ? ' champ' : '';
    return '<div class="' + shape + variant + '"></div>';
  }

  function renderHeader() {
    document.title = 'COSMO8 · ' + product.name;
    document.querySelector('.pd-brand').textContent = product.brand;
    document.querySelector('.pd-name').textContent = product.name;
    document.querySelector('.pd-price').textContent = product.price;
    document.getElementById('productDescription').textContent = product.description;
    var hero = document.getElementById('productHero');
    hero.className = 'pd-hero tint-' + (product.tint || 'rose');
    var visual = document.getElementById('productVisual');
    if (visual) {
      var markup = visualMarkup(product);
      visual.outerHTML = markup.indexOf('<img') === 0
        ? markup.replace('<img ', '<img id="productVisual" ')
        : markup.replace('></div>', ' id="productVisual"></div>');
    }
    document.getElementById('productBadges').innerHTML = product.badges.map(function (badge) {
      return '<span class="pd-badge">' + escapeHtml(badge) + '</span>';
    }).join('');
  }

  function renderIngredients() {
    /* v2.4.0 — Figma "Tab Thành phần · thu gọn / mở rộng tại chỗ": danh sách hàng (tên SemiBold 13 · công dụng 11 #444, kẻ dưới),
       thu gọn chỉ hiện thành phần nổi bật + "XEM THÊM"; mở rộng hiện đủ thành phần + "BẢNG THÀNH PHẦN ĐẦY ĐỦ" + "THU GỌN". */
    var all = product.ingredients || [];
    var keyList = all.filter(function (i) { return i[3]; }); if (!keyList.length) keyList = all.slice(0, 3);
    function row(ingredient) {
      return '<div class="pd-active"><div class="pd-active-top"><span class="pd-active-name">' + escapeHtml(ingredient[0]) + (ingredient[2] ? ' ' + escapeHtml(ingredient[2]) : '') + '</span></div><div class="pd-active-fn">' + escapeHtml(ingredient[1]) + '</div></div>';
    }
    var box = document.getElementById('productKeyIngredients');
    var full = all.map(function (i) { return i[0]; }).join(', ') + '.';
    box.innerHTML = '<div class="pd-ing-key">' + keyList.map(row).join('') + '</div>' +
      '<div class="pd-ing-more" hidden>' + all.filter(function (i) { return keyList.indexOf(i) === -1; }).map(row).join('') +
      '<div class="pd-ing-full"><b>BẢNG THÀNH PHẦN ĐẦY ĐỦ</b><p>' + escapeHtml(full) + '</p></div></div>' +
      '<button type="button" class="pd-more pd-ing-toggle"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><span>Xem thêm</span></button>';
    box.querySelector('.pd-ing-toggle').addEventListener('click', function () {
      var more = box.querySelector('.pd-ing-more'), open = more.hidden;
      more.hidden = !open; this.classList.toggle('is-open', open); this.querySelector('span').textContent = open ? 'Thu gọn' : 'Xem thêm';
    });
    var cnt = document.getElementById('productIngredientsCount'); if (cnt) cnt.textContent = 'View all ' + all.length + ' ingredients';
    document.getElementById('productIngredientsLink').href = './ingredients.html?product=' + encodeURIComponent(product.id);
  }

  function renderHowTo() {
    document.getElementById('productHowTo').innerHTML = product.howTo.map(function (step) {
      return '<li class="pd-step"><span class="pd-step-text">' + escapeHtml(step) + '</span></li>';
    }).join('');
  }

  function renderAvailability() {
    /* PR15 + PR15a + PR29b — khối độ phủ là chỗ DUY NHẤT trên màn nói về tồn.
       Một dòng mỗi phiên bản, mỗi dòng dẫn sang màn cửa hàng CỦA PHIÊN BẢN ĐÓ; phía trên là
       một dòng tổng kết cấp sản phẩm dạng NHÃN. ⛔ Không con số cấp sản phẩm (Q6), ⛔ không
       số lượng (PR6), ⛔ không mốc thời gian (PR23). */
    var lines = window.COSMO8_STOCK.coverageLines(product);
    var verdict = window.COSMO8_STOCK.productVerdict(product);
    var summary = document.getElementById('productCoverageSummary');
    summary.classList.toggle('is-out', verdict === 'out');
    document.getElementById('productCoverageVerdict').textContent =
      verdict === 'in' ? 'Available' : 'Unavailable';

    document.getElementById('productCoverageList').innerHTML = lines.map(function (line) {
      var href = './store-availability.html?product=' + encodeURIComponent(product.id) +
        (line.variantId ? '&variant=' + encodeURIComponent(line.variantId) : '');
      return '<a class="coverage-row" href="' + href + '" data-coverage-row data-variant="' +
        escapeHtml(line.variantId) + '"><span class="coverage-variant">' + escapeHtml(line.variantName) +
        '</span><span class="coverage-value' + (line.available ? '' : ' is-out') + '">' +
        /* ⚠️ Chuỗi phải nằm trong một LEAF riêng: translatePage() của user-app chỉ dịch phần
           tử lá có text thuần, nên để chữ chung một thẻ với <svg> là mất bản tiếng Việt. */
        '<span class="coverage-value-text">' + escapeHtml(line.label) + '</span>' +
        '<svg class="coverage-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>' +
        '</span></a>';
    }).join('');
  }

  /* v2.1.1 — "Thường mua cùng" xếp theo điểm liên quan (0–100) với sản phẩm đang xem:
     1. Mua cùng thật (40): số đơn của khách có cả 2 sản phẩm (đơn mỹ phẩm lưu trong app).
     2. Bổ trợ quy trình (25): bước kế tiếp/liền trước trong routine (Làm sạch → Toner → Tinh chất/Serum → Kem dưỡng → Chống nắng/Mặt nạ);
        cùng danh mục bị loại (là sản phẩm thay thế, không phải mua cùng).
     3. Cùng công dụng/vấn đề da (20): trùng nhóm hoạt chất chính (làm dịu, cấp ẩm, sáng da, mụn/lỗ chân lông, phục hồi, chống nắng).
     4. Cùng thương hiệu/dòng (10).
     5. Cùng tầm giá (5): chênh không quá ±50%.
     Chỉ lấy sản phẩm còn bán (inStock ≠ false); hoà điểm thì giữ thứ tự gợi ý gốc (`related`). */
  function relatedByRelevance(p, n) {
    var P = window.COSMO8_PRODUCTS, all = (P.all ? P.all() : []).filter(function (x) { return x.id !== p.id && x.inStock !== false; });
    var MAKEUP = /^(lip|cushion|eye|makeup)$/;
    var STEP = { cleanser: 1, toner: 2, essence: 3, serum: 3, cream: 4, sunscreen: 5, mask: 5 };
    var CONCERN = { soothe: /heartleaf|centella|madecass|panthenol|allantoin|chamomile|cica|mugwort|beta-glucan|bí đao/i, hydrate: /hyaluron|betaine|glycerin|birch|trehalose|water|ceramide/i, bright: /niacinamide|arbutin|rice|vitamin c|galactomyces|gluta/i, acne: /bha|salicyl|pore|blemish|tea tree|heartleaf pore/i, repair: /pdrn|snail|peptide|b5|repair|adenosine|retin/i, uv: /uv|spf|sun/i };
    function concerns(x) { var t = [x.name || ''].concat((x.ingredients || []).map(function (i) { return i[0]; })).join(' '); return Object.keys(CONCERN).filter(function (k) { return CONCERN[k].test(t); }); }
    function price(x) { return parseInt(String(x.price || '0').replace(/\D/g, ''), 10) || 0; }
    var co = {};
    try {
      (JSON.parse(localStorage.getItem('cosmo8-shop-orders-v1') || '[]') || []).forEach(function (o) {
        var ids = (o.lines || []).map(function (l) { return l.productId; });
        if (ids.indexOf(p.id) === -1) return;
        ids.forEach(function (id) { if (id !== p.id) co[id] = (co[id] || 0) + 1; });
      });
    } catch (e) {}
    var maxCo = Math.max.apply(null, [0].concat(Object.keys(co).map(function (k) { return co[k]; })));
    var myC = concerns(p), mySt = STEP[p.category], myPr = price(p), seed = p.related || [];
    return all.map(function (x) {
      var sc = 0;
      if (maxCo) sc += 40 * (co[x.id] || 0) / maxCo;
      var grp = function (c) { return c === 'essence' ? 'serum' : c; };
      if (grp(x.category) === grp(p.category) && x.category !== 'tools') return null;   /* cùng bước = sản phẩm thay thế */
      var st = STEP[x.category];
      if (mySt && st) { var d = Math.abs(st - mySt); sc += d === 1 ? 25 : d === 2 ? 15 : 8; }
      else if (x.category === 'tools' && /toner|cleanser/.test(p.category) || p.category === 'tools' && /toner|cleanser/.test(x.category)) sc += 20;
      else if (MAKEUP.test(p.category) && MAKEUP.test(x.category)) sc += 25;                       /* trang điểm đi cùng trang điểm */
      else if (MAKEUP.test(p.category) && x.category === 'cleanser' && /oil|tẩy trang|cleansing/i.test(x.name)) sc += 20; /* tẩy trang */
      else if (MAKEUP.test(p.category) || MAKEUP.test(x.category)) return null;                   /* trang điểm ↔ dưỡng da: không liên quan */
      var xc = concerns(x), inter = xc.filter(function (k) { return myC.indexOf(k) !== -1; }).length, uni = xc.concat(myC).filter(function (k, i, a) { return a.indexOf(k) === i; }).length;
      if (uni) sc += 20 * inter / uni;
      if (x.brand && x.brand === p.brand) sc += 10;
      var xp = price(x); if (myPr && xp && Math.abs(xp - myPr) / myPr <= 0.5) sc += 5;
      return { x: x, sc: sc, seed: seed.indexOf(x.id) === -1 ? 99 : seed.indexOf(x.id) };
    }).filter(function (r) { return r && r.sc >= 12; }).sort(function (a, b) { return b.sc - a.sc || a.seed - b.seed; })
      /* đa dạng: mỗi danh mục 1 sản phẩm (serum + essence tính chung 1 bước) */
      .filter(function (r, i, arr) { var g = function (c) { return c === 'essence' ? 'serum' : c; }; return !arr.slice(0, i).some(function (q) { return g(q.x.category) === g(r.x.category); }); })
      .slice(0, n).map(function (r) { return r.x; });
  }
  function renderRelated() {
    var related = relatedByRelevance(product, 5);   /* v2.4.0 — Figma: rail 5 thẻ nhỏ 112 */
    /* v2.4.0 — Figma luôn có đủ rail (3 thẻ + thẻ thứ 4 ló mép phải): thiếu thì bù bằng sản phẩm có ảnh khác danh mục (thứ tự gốc). */
    if (related.length < 5) {
      var have = related.map(function (x) { return x.id; }).concat([product.id]);
      (window.COSMO8_PRODUCTS.all ? window.COSMO8_PRODUCTS.all() : []).forEach(function (x) {
        if (related.length < 5 && x.image && x.inStock !== false && x.category !== product.category && have.indexOf(x.id) === -1) { related.push(x); have.push(x.id); }
      });
    }
    document.getElementById('productRelated').innerHTML = related.map(function (item) {
      return '<a href="./product-detail.html?product=' + encodeURIComponent(item.id) + '" class="pd-related-card"><div class="pd-related-visual tint-' +
        item.tint + '">' + visualMarkup(item) + '</div><span class="pd-related-brand">' + escapeHtml(item.brand) +
        '</span><span class="pd-related-name">' + escapeHtml(item.name) + '</span><span class="pd-related-price">' +
        escapeHtml((parseInt(String(item.price).replace(/[^\d]/g, ''), 10) || 0).toLocaleString('vi-VN') + 'đ') + '</span></a>';
    }).join('');
  }

  renderHeader();
  renderIngredients();
  renderHowTo();
  renderAvailability();
  renderRelated();

  var favorite = document.getElementById('pdFav');
  favorite.addEventListener('click', function () {
    var active = favorite.classList.toggle('is-on');
    favorite.setAttribute('aria-pressed', active ? 'true' : 'false');
    favorite.setAttribute('aria-label', active ? 'Remove from favorites' : 'Save to favorites');
    if (window.appToast) window.appToast.info(active ? 'Saved to favorites' : 'Removed from favorites');
  });

  document.getElementById('pdShare').addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).catch(function () {});
    if (window.appToast) window.appToast.info('Product link copied');
  });
})();

/* v1.8.6 — Bố cục chi tiết sản phẩm theo thiết kế PM: header chỉ có quay lại + giỏ; chia sẻ / yêu thích nằm trên ảnh;
   thương hiệu "ANUA ›", tên, dung tích, giá, dòng tích điểm theo hạng; 2 thẻ ưu đãi; nhãn; Cách dùng / Tình trạng hàng (thu gọn, dấu +);
   tab Mô tả / Thành phần; "Thường mua cùng"; ghi chú; thanh dưới Thêm vào giỏ / Mua ngay. Chạy sau shop-entry.js (DOMContentLoaded). */
document.addEventListener('DOMContentLoaded', function () {
  var product = window.COSMO8_CURRENT_PRODUCT; if (!product) return;
  var $ = function (s) { return document.querySelector(s); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var screen = $('.product-detail-screen'); if (!screen) return;
  screen.classList.add('pd86');
  document.querySelector('.device').classList.add('pv-no-tabbar');
  var CHEV = '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>', PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  var INFO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>';

  /* Header: bỏ tiêu đề; chia sẻ + yêu thích chuyển xuống ảnh */
  var title = $('.top-bar-title'); if (title) title.textContent = '';
  var hero = $('#productHero'), share = $('#pdShare'), fav = $('#pdFav');
  if (hero && share && fav) { var tools = document.createElement('div'); tools.className = 'pd-hero-tools'; tools.appendChild(share); tools.appendChild(fav); hero.appendChild(tools); }

  /* Thương hiệu ›, tên không kèm dung tích, dòng dung tích */
  var brand = $('.pd-brand'), name = $('.pd-name');
  if (brand) brand.innerHTML = '<a href="./products.html?brand=' + encodeURIComponent(product.brand) + '">' + esc(product.brand) + CHEV + '</a>';
  var m = /\s*(\d+(?:[.,]\d+)?)\s?(ml|g|gr|miếng|pcs)$/i.exec(product.name);
  if (name && m) { name.textContent = product.name.slice(0, m.index); name.insertAdjacentHTML('afterend', '<div class="pd-size">' + m[1] + ' ' + m[2].toLowerCase() + '</div>'); }

  /* Tích điểm theo hạng */
  var L = window.COSMO8_LOYALTY, priceEl = $('.pd-price');
  var vnd = parseInt(String(product.price).replace(/\D/g, ''), 10) || 0;
  if (priceEl && vnd) {
    var pts = L ? L.pointsFor(vnd) : Math.floor(vnd / 10000);
    /* v2.4.0 — Figma: "Tích +N điểm cho sản phẩm này" (SRS BR-LOY-02: 10.000đ = 1 điểm, mọi hạng như nhau) */
    priceEl.insertAdjacentHTML('afterend', '<a class="pd-earn" href="../loyalty/membership.html"><span class="pd-earn-c8">C8</span><span><u>Tích +' + pts + ' điểm cho sản phẩm này</u></span></a>');
  }

  /* v2.2.0 — Thẻ ưu đãi chỉ hiển thị thông tin cơ bản (tên + mô tả ngắn); bỏ nút XEM / (i), không mở xem chi tiết voucher. */
  Array.prototype.forEach.call(document.querySelectorAll('.pd-promo'), function (row) { row.classList.add('is-static'); row.removeAttribute('tabindex'); });

  /* Khối gập + tab + thường mua cùng */
  var folds = $('.pd-folds'); if (!folds) return;
  var det = folds.querySelectorAll('details.pd-fold');   /* 0 Mô tả · 1 Thành phần · 2 Cách dùng · 3 Tồn kho · 4 Liên quan */
  var bodies = Array.prototype.map.call(det, function (d) { return d.querySelector('.pd-fold-body'); });
  var verdict = window.COSMO8_STOCK ? window.COSMO8_STOCK.productVerdict(product) : 'in';
  var how = (product.howTo && product.howTo[0]) || '';
  function acc(cls, icon, ttl, sub, body) {
    var d = document.createElement('details'); d.className = 'pd-acc ' + cls;
    d.innerHTML = '<summary><span class="pd-acc-ic">' + icon + '</span><span class="pd-acc-copy"><strong>' + ttl + '</strong><small>' + esc(sub) + '</small></span><span class="pd-acc-plus">' + PLUS + '</span></summary>';
    var wrap = document.createElement('div'); wrap.className = 'pd-acc-body'; if (body) wrap.appendChild(body); d.appendChild(wrap); return d;
  }
  var box = document.createElement('div'); box.className = 'pd86-blocks';
  box.appendChild(acc('is-how', '<svg viewBox="0 0 24 24"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>', 'Cách dùng', how || 'Sáng & tối, ngay sau bước làm sạch', bodies[2]));
  box.appendChild(acc('is-stock', '<svg viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>', 'Tình trạng hàng', verdict === 'in' ? 'Còn hàng · giao tiêu chuẩn' : 'Tạm hết · xem chi nhánh khác', bodies[3]));
  var tabs = document.createElement('div'); tabs.className = 'pd-tabs';
  tabs.innerHTML = '<div class="pd-tabs-head" role="tablist"><button type="button" class="is-active" data-pdtab="0">Mô tả</button><button type="button" data-pdtab="1">Thành phần</button></div><div class="pd-tab" data-pane="0"></div><div class="pd-tab" data-pane="1" hidden></div>';
  if (bodies[0]) tabs.querySelector('[data-pane="0"]').appendChild(bodies[0]);
  if (bodies[1]) tabs.querySelector('[data-pane="1"]').appendChild(bodies[1]);
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pdtab]'); if (!b) return;
    tabs.querySelectorAll('[data-pdtab]').forEach(function (x) { x.classList.toggle('is-active', x === b); });
    tabs.querySelectorAll('[data-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== b.getAttribute('data-pdtab'); });
  });
  /* v2.4.0 — Figma: Mô tả thu gọn 3 dòng + lớp mờ, nút "XEM THÊM ⌄" / "THU GỌN ⌃" */
  (function () {
    var pane = tabs.querySelector('[data-pane="0"]'); if (!pane) return;
    pane.classList.add('pd-desc-clamp');
    var more = document.createElement('button'); more.type = 'button'; more.className = 'pd-more';
    more.innerHTML = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><span>Xem thêm</span>';
    pane.insertAdjacentElement('afterend', more);
    more.addEventListener('click', function () { var open = pane.classList.toggle('is-open'); more.classList.toggle('is-open', open); more.querySelector('span').textContent = open ? 'Thu gọn' : 'Xem thêm'; });
    tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-pdtab]'); if (b) more.hidden = b.getAttribute('data-pdtab') !== '0'; });
  })();
  box.appendChild(tabs);
  var rel = document.createElement('section'); rel.className = 'pd-also';
  rel.innerHTML = '<a class="pd-also-head" href="./products.html"><h2>Thường mua cùng</h2>' + CHEV + '</a>';
  if (bodies[4]) rel.appendChild(bodies[4]);
  box.appendChild(rel);
  Array.prototype.forEach.call(rel.querySelectorAll('.pd-related-card'), function (c) {
    var id = new URLSearchParams(c.getAttribute('href').split('?')[1] || '').get('product');
    var vis = c.querySelector('.pd-related-visual');
    if (vis && id) vis.insertAdjacentHTML('beforeend', '<button type="button" class="pd-related-add" data-add="' + esc(id) + '" aria-label="Thêm vào giỏ">' + PLUS + '</button>');
  });
  rel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var S = window.shopState;
    try { if (S) { S.addToCart(b.getAttribute('data-add'), null, 1); if (window.appToast) window.appToast.success('Đã thêm vào giỏ'); var badge = document.getElementById('shopCartBadge'); if (badge) { var n = S.cartCount(); badge.hidden = !n; badge.textContent = n; } } }
    catch (err) { location.href = b.closest('a').href; }
  });
  var note = document.createElement('p'); note.className = 'pd-disclaimer';
  note.textContent = 'Thông tin sản phẩm có thể được nhà sản xuất thay đổi mà không báo trước. Vui lòng đọc kỹ nhãn, cảnh báo và hướng dẫn trước khi dùng. Giá, ưu đãi và tình trạng hàng có thể thay đổi; nếu có sai lệch về giá, COSMO8 sẽ liên hệ để bạn xác nhận lại đơn.';
  box.appendChild(note);
  folds.parentNode.insertBefore(box, folds);
  folds.remove();
});
