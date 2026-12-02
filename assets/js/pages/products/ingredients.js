(function () {
  var requestedId = new URLSearchParams(location.search).get('product');
  var product = window.COSMO8_PRODUCTS.byId(requestedId);
  if (!product) { window.location.replace('./products.html?invalid-product=1'); return; }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  document.title = 'COSMO8 · ' + product.name + ' ingredients';
  document.querySelector('.ing-head-brand').textContent = product.brand;
  document.querySelector('.ing-head-name').textContent = product.name;
  document.querySelector('.ing-head-count').textContent = product.ingredients.length + ' ingredients · in order of concentration';
  document.getElementById('ingredientsBack').href = './product-detail.html?product=' + encodeURIComponent(product.id) + '&back';
  document.getElementById('ingredientsList').innerHTML = product.ingredients.map(function (ingredient) {
    /* PD22 — nhãn Key đọc CỜ hoạt chất chính, ⛔ không suy theo vị trí trong danh sách. */
    var key = ingredient[3] ? ' <span class="ing-key">Key</span>' : '';
    var percent = ingredient[2] ? '<span class="ing-pct">' + escapeHtml(ingredient[2]) + '</span>' : '';
    return '<li class="ing-row"><div class="ing-row-body"><div class="ing-name">' +
      escapeHtml(ingredient[0]) + key + '</div><div class="ing-fn">' + escapeHtml(ingredient[1]) +
      '</div></div>' + percent + '</li>';
  }).join('');
})();
