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
    var keys = product.ingredients.slice(0, 3);
    document.getElementById('productKeyIngredients').innerHTML = keys.map(function (ingredient) {
      /* PD22 — ô bên phải chỉ mang NỒNG ĐỘ. Không công bố nồng độ thì để trống, và nhãn
         `Key` đọc CỜ hoạt chất chính (ingredient[3]) chứ ⛔ không suy theo vị trí trong mảng.
         Bản cũ điền 'Featured' khi thiếu nồng độ — đọc như một phân loại, trong khi nó chỉ
         nghĩa là "không công bố nồng độ". */
      var marker = ingredient[2]
        ? '<span class="pd-active-pct">' + escapeHtml(ingredient[2]) + '</span>'
        : (ingredient[3] ? '<span class="pd-active-tag">Key</span>' : '');
      return '<div class="pd-active"><div class="pd-active-top"><span class="pd-active-name">' +
        escapeHtml(ingredient[0]) + '</span>' + marker + '</div><div class="pd-active-fn">' +
        escapeHtml(ingredient[1]) + '</div></div>';
    }).join('');
    document.getElementById('productIngredientsCount').textContent = 'View all ' + product.ingredients.length + ' ingredients';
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

  function renderRelated() {
    var related = product.related.map(window.COSMO8_PRODUCTS.byId).filter(Boolean);
    document.getElementById('productRelated').innerHTML = related.map(function (item) {
      return '<a href="./product-detail.html?product=' + encodeURIComponent(item.id) + '" class="pd-related-card"><div class="pd-related-visual tint-' +
        item.tint + '">' + visualMarkup(item) + '</div><span class="pd-related-brand">' + escapeHtml(item.brand) +
        '</span><span class="pd-related-name">' + escapeHtml(item.name) + '</span><span class="pd-related-price">' +
        escapeHtml(item.price) + '</span></a>';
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
