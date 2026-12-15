(function () {
  var params = new URLSearchParams(location.search);
  var productId = params.get('product');
  var product = window.COSMO8_PRODUCTS.byId(productId);
  if (!product) { window.location.replace('./products.html?invalid-product=1'); return; }

  /* PR29b — màn thuộc MỘT phiên bản. Không truyền `variant` thì lấy phiên bản đầu tiên
     (sản phẩm một phiên bản dùng đúng đường này, ⛔ không có nhánh hiển thị thứ hai). */
  var variants = window.COSMO8_STOCK.variantsOf(product);
  var requested = params.get('variant');
  var variant = variants.filter(function (v) { return v.id === requested; })[0] || variants[0];

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  /* v2.1.2 — Figma "Tình trạng tại cửa hàng": app khách chỉ hiện 3 trạng thái theo mức tồn của POS
     (Có hàng / Sắp hết / Hết hàng), không có số lượng. Cửa hàng chưa có bản ghi tồn: không gắn nhãn. */
  var ST = window.COSMO8_STOCK;
  var BADGE = { in: ['is-in', 'Có hàng'], low: ['is-low', 'Sắp hết'], out: ['is-out', 'Hết hàng'] };
  function labelOf(store) { return BADGE[ST.levelAt(product, store.id, variant.id)] || null; }
  var IC_STORE = '<svg viewBox="0 0 24 24"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4M2 7h20M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>';
  function storeMarkup(store) {
    var b = labelOf(store);
    return '<a class="c8-sa-row' + (b && b[0] === 'is-out' ? ' is-out' : '') + '" href="../stores/store-detail.html?store=' + encodeURIComponent(store.id) + '" data-store-row data-level="' + escapeHtml(b ? b[0].slice(3) : 'unknown') + '">' + IC_STORE +
      '<span class="c8-sa-copy"><strong>' + escapeHtml(store.name) + '</strong><span>' + escapeHtml(String(store.address || '').replace(/, (TP\.? ?)?(Hồ Chí Minh|HCM)$/i, '') + ' · ' + store.distance) + '</span></span>' +
      (b ? '<span class="c8-sa-badge ' + b[0] + '">' + b[1] + '</span>' : '') + '<svg class="c8-sa-chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></a>';
  }
  var cover = ST.coverage(product, variant.id);
  var inStock = cover.available > 0;
  document.title = 'COSMO8 · ' + product.name + ' · Tình trạng tại cửa hàng';
  var tt = document.getElementById('saTopTitle'); if (tt) tt.textContent = 'Tình trạng tại cửa hàng';
  var page = document.querySelector('.sa-page');
  page.innerHTML = '<div class="c8-sa-head"><span class="c8-sa-thumb">' + (product.image ? '<img src="' + escapeHtml(product.image) + '" alt="">' : '') + '</span><span><small>' + escapeHtml(product.brand) + '</small><strong>' + escapeHtml(product.name) + '</strong></span></div>' +
    (variants.length > 1 ? '<div class="c8-sa-variants">' + variants.map(function (v) { return '<a class="chip' + (v.id === variant.id ? ' active' : '') + '" href="?product=' + encodeURIComponent(product.id) + '&variant=' + encodeURIComponent(v.id) + '">' + escapeHtml(v.name) + '</a>'; }).join('') + '</div>' : '') +
    '<div class="c8-sa-sum' + (inStock ? '' : ' is-out') + '" id="saSharedStock" role="status"><strong id="saStatusTitle">' + (inStock ? 'Còn hàng tại ' + escapeHtml(((cover.stores.filter(function (st) { var lv = ST.levelAt(product, st.id, variant.id); return lv === 'in' || lv === 'low'; })[0]) || {}).name || '') : 'Tạm hết ở tất cả cửa hàng') + '</strong><p id="saStatusCopy">' + (inStock ? 'Tồn kho tính theo từng phân loại. Hàng không giữ trước, bạn đến mua trực tiếp tại quầy.' : 'Phân loại này đang hết ở cả ' + cover.total + ' cửa hàng COSMO8.') + '</p></div>' +
    '<div class="c8-sa-legend"><span class="c8-sa-badge is-in">Có hàng</span><span class="c8-sa-badge is-low">Sắp hết</span><span class="c8-sa-badge is-out">Hết hàng</span></div>' +
    '<div class="c8-sa-list" id="saList">' + cover.stores.map(storeMarkup).join('') + '</div>';
  document.getElementById('availabilityBack').href = './product-detail.html?product=' + encodeURIComponent(product.id) + '&back';
})();
