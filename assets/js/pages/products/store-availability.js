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

  /* BR user-app 08-products PR30 (PM chốt 2026-08-12) — bề mặt khách chỉ có HAI trạng thái:
     còn hoặc hết. `SẮP HẾT` vẫn là khả dụng (BR-08 FN6a) và vẫn đếm vào N, nhưng ⛔ KHÔNG có
     nhãn riêng: nó gộp vào `Available`. Ba mức đầy đủ là của màn nhân viên (BR-14 PD31), không
     phải của app khách. ⛔ Không hiện số lượng, ⛔ không hiện mốc thời gian (PR23). */
  var BADGE = {
    in:  { cls: 'badge-success', text: 'Available' },
    low: { cls: 'badge-success', text: 'Available' },
    out: { cls: 'badge-neutral', text: 'Unavailable' }
  };
  /* PR32 — cửa hàng ĐANG HOẠT ĐỘNG mà chưa có bản ghi tồn cho phiên bản này: vẫn LIỆT KÊ,
     ⛔ không gán nhãn nào (không `Unavailable`, không `Available`), và không tính vào N. */
  var NO_BADGE = null;

  function storeMarkup(store) {
    var level = window.COSMO8_STOCK.levelAt(product, store.id, variant.id);
    var badge = level === 'unknown' ? NO_BADGE : (BADGE[level] || BADGE.out);
    return '<a class="sa-store" href="../stores/store-detail.html?store=' + encodeURIComponent(store.id) +
      '" data-store-row data-level="' + escapeHtml(level) + '"><div class="sa-store-body"><div class="sa-store-name">' + escapeHtml(store.name) +
      '</div><div class="sa-store-addr">' + escapeHtml(store.address) +
      '</div><div class="sa-store-dist">' + escapeHtml(store.distance) +
      ' away</div></div>' +
      (badge ? '<span class="badge ' + badge.cls + '">' + badge.text + '</span>' : '') + '</a>';
  }

  var cover = window.COSMO8_STOCK.coverage(product, variant.id);
  var inStock = cover.available > 0;
  var status = document.getElementById('saSharedStock');

  document.title = 'COSMO8 · ' + product.name + ' ' + variant.name + ' availability';
  document.querySelector('.sa-head-brand').textContent = product.brand;
  document.querySelector('.sa-head-name').textContent = product.name;
  var variantNode = document.getElementById('saVariant');
  if (variantNode && variant.name) {
    variantNode.textContent = variant.name;
    variantNode.hidden = false;
  }
  document.getElementById('availabilityBack').href = './product-detail.html?product=' + encodeURIComponent(product.id) + '&back';
  status.classList.toggle('is-unavailable', !inStock);
  document.getElementById('saStatusTitle').textContent = inStock
    ? 'Available at ' + cover.available + ' of ' + cover.total + ' stores'
    : 'Temporarily unavailable';
  document.getElementById('saStatusCopy').textContent = inStock
    ? 'Counted for ' + variant.name + ' at each store — check the list before you travel.'
    : 'This size is currently unavailable across all ' + cover.total + ' COSMO8 stores.';
  document.getElementById('saList').innerHTML = cover.stores.map(storeMarkup).join('');
})();
