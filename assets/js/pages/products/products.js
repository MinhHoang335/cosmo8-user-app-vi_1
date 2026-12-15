  (function () {
    var search = document.getElementById('productSearch');
    var sheet = document.getElementById('catalogFilterSheet');
    var sheetBackdrop = document.getElementById('catalogSheetBackdrop');
    var sheetTitle = document.getElementById('catalogSheetTitle');
    var sheetClose = document.getElementById('catalogSheetClose');
    var sheetDone = document.getElementById('catalogSheetDone');
    var filterTrigger = document.getElementById('catalogFilterTrigger');
    var filterCount = document.getElementById('catalogFilterCount');
    var clearFilters = document.getElementById('clearCatalogFilters');
    var sheetActions = document.getElementById('catalogSheetActions');
    /* v1.8 — đồng bộ thẻ sản phẩm tĩnh với catalog Figma (cosmo8.co): tên, thương hiệu, danh mục, ảnh; bộ lọc thương hiệu dựng lại từ dữ liệu. */
    (function syncCatalog() {
      var P = window.COSMO8_PRODUCTS; if (!P) return;
      var slug = function (v) { return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); };
      var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
      Array.prototype.forEach.call(document.querySelectorAll('[data-product-card]'), function (card) {
        var b = card.querySelector('.catalog-product-brand'), n = card.querySelector('.catalog-product-name');
        var p = b && n && P.find(b.textContent.trim() + ' ' + n.textContent.trim()); if (!p) return;
        b.textContent = p.brand; n.textContent = p.name; card.dataset.brand = slug(p.brand); card.dataset.category = p.category || card.dataset.category;
        card.dataset.keywords = (card.dataset.keywords || '') + ' ' + p.brand + ' ' + p.name;
        var v = card.querySelector('.catalog-product-visual');
        if (v && p.image) { v.classList.add('has-img'); v.innerHTML = '<img src="' + esc(p.image) + '" alt="" loading="lazy">'; }
      });
      var host = document.getElementById('brandSheetOptions');
      if (host) {
        var seen = {}, brands = P.all().map(function (p) { return p.brand; }).filter(function (x) { if (seen[x]) return false; seen[x] = 1; return true; }).sort(function (a, c) { return a.localeCompare(c); });
        host.innerHTML = brands.map(function (x) { return '<button class="catalog-filter-option" type="button" data-brand-filter="' + slug(x) + '" data-filter-label="' + esc(x) + '" aria-pressed="false"><span>' + esc(x) + '</span><span class="catalog-option-check"></span></button>'; }).join('');
      }
    })();
    var brandFilters = Array.prototype.slice.call(document.querySelectorAll('[data-brand-filter]'));
    var filterGroups = Array.prototype.slice.call(document.querySelectorAll('[data-filter-group]'));
    var filterHeads = Array.prototype.slice.call(document.querySelectorAll('.catalog-filter-group-head'));
    var filterChipRows = Array.prototype.slice.call(document.querySelectorAll('[data-filter-chips]'));
    var groupClearButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter-clear-group]'));
    var groupSearches = Array.prototype.slice.call(document.querySelectorAll('[data-filter-search]'));
    var categories = Array.prototype.slice.call(document.querySelectorAll('.category-item[data-category]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-product-card]'));
    var empty = document.getElementById('catalogEmpty');
    var activeCategory = 'all';
    var activeBrands = [];
    var draftBrands = [];

    function normalize(value) {
      return (value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function productSnapshot(card) {
      var brand = card.querySelector('.catalog-product-brand').textContent.trim();
      var name = card.querySelector('.catalog-product-name').textContent.trim();
      var canonical = window.COSMO8_PRODUCTS && window.COSMO8_PRODUCTS.find(brand + ' ' + name);
      if (canonical) return canonical;
      var id = normalize(brand + '-' + name).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      return {
        id: id,
        brand: brand,
        name: name,
        price: card.querySelector('.catalog-product-price').textContent.trim(),
        category: card.dataset.category || ''
      };
    }

    function labelFor(filter) {
      return filter.dataset.filterLabel || filter.textContent.trim();
    }

    function valueFor(filter, datasetKey) {
      return filter.dataset[datasetKey] || 'all';
    }

    function contains(list, value) {
      return list.indexOf(value) !== -1;
    }

    function toggleValue(list, value) {
      var next = list.slice();
      var index = next.indexOf(value);
      if (index === -1) {
        next.push(value);
      } else {
        next.splice(index, 1);
      }
      return next;
    }

    function sameValues(left, right) {
      if (left.length !== right.length) return false;
      return left.every(function (value) {
        return contains(right, value);
      });
    }

    function syncFilterButtons(filters, datasetKey, activeValues) {
      filters.forEach(function (item) {
        var value = valueFor(item, datasetKey);
        var selected = contains(activeValues, value);
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-pressed', selected ? 'true' : 'false');
      });
    }

    function selectedLabels(filters, datasetKey, activeValues) {
      return activeValues.map(function (value) {
        var selected = filters.find(function (item) {
          return valueFor(item, datasetKey) === value;
        });
        return selected ? labelFor(selected) : '';
      }).filter(Boolean);
    }

    function groupConfig() {
      return {
        filters: brandFilters,
        datasetKey: 'brandFilter',
        values: draftBrands
      };
    }

    function syncDraftFromActive() {
      draftBrands = activeBrands.slice();
      syncFilterButtons(brandFilters, 'brandFilter', draftBrands);
    }

    function hasDraftChanges() {
      return !sameValues(draftBrands, activeBrands);
    }

    function resetGroupScroll(group) {
      var section = document.querySelector('[data-filter-group="' + group + '"]');
      var scroller = section ? section.querySelector('.catalog-option-grid-brand') : null;
      if (scroller) scroller.scrollTop = 0;
    }

    function setGroupOpen(group, open) {
      if (open) {
        filterGroups.forEach(function (otherSection) {
          var otherGroup = otherSection.dataset.filterGroup;
          var otherPanel = document.getElementById(otherGroup + 'FilterPanel');
          var otherTitle = document.querySelector('.catalog-filter-group-title[data-filter-toggle="' + otherGroup + '"]');
          if (otherGroup === group) return;
          otherSection.classList.remove('is-open');
          if (otherPanel) otherPanel.hidden = true;
          if (otherTitle) otherTitle.setAttribute('aria-expanded', 'false');
          updateGroupChrome(otherGroup);
        });
      }

      var section = document.querySelector('[data-filter-group="' + group + '"]');
      var panel = document.getElementById(group + 'FilterPanel');
      var title = document.querySelector('.catalog-filter-group-title[data-filter-toggle="' + group + '"]');
      if (section) section.classList.toggle('is-open', open);
      if (panel) panel.hidden = !open;
      if (title) title.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) resetGroupScroll(group);
      updateGroupChrome(group);
    }

    function updateGroupChrome(group) {
      var config = groupConfig(group);
      var labels = selectedLabels(config.filters, config.datasetKey, config.values);
      var section = document.querySelector('[data-filter-group="' + group + '"]');
      var isOpen = section && section.classList.contains('is-open');
      var countPill = document.querySelector('[data-filter-clear-group="' + group + '"]');
      var countValue = document.querySelector('[data-filter-count-value="' + group + '"]');
      var chipRow = document.querySelector('[data-filter-chips="' + group + '"]');

      if (countPill) countPill.hidden = labels.length === 0;
      if (countValue) countValue.textContent = String(labels.length);
      if (chipRow) {
        chipRow.hidden = labels.length === 0 || isOpen;
        chipRow.textContent = '';
        labels.forEach(function (label) {
          var chip = document.createElement('span');
          chip.textContent = label;
          chipRow.appendChild(chip);
        });
      }
    }

    function updateFilterChrome() {
      var activeCount = activeBrands.length + (window.productExtraActiveCount ? window.productExtraActiveCount() : 0);
      var draftCount = draftBrands.length;
      var hasActiveFilters = activeCount > 0;
      var showSheetActions = draftCount > 0 || hasDraftChanges();
      if (filterTrigger) filterTrigger.classList.toggle('is-active', hasActiveFilters);
      if (filterCount) {
        filterCount.hidden = !hasActiveFilters;
        filterCount.textContent = String(activeCount);
      }
      /* v1.1.0: "Xóa tất cả" chỉ sáng khi đang có bộ lọc (đã áp dụng hoặc đang chọn trong sheet). */
      var extraDraft = window.productExtraDraftCount ? window.productExtraDraftCount() : 0;
      var canClear = hasActiveFilters || draftCount > 0 || extraDraft > 0;
      if (clearFilters) {
        clearFilters.hidden = false;
        clearFilters.disabled = !canClear;
        clearFilters.classList.toggle('is-ready', canClear);
        clearFilters.setAttribute('aria-disabled', String(!canClear));
      }
      if (sheetActions) sheetActions.hidden = false;
      if (window.productExtraRefreshCount) window.productExtraRefreshCount();
      updateGroupChrome('brand');
    }

    function applyFilter() {
      var query = normalize(search ? search.value : '');
      var shown = 0;

      cards.forEach(function (card) {
        var categoryMatch = activeCategory === 'all' ||
          (activeCategory === 'new' && card.dataset.new === 'true') ||
          card.dataset.category === activeCategory;
        var brandMatch = activeBrands.length === 0 || contains(activeBrands, card.dataset.brand);
        var text = normalize(card.dataset.keywords + ' ' + card.textContent);
        var searchMatch = !query || text.indexOf(query) !== -1;
        var extraMatch = window.productExtraFilter ? window.productExtraFilter(card) : true;
        var visible = categoryMatch && brandMatch && searchMatch && extraMatch;
        card.hidden = !visible;
        if (visible) shown += 1;
      });

      if (window.productExtraSort) window.productExtraSort(cards);
      if (empty) empty.classList.toggle('is-visible', shown === 0);
      /* v2.0.5 — nhóm "Dành cho bạn" chỉ hiện khi đang xem Tất cả, không lọc / tìm kiếm. */
      if (window.productForYouSync) window.productForYouSync(activeCategory === 'all' && shown === cards.length);
      updateFilterChrome();
    }
    window.reapplyProductFilters = applyFilter;
    /* Đếm kết quả trong sheet lọc: tính cả danh mục, tìm kiếm và thương hiệu đang chọn (nháp). */
    window.productDraftBaseMatch = function (card) {
      var query = normalize(search ? search.value : '');
      var categoryMatch = activeCategory === 'all' ||
        (activeCategory === 'new' && card.dataset.new === 'true') ||
        card.dataset.category === activeCategory;
      var brandMatch = draftBrands.length === 0 || contains(draftBrands, card.dataset.brand);
      var searchMatch = !query || normalize(card.dataset.keywords + ' ' + card.textContent).indexOf(query) !== -1;
      return categoryMatch && brandMatch && searchMatch;
    };
    window.productFilterChrome = updateFilterChrome;

    function filterSheetOptions() {
      filterGroups.forEach(function (section) {
        var group = section.dataset.filterGroup;
        var groupSearch = document.querySelector('[data-filter-search="' + group + '"]');
        var groupQuery = normalize(groupSearch ? groupSearch.value : '');
        var config = groupConfig(group);

        config.filters.forEach(function (option) {
          var text = normalize(option.textContent + ' ' + labelFor(option));
          var visible = !groupQuery || text.indexOf(groupQuery) !== -1;
          option.hidden = !visible;
        });

        section.hidden = false;
      });
    }

    function openSheet() {
      if (!sheet || !sheetBackdrop) return;
      if (sheetTitle) sheetTitle.textContent = 'Filters';
      syncDraftFromActive();
      if (window.productExtraSyncDraft) window.productExtraSyncDraft();
      groupSearches.forEach(function (input) {
        input.value = '';
      });
      filterSheetOptions();
      filterGroups.forEach(function (section) {
        resetGroupScroll(section.dataset.filterGroup);
      });

      sheet.classList.add('is-open');
      sheetBackdrop.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      if (filterTrigger) filterTrigger.setAttribute('aria-expanded', 'true');
      setGroupOpen('brand', false);   /* v2.4.0 — Figma: nhóm Thương hiệu thu gọn khi mở bộ lọc */
      updateFilterChrome();
    }

    function closeSheet(keepDraft) {
      if (!sheet || !sheetBackdrop) return;
      sheet.classList.remove('is-open');
      sheetBackdrop.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      if (filterTrigger) filterTrigger.setAttribute('aria-expanded', 'false');
      if (!keepDraft) {
        syncDraftFromActive();
        updateFilterChrome();
      }
    }

    function applyDraftFilters() {
      activeBrands = draftBrands.slice();
      if (window.productExtraCommit) window.productExtraCommit();
      applyFilter();
      closeSheet(true);
    }

    categories.forEach(function (category) {
      category.addEventListener('click', function () {
        activeCategory = category.dataset.category || 'all';
        categories.forEach(function (item) {
          var selected = item === category;
          item.classList.toggle('active', selected);
          item.setAttribute('aria-selected', selected ? 'true' : 'false');
        });
        applyFilter();
      });
    });

    if (search) search.addEventListener('input', function () {
      /* Typing searches the whole catalog — release a preselected category
         (arriving via ?category= in the URL) so matches aren't hidden. */
      if (search.value && activeCategory !== 'all') {
        activeCategory = 'all';
        categories.forEach(function (item) {
          var selected = (item.dataset.category || 'all') === 'all';
          item.classList.toggle('active', selected);
          item.setAttribute('aria-selected', selected ? 'true' : 'false');
        });
      }
      applyFilter();
    });

    if (filterTrigger) filterTrigger.addEventListener('click', openSheet);

    if (sheetBackdrop) sheetBackdrop.addEventListener('click', function () {
      closeSheet();
    });
    if (sheetClose) sheetClose.addEventListener('click', function () {
      closeSheet();
    });
    if (sheetDone) sheetDone.addEventListener('click', applyDraftFilters);
    groupSearches.forEach(function (input) {
      input.addEventListener('input', function () {
        filterSheetOptions();
        resetGroupScroll(input.dataset.filterSearch);
      });
    });
    filterHeads.forEach(function (head) {
      head.addEventListener('click', function () {
        var section = head.closest('[data-filter-group]');
        if (!section) return;
        var group = section.dataset.filterGroup;
        setGroupOpen(group, !(section && section.classList.contains('is-open')));
      });
    });
    filterChipRows.forEach(function (row) {
      row.addEventListener('click', function () {
        var section = row.closest('[data-filter-group]');
        if (!section) return;
        setGroupOpen(section.dataset.filterGroup, true);
      });
    });
    groupClearButtons.forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        draftBrands = [];
        syncFilterButtons(brandFilters, 'brandFilter', draftBrands);
        updateFilterChrome();
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeSheet();
    });

    brandFilters.forEach(function (filter) {
      filter.addEventListener('click', function () {
        draftBrands = toggleValue(draftBrands, valueFor(filter, 'brandFilter'));
        syncFilterButtons(brandFilters, 'brandFilter', draftBrands);
        updateFilterChrome();
      });
    });

    if (clearFilters) {
      clearFilters.addEventListener('click', function () {
        if (clearFilters.disabled) return;
        draftBrands = [];
        activeBrands = [];
        syncFilterButtons(brandFilters, 'brandFilter', draftBrands);
        if (window.productExtraReset) window.productExtraReset();
        if (window.productExtraCommit) window.productExtraCommit();
        applyFilter();
        if (window.appToast) window.appToast.info('Đã xóa tất cả bộ lọc');
      });
    }

    // Tap a product card → open its detail page (entry point for product detail / QR-scan target)
    cards.forEach(function (card) {
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      function open() {
        var product = productSnapshot(card);
        try { sessionStorage.setItem('cosmo8-selected-product', JSON.stringify(product)); } catch (err) {}
        window.location.href = './product-detail.html?product=' + encodeURIComponent(product.id);
      }
      card.addEventListener('click', open);
      card.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      });
    });

    // Preselect a category from the URL (?category=…). ⚠️ Home ⛔ không còn phát ra
    // `?category=new` từ 2026-09-15 (rail "New arrivals" đã thành banner) — giữ lối
    // vào này cho deep-link và cho các màn khác.
    (function () {
      var wanted = new URLSearchParams(window.location.search).get('category');
      if (!wanted) return;
      var target = categories.filter(function (c) { return c.dataset.category === wanted; })[0];
      if (!target) return;
      activeCategory = wanted;
      categories.forEach(function (item) {
        var selected = item === target;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
      });
      if (typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    })();

    applyFilter();
  })();
