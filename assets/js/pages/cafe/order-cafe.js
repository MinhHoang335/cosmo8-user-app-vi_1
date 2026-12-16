/* Thực đơn đặt nước.
   - Món tạm hết vẫn hiển thị (mờ, không bấm được).
   - Món đã có trong giỏ hiển thị bộ đếm − số lượng +.
   - Mỗi lần bấm + (hoặc chạm vào món) đều mở bảng tuỳ chọn (size, đá, đường, topping…).
   - Bấm − khi còn 1 phần → hỏi xác nhận xoá món khỏi giỏ.
   - Món có nhiều dòng tuỳ chọn khác nhau → bấm − mở danh sách để chọn dòng cần giảm. */
(function () {
  var state = window.cafeOrderState;
  var ui = window.cafeUi;
  var params = new URLSearchParams(window.location.search);
  var requestedStore = params.get('store');
  var draft = state.getDraft();
  /* v1.9.0: Đặt món tại quán — chi nhánh khoá theo QR, không đổi cửa hàng (silence-menu.js khai báo COSMO8_SILENCE_MENU). */
  var silence = window.COSMO8_SILENCE_MENU;
  if (silence) { if (!silence.storeId) return; draft = state.selectStore(silence.storeId); requestedStore = null; }
  if (requestedStore) {
    var targetStore = state.storeById(requestedStore);
    if (!targetStore || !targetStore.cafeEnabled || !targetStore.isOpen) {
      var unavailableParam = targetStore ? 'store=' + encodeURIComponent(targetStore.id) : 'requested=' + encodeURIComponent(requestedStore);
      window.location.replace('./cafe-stores.html?' + unavailableParam + '&unavailable=1');
      return;
    }
    if (draft.storeId && draft.storeId !== targetStore.id && draft.lines.length) {
      window.location.replace('./cafe-stores.html?store=' + encodeURIComponent(targetStore.id) + '&confirm-change=1');
      return;
    }
    draft = state.selectStore(targetStore.id);
  }
  if (!draft.storeId || !state.storeById(draft.storeId)) { window.location.replace('./cafe-stores.html'); return; }

  var store = state.storeById(draft.storeId);
  var menu = [];
  var activeCategory = 'all';
  var activeItem = null;
  var sheetQty = 1;
  var lastFocused = null;
  var menuEl = document.getElementById('cafeMenu');
  var emptyEl = document.getElementById('cafeMenuEmpty');
  var action = document.getElementById('cafeCartAction');
  var sheet = document.getElementById('modifierSheet');
  var backdrop = document.getElementById('modifierBackdrop');
  var closeButton = document.getElementById('modifierClose');
  var addButton = document.getElementById('modifierAdd');
  var modifierForm = document.getElementById('modifierForm');
  var variantSheet = document.getElementById('variantSheet');
  var variantProductId = null;
  var esc = ui.escapeHtml;
  var fmt = state.formatVnd;
  /* v2.2.0: ngoài giờ mở cửa hôm nay → báo ngay trên thực đơn (vẫn xem món, nhưng không đặt được cho tới giờ mở cửa). */
  if (!silence && menuEl) {
    var hoursSt = state.orderingStatus(store);
    if (!hoursSt.ok && !document.getElementById('menuHoursWarn')) menuEl.insertAdjacentHTML('beforebegin', '<div class="co-hours-warn c8-menu-hours" id="menuHoursWarn" role="status">' + ui.escapeHtml(hoursSt.reason) + '</div>');
  }

  var ICON_PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_MINUS = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';
  var ICON_TRASH = '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';

  /* ── Thẻ món ─────────────────────────────────────────────── */
  function itemMarkup(item) {
    var qty = state.productQty(item.id, draft);
    var controls;
    if (!item.available) {
      controls = '';
    } else if (qty > 0) {
      /* v2.4.3 — Figma 53:30709: món đã có trong giỏ hiện bộ đếm "− n +" (2 nút tròn viền), bớt về 0 thì bỏ khỏi giỏ. Thay nhãn "x1" cũ (mất nút bớt). */
      controls = '<div class="cafe-stepper cafe-item-stepper c8-ring-step" role="group" aria-label="Số lượng ' + esc(item.name) + '">' +
        '<button type="button" data-minus aria-label="' + (qty === 1 ? 'Xoá ' : 'Bớt một ') + esc(item.name) + '">' + ICON_MINUS + '</button>' +
        '<output aria-live="polite">' + qty + '</output>' +
        '<button type="button" data-plus aria-label="Thêm một ' + esc(item.name) + '">' + ICON_PLUS + '</button></div>';
    } else {
      controls = '<button type="button" class="cafe-item-add" data-plus aria-label="Thêm ' + esc(item.name) + '">' + ICON_PLUS + '</button>';
    }
    return '<article class="cafe-item' + (item.available ? '' : ' is-unavailable') + (qty > 0 ? ' is-in-cart' : '') + '" data-product-id="' + esc(item.id) + '" data-category="' + esc(item.category) + '">' +
      '<button type="button" class="cafe-item-main" data-open' + (item.available ? '' : ' disabled aria-disabled="true"') + '>' +
        '<span class="cafe-item-img ' + esc(item.tint) + (item.image ? ' has-img' : '') + '" aria-hidden="true">' + (item.image ? '<img src="' + esc(item.image) + '" alt="" loading="lazy">' : esc(item.emoji)) + (qty > 0 ? '<span class="cafe-item-badge">' + qty + '</span>' : '') + '</span>' +
        '<span class="cafe-item-info"><strong class="cafe-item-name">' + esc(item.name) + '</strong><span class="cafe-item-desc">' + esc(item.description) + '</span>' +
        '<span class="cafe-item-price">' + (item.available ? '<span class="cafe-item-from">Từ </span>' + fmt(item.price) : 'Tạm hết') + '</span></span>' +
      '</button>' +
      '<div class="cafe-item-controls">' + controls + '</div>' +
    '</article>';
  }
  /* v2.0.5 — Menu chia 3 nhóm theo thứ tự cố định: Smoothie → Inner Beauty → Wellness Tea (thứ tự món trong nhóm theo dữ liệu menu).
     Xem "Tất cả": thêm nhóm "Dành cho bạn" ở đầu = top 3 món khách này đặt nhiều nhất (không có lịch sử thì ẩn nhóm). */
  /* v2.5.0 — Figma 53:30709 (đặt nước): nhóm Inner Beauty → Smoothie → Trà; tab "Bán chạy" lọc món có cờ bestSeller.
     Figma 53:31390 (tại quán): Inner Beauty → Wellness Tea → Smoothie, danh sách liền không tiêu đề nhóm. */
  var SECTIONS = window.COSMO8_SILENCE_MENU
    ? [{ id: 'inner-beauty', title: 'Inner Beauty' }, { id: 'tea', title: 'Wellness Tea' }, { id: 'smoothie', title: 'Smoothie' }]
    : [{ id: 'inner-beauty', title: 'Inner Beauty' }, { id: 'smoothie', title: 'Smoothie' }, { id: 'tea', title: 'Trà' }];
  function byAvailability(list) {
    /* Món còn phục vụ lên trước, món tạm hết xuống cuối nhóm (giữ nguyên thứ tự còn lại). */
    return list.map(function (item, i) { return { item: item, i: i }; }).sort(function (a, b) { return (b.item.available ? 1 : 0) - (a.item.available ? 1 : 0) || a.i - b.i; }).map(function (x) { return x.item; });
  }
  function sectionMarkup(id, title, sub, items) {
    if (!items.length) return '';
    return '<h2 class="cafe-menu-section" data-menu-section="' + esc(id) + '"><span>' + esc(title) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h2>' + items.map(itemMarkup).join('');
  }
  function renderMenu() {
    draft = state.getDraft();
    var html = '', count = 0;
    if (activeCategory === 'all') {
      var top = (state.topDrinks ? state.topDrinks(3) : []).map(function (id) { return menu.find(function (m) { return m.id === id; }); }).filter(Boolean);
      html += sectionMarkup('for-you', 'Dành cho bạn', 'Món bạn đặt nhiều nhất', top);
    }
    if (activeCategory === 'best') {
      var best = byAvailability(menu.filter(function (item) { return item.bestSeller; }));
      count += best.length; html += best.map(itemMarkup).join('');
    }
    SECTIONS.forEach(function (sec) {
      if (activeCategory !== 'all' && activeCategory !== sec.id) return;
      var items = byAvailability(menu.filter(function (item) { return item.category === sec.id; }));
      count += items.length;
      html += activeCategory === 'all' ? sectionMarkup(sec.id, sec.title, '', items) : items.map(itemMarkup).join('');
    });
    menuEl.innerHTML = html;
    emptyEl.hidden = count !== 0;
    if (firstRenderDone) menuEl.classList.add('no-anim');
    firstRenderDone = true;
  }
  var firstRenderDone = false;
  var lastCount = null;
  function refreshCart() {
    draft = state.getDraft();
    var summary = state.cartSummary(draft);
    action.hidden = summary.count === 0;
    document.getElementById('cafeCartCount').textContent = summary.count;
    if (lastCount !== null && lastCount !== summary.count && window.appFx) window.appFx.bump(document.getElementById('cafeCartCount'));
    lastCount = summary.count;
    document.getElementById('cafeCartTotal').textContent = fmt(summary.total);
  }
  function refreshAll() { renderMenu(); refreshCart(); if (variantSheet.classList.contains('is-open')) renderVariants(); }

  menuEl.addEventListener('click', function (event) {
    var card = event.target.closest('[data-product-id]');
    if (!card) return;
    var productId = card.getAttribute('data-product-id');
    var item = menu.find(function (m) { return m.id === productId; });
    if (!item || !item.available) return;
    if (event.target.closest('[data-plus]') || event.target.closest('[data-open]')) {
      openModifier(productId, event.target.closest('button'));
    } else if (event.target.closest('[data-minus]')) {
      decrementProduct(productId);
    }
  });

  /* ── Giảm số lượng ───────────────────────────────────────── */
  function askRemove(line) {
    var item = state.itemById(line.productId);
    var detail = state.modifierSummary(line);
    return ui.confirm({
      title: 'Xoá món khỏi giỏ hàng?',
      text: 'Bạn có chắc muốn xoá "' + item.name + (detail ? ' (' + detail + ')' : '') + '" khỏi giỏ hàng không?',
      confirmLabel: 'Xoá món',
      cancelLabel: 'Giữ lại'
    }).then(function (yes) {
      if (yes) {
        state.removeLine(line.lineId);
        if (window.appToast) window.appToast.info('Đã xoá ' + item.name + ' khỏi giỏ hàng');
      }
      refreshAll();
      return yes;
    });
  }
  function changeLine(line, delta) {
    if (delta < 0 && line.qty <= 1) return askRemove(line);
    state.updateLineQty(line.lineId, line.qty + delta);
    refreshAll();
    return Promise.resolve(true);
  }
  function decrementProduct(productId) {
    var lines = state.linesForProduct(productId);
    if (!lines.length) return;
    if (lines.length === 1) { changeLine(lines[0], -1); return; }
    openVariants(productId);
  }

  /* ── Sheet danh sách dòng tuỳ chọn của cùng một món ──────── */
  function renderVariants() {
    var lines = state.linesForProduct(variantProductId);
    if (!lines.length) { ui.closeSheet(variantSheet); return; }
    var item = state.itemById(variantProductId);
    document.getElementById('variantTitle').textContent = item.name + ' trong giỏ';
    document.getElementById('variantList').innerHTML = lines.map(function (line) {
      var detail = state.modifierSummary(line) || 'Tiêu chuẩn';
      if (line.note) detail += ' · Ghi chú: ' + line.note;
      return '<div class="cafe-variant-row" data-line-id="' + esc(line.lineId) + '"><div class="cafe-variant-copy"><strong>' + esc(detail) + '</strong><span>' + fmt(state.lineUnitPrice(line)) + ' / phần</span></div>' +
        '<div class="cafe-stepper"><button type="button" data-variant-minus aria-label="Giảm">' + (line.qty === 1 ? ICON_TRASH : ICON_MINUS) + '</button><output>' + line.qty + '</output><button type="button" data-variant-plus aria-label="Tăng">' + ICON_PLUS + '</button></div></div>';
    }).join('');
  }
  function openVariants(productId) {
    variantProductId = productId;
    renderVariants();
    ui.openSheet(variantSheet);
  }
  document.getElementById('variantList').addEventListener('click', function (event) {
    var row = event.target.closest('[data-line-id]');
    if (!row) return;
    var line = state.getDraft().lines.find(function (l) { return l.lineId === row.getAttribute('data-line-id'); });
    if (!line) return;
    if (event.target.closest('[data-variant-minus]')) changeLine(line, -1);
    if (event.target.closest('[data-variant-plus]')) changeLine(line, 1);
  });
  document.getElementById('variantClose').addEventListener('click', function () { ui.closeSheet(variantSheet); });
  document.getElementById('variantAddNew').addEventListener('click', function () {
    var pid = variantProductId;
    ui.closeSheet(variantSheet);
    window.setTimeout(function () { openModifier(pid, null); }, 180);
  });

  /* ── Sheet tuỳ chọn món ──────────────────────────────────── */
  function lastSelectionsFor(item) {
    /* Gợi ý sẵn tuỳ chọn của lần thêm gần nhất (nếu có), khách vẫn đổi được. */
    var lines = state.linesForProduct(item.id).slice().sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
    if (lines.length) return JSON.parse(JSON.stringify(lines[0].modifiers || {}));
    var selected = {};
    item.modifiers.forEach(function (groupId) {
      var group = state.groupById(groupId);
      selected[groupId] = group && group.type === 'single' && group.options.length ? [group.options[0].id] : [];
    });
    return selected;
  }
  function groupMarkup(group, selected) {
    var inputType = group.type === 'multiple' ? 'checkbox' : 'radio';
    var current = selected[group.id] || [];
    if (group.type === 'single' && !current.length) current = [group.options[0].id];
    return '<fieldset class="cafe-modifier-group" data-modifier-group="' + esc(group.id) + '"' + (state.groupVisible(group, selected) ? '' : ' hidden') + '><legend>' + esc(group.name) + (group.required ? '<span class="cafe-modifier-required">Bắt buộc</span>' : '<span class="cafe-modifier-required">' + (group.type === 'multiple' ? 'Chọn nhiều' : 'Tuỳ chọn') + '</span>') + '</legend><div class="cafe-modifier-options">' + group.options.map(function (option) {
      var checked = current.indexOf(option.id) !== -1;
      return '<label class="cafe-modifier-option"><input type="' + inputType + '" name="modifier-' + esc(group.id) + '" value="' + esc(option.id) + '"' + (checked ? ' checked' : '') + '><span class="cafe-modifier-option-label">' + esc(option.name) + '</span>' + (option.price ? '<span class="cafe-modifier-option-price">+' + fmt(option.price) + '</span>' : '') + '</label>';
    }).join('') + '</div></fieldset>';
  }
  function readSelections() {
    var selected = {};
    Array.prototype.slice.call(document.querySelectorAll('[data-modifier-group]')).forEach(function (fieldset) {
      selected[fieldset.dataset.modifierGroup] = Array.prototype.slice.call(fieldset.querySelectorAll('input:checked')).map(function (input) { return input.value; });
    });
    /* Ẩn/hiện nhóm phụ thuộc (vd. Lượng đá khi chọn Nóng). */
    Array.prototype.slice.call(document.querySelectorAll('[data-modifier-group]')).forEach(function (fieldset) {
      var group = state.groupById(fieldset.dataset.modifierGroup);
      var visible = state.groupVisible(group, selected);
      fieldset.hidden = !visible;
      if (!visible) delete selected[group.id];
    });
    return selected;
  }
  function refreshAddPrice() {
    if (!activeItem) return;
    var unit = state.lineUnitPrice({ productId: activeItem.id, modifiers: readSelections() });
    document.getElementById('modifierQty').textContent = sheetQty;
    document.getElementById('modifierQtyMinus').disabled = sheetQty <= 1;
    addButton.textContent = 'Thêm · ' + fmt(unit * sheetQty); /* Figma 53:30814 */
  }
  function openModifier(productId, trigger) {
    activeItem = state.itemById(productId); if (!activeItem) return;
    lastFocused = trigger;
    sheetQty = 1;
    var selected = lastSelectionsFor(activeItem);
    var inCart = state.productQty(activeItem.id);
    document.getElementById('modifierEmoji').className = 'cafe-modifier-emoji ' + activeItem.tint;
    var me = document.getElementById('modifierEmoji');
    if (activeItem.image) { me.classList.add('has-img'); me.innerHTML = '<img src="' + esc(activeItem.image) + '" alt="">'; } else me.textContent = activeItem.emoji;
    document.getElementById('modifierProduct').textContent = activeItem.name;
    /* v2.1.0 — Figma "Tuỳ chọn món": mô tả ngắn dưới tên, giá gốc đậm. */
    document.getElementById('modifierBase').innerHTML = '<span class="c8-mod-desc">' + esc(activeItem.description || '') + '</span><strong class="c8-mod-price">' + fmt(activeItem.price) + '</strong>' + (inCart ? ' <span class="cafe-modifier-incart">Đã có ' + inCart + ' trong giỏ</span>' : '');
    document.getElementById('modifierGroups').innerHTML = activeItem.modifiers.length
      ? activeItem.modifiers.map(function (groupId) { return groupMarkup(state.groupById(groupId), selected); }).join('')
      : '<p class="cafe-variant-hint">Món này không có tuỳ chọn thêm.</p>';
    document.getElementById('modifierNote').value = '';
    refreshAddPrice();
    sheet.removeAttribute('inert');
    sheet.classList.add('is-open');
    backdrop.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    sheet.querySelector('.sheet-body').scrollTop = 0;
    window.requestAnimationFrame(function () { closeButton.focus({ preventScroll: true }); });
  }
  function closeModifier(afterClose) {
    if (!sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.setAttribute('inert', '');
    window.setTimeout(function () {
      if (lastFocused && document.contains(lastFocused)) lastFocused.focus({ preventScroll: true });
      if (typeof afterClose === 'function') afterClose();
    }, 240);
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && sheet.classList.contains('is-open')) { event.preventDefault(); closeModifier(); }
  });

  var smName = document.getElementById('cafeMenuStoreName'), smMeta = document.getElementById('cafeMenuStoreMeta');
  if (smName) smName.textContent = store.name;
  /* v2.1.0 — Figma: thanh chi nhánh trên đầu thực đơn: "Đặt & lấy ngay · sẵn sàng sau 10–15 phút" */
  if (smMeta) smMeta.textContent = document.querySelector('.c8-store-bar') ? 'Đặt & lấy ngay · sẵn sàng sau ' + store.eta : store.address + ' · ' + store.eta;
  var bannerIcon = document.querySelector('.cafe-store-banner .cafe-store-icon');
  if (bannerIcon) bannerIcon.className = 'cafe-store-icon ' + store.tint;
  if (bannerIcon) setTimeout(function () { if (window.cosmoStoreAvatarHtml) { var h = window.cosmoStoreAvatarHtml(store.id || store.name); if (h) { bannerIcon.innerHTML = h; bannerIcon.classList.add('has-avatar'); } } }, 0);
  Array.prototype.slice.call(document.querySelectorAll('[data-cafe-cat]')).forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeCategory = chip.dataset.cafeCat;
      document.querySelectorAll('[data-cafe-cat]').forEach(function (entry) { var on = entry === chip; entry.classList.toggle('active', on); entry.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      renderMenu();
    });
  });
  modifierForm.addEventListener('change', refreshAddPrice);
  document.getElementById('modifierQtyMinus').addEventListener('click', function () { if (sheetQty > 1) { sheetQty -= 1; refreshAddPrice(); } });
  document.getElementById('modifierQtyPlus').addEventListener('click', function () { if (sheetQty < 20) { sheetQty += 1; refreshAddPrice(); } });
  closeButton.addEventListener('click', function () { closeModifier(); });
  backdrop.addEventListener('click', function () { closeModifier(); });
  addButton.addEventListener('click', function () {
    if (!activeItem) return;
    var addedName = activeItem.name;
    var qty = sheetQty;
    try {
      state.addLine(activeItem.id, readSelections(), document.getElementById('modifierNote').value, qty);
    } catch (error) {
      if (window.appToast) window.appToast.error(error.message);
      return;
    }
    refreshAll();
    closeModifier(function () { if (window.appToast) window.appToast.success('Đã thêm ' + (qty > 1 ? qty + ' × ' : '') + addedName + ' vào giỏ'); });
  });
  window.cafeOrderService.getMenu(store.id).then(function (items) { menu = items; refreshAll(); });
})();
