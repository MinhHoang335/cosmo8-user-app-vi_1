  (function () {
    /* Tab switch — same behavior as Promotions */
    var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-fav-mode]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.fav-panel'));
    /* v1.9.2: ?mode=products mở thẳng tab Sản phẩm yêu thích. */
    var activeMode = /[?&]mode=products/.test(location.search) ? 'products' : 'stores';

    function syncPanels() {
      modeButtons.forEach(function (button) {
        var active = button.dataset.favMode === activeMode;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach(function (panel) {
        panel.classList.toggle('is-active', panel.dataset.favPanel === activeMode);
      });
    }

    syncPanels();
    modeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        activeMode = button.dataset.favMode;
        syncPanels();
      });
    });

    /* Heart toggle — tap to add/remove from favorites */
    Array.prototype.slice.call(document.querySelectorAll('.fav-heart')).forEach(function (heart) {
      heart.addEventListener('click', function (event) {
        event.stopPropagation();
        var off = heart.classList.toggle('is-off');
        heart.setAttribute('aria-pressed', off ? 'false' : 'true');
      });
    });

    /* Product cards open the product page (hearts stop propagation above). */
    Array.prototype.slice.call(document.querySelectorAll('[data-fav-panel="products"] .fav-card'))
      .forEach(function (card) {
        function open() {
          var brand = card.querySelector('.fav-card-brand').textContent.trim();
          var name = card.querySelector('.fav-card-name').textContent.trim();
          var canonical = window.COSMO8_PRODUCTS.find(brand + ' ' + name);
          if (canonical) {
            try { sessionStorage.setItem('cosmo8-selected-product', JSON.stringify(canonical)); } catch (err) {}
            window.location.href = '../products/product-detail.html?product=' + encodeURIComponent(canonical.id);
            return;
          }
          var id = (brand + '-' + name).toLowerCase().normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
          var product = {
            id: id,
            brand: brand,
            name: name,
            price: card.querySelector('.fav-card-price').textContent.trim(),
            category: ''
          };
          try { sessionStorage.setItem('cosmo8-selected-product', JSON.stringify(product)); } catch (err) {}
          window.location.href = '../products/product-detail.html?product=' + encodeURIComponent(id);
        }
        card.addEventListener('click', open);
        card.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
        });
      });

    /* Favorite stores and the full Stores page share one detail route/data
       source so opening the same entity never produces different content. */
    Array.prototype.slice.call(document.querySelectorAll('[data-fav-panel="stores"] .fav-card'))
      .forEach(function (card) {
        function openStore() {
          var name = card.querySelector('.fav-card-name');
          var store = window.COSMO8_STORES.find(name ? name.textContent : '');
          if (store) window.location.href = '../stores/store-detail.html?store=' + encodeURIComponent(store.id);
        }
        card.addEventListener('click', openStore);
        card.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openStore();
          }
        });
      });

    /* A tab with nothing saved hides its grid and shows the + sheet instead.
       ?empty=1 forces both tabs empty so the state can be reviewed without
       clearing the demo data (PM 2026-09-12). */
    var forceEmpty = new URLSearchParams(window.location.search).get('empty') === '1';

    function syncEmpty() {
      panels.forEach(function (panel) {
        var grid = panel.querySelector('.fav-grid');
        var empty = panel.querySelector('[data-fav-empty]');
        if (!grid || !empty) return;
        var count = forceEmpty ? 0 : grid.querySelectorAll('.fav-card').length;
        grid.hidden = count === 0;
        empty.hidden = count !== 0;
      });
    }

    syncPanels();
    syncEmpty();
  })();
