  (function () {
    var search = document.getElementById('storeSearch');
    var cards = Array.prototype.slice.call(document.querySelectorAll('#storesGrid .fav-card'));
    var empty = document.getElementById('storesEmpty');

    function normalize(value) {
      return (value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function applyFilter() {
      var query = normalize(search ? search.value : '');
      var shown = 0;
      cards.forEach(function (card) {
        /* Search matches the store NAME only — address and district are not
           searchable (PM 2026-09-12). */
        var nameEl = card.querySelector('.fav-card-name');
        var text = normalize(nameEl ? nameEl.textContent : '');
        var visible = !query || text.indexOf(query) !== -1;
        card.hidden = !visible;
        if (visible) shown += 1;
      });
      if (empty) empty.classList.toggle('is-visible', shown === 0);
    }

    if (search) search.addEventListener('input', applyFilter);

    /* Favourited stores stay on top — reorder whenever a heart flips. */
    function sortFavoritesFirst() {
      var grid = document.getElementById('storesGrid');
      if (!grid) return;
      cards
        .filter(function (card) {
          var heart = card.querySelector('.fav-heart');
          return heart && heart.getAttribute('aria-pressed') === 'true';
        })
        .reverse()
        .forEach(function (card) { grid.insertBefore(card, grid.firstChild); });
    }

    /* Heart toggle — tap to add/remove from favorites (same as Favorite list) */
    Array.prototype.slice.call(document.querySelectorAll('.fav-heart')).forEach(function (heart) {
      heart.addEventListener('click', function (event) {
        event.stopPropagation();
        var off = heart.classList.toggle('is-off');
        heart.setAttribute('aria-pressed', off ? 'false' : 'true');
        sortFavoritesFirst();
      });
    });

    /* Store cards open the canonical detail route; the heart remains an
       independent action and stops propagation above. */
    cards.forEach(function (card) {
      function openDetail() {
        var name = card.querySelector('.fav-card-name');
        var store = window.COSMO8_STORES.find(name ? name.textContent : card.dataset.store);
        if (store) window.location.href = './store-detail.html?store=' + encodeURIComponent(store.id);
      }
      card.addEventListener('click', openDetail);
      card.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDetail();
        }
      });
    });

    sortFavoritesFirst();
    applyFilter();
  })();
