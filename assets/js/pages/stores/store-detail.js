(function () {
  var params = new URLSearchParams(location.search);
  var store = window.COSMO8_STORES.byId(params.get('store'));
  if (!store) { window.location.replace('./stores.html?invalid-store=1'); return; }
  var favorite = document.getElementById('storeDetailFavorite');
  var cafeAction = document.getElementById('storeCafeAction');
  var cafeStore = window.COSMO8_CAFE_DATA.stores.find(function (entry) { return entry.id === store.id; });

  document.title = 'COSMO8 · ' + store.name;
  document.getElementById('storeDetailName').textContent = store.name;
  document.getElementById('storeDetailDistance').textContent = store.distance + ' away';
  document.getElementById('storeDetailAddress').textContent = store.address;
  document.getElementById('storeDetailHours').textContent = store.hours;
  document.getElementById('storeDetailPhone').textContent = store.phone;
  document.getElementById('storeDirections').href = store.directions;
  document.getElementById('storeCall').href = 'tel:' + store.phone.replace(/\s+/g, '');
  document.getElementById('storeCafeFloor').hidden = !cafeStore;
  cafeAction.hidden = !cafeStore;
  if (cafeStore && cafeStore.isOpen) {
    cafeAction.href = '../cafe/order-cafe.html?store=' + encodeURIComponent(store.id);
  } else if (cafeStore) {
    cafeAction.textContent = 'Cafe currently closed';
    cafeAction.removeAttribute('href');
    cafeAction.setAttribute('aria-disabled', 'true');
    cafeAction.tabIndex = -1;
  }

  favorite.addEventListener('click', function () {
    var active = favorite.classList.toggle('is-on');
    favorite.setAttribute('aria-pressed', active ? 'true' : 'false');
    favorite.setAttribute('aria-label', active ? 'Remove saved store' : 'Save store');
    if (window.appToast) window.appToast.info(active ? 'Store saved' : 'Store removed');
  });
})();
