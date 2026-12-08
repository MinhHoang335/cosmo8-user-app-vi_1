(function () {
  var requestedId = new URLSearchParams(location.search).get('product');
  var product = window.COSMO8_PRODUCTS.byId(requestedId);
  if (!product) { window.location.replace('./products.html?invalid-product=1'); return; }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  /* v2.1.1 — Figma "Thành phần": thẻ sản phẩm có ảnh, thành phần chính gắn nhãn "Nổi bật",
     % hiện ở thành phần có tỉ lệ cao nhất (dòng đầu, theo thứ tự nồng độ). Mô tả dịch sang tiếng Việt. */
  var VI = { 'Calming botanical': 'Chiết xuất diếp cá, làm dịu da', 'Hydration': 'Cấp ẩm, giữ nước cho da', 'Barrier support': 'Hỗ trợ hàng rào bảo vệ da (pro-vitamin B5)', 'Gentle conditioning': 'Dưỡng da nhẹ nhàng', 'Antioxidant support': 'Chống oxy hoá', 'Comforting care': 'Làm dịu, giảm cảm giác khó chịu', 'Humectant': 'Hút ẩm, giữ ẩm', 'Soothing moisture': 'Dưỡng ẩm, làm dịu', 'Soothing care': 'Làm dịu da', 'Moisture support': 'Hỗ trợ dưỡng ẩm', 'Moisture': 'Dưỡng ẩm', 'Calming support': 'Hỗ trợ làm dịu', 'Calming care': 'Làm dịu da', 'Multi-level hydration': 'Cấp ẩm nhiều tầng', 'Comforts dry skin': 'Làm dịu da khô', 'Brightening and antioxidant support': 'Làm sáng và chống oxy hoá', 'Targets the look of dark spots': 'Mờ thâm, đốm nâu', 'Supports tone and skin barrier': 'Đều màu da, hỗ trợ hàng rào da', 'Tone and barrier support': 'Đều màu da, hỗ trợ hàng rào da', 'Tone support': 'Hỗ trợ đều màu da', 'Broad-spectrum protection': 'Chống nắng phổ rộng', 'Hydrating care': 'Cấp ẩm cho da', 'Comforting moisture': 'Dưỡng ẩm dịu nhẹ' };
  function pctNum(x) { var n = parseFloat(String(x || '').replace(',', '.')); return isNaN(n) ? -1 : n; }
  var top = -1, topIdx = -1;
  product.ingredients.forEach(function (ing, i) { var v = typeof ing[2] === 'string' ? pctNum(ing[2]) : -1; if (v > top) { top = v; topIdx = i; } });
  document.title = 'COSMO8 · ' + product.name + ' · Thành phần';
  document.querySelector('.ing-head-brand').textContent = product.brand;
  document.querySelector('.ing-head-name').textContent = product.name;
  var head = document.querySelector('.ing-head-brand').parentElement;
  if (head && product.image && !head.querySelector('.c8-ing-thumb')) { var th = document.createElement('span'); th.className = 'c8-ing-thumb'; th.innerHTML = '<img src="' + escapeHtml(product.image) + '" alt="">'; head.insertBefore(th, head.firstChild); head.classList.add('c8-ing-headrow'); }
  document.querySelector('.ing-head-count').textContent = product.ingredients.length + ' thành phần chính · theo thứ tự nồng độ';
  document.getElementById('ingredientsBack').href = './product-detail.html?product=' + encodeURIComponent(product.id) + '&back';
  document.getElementById('ingredientsList').innerHTML = product.ingredients.map(function (ingredient, i) {
    var isKey = ingredient[ingredient.length - 1] === true;
    var key = isKey ? ' <span class="ing-key">Nổi bật</span>' : '';
    var percent = i === topIdx ? '<span class="ing-pct">' + escapeHtml(ingredient[2]) + '</span>' : '';
    return '<li class="ing-row"><div class="ing-row-body"><div class="ing-name">' + escapeHtml(ingredient[0]) + key + '</div><div class="ing-fn">' + escapeHtml(VI[ingredient[1]] || ingredient[1]) + '</div></div>' + percent + '</li>';
  }).join('');
  var note = document.querySelector('.c8-ing-note'); if (!note) { note = document.createElement('p'); note.className = 'c8-ing-note'; document.getElementById('ingredientsList').insertAdjacentElement('afterend', note); }
  note.textContent = 'Thông tin tham khảo theo nhà sản xuất. Bảng thành phần đầy đủ in trên bao bì sản phẩm.';
})();
