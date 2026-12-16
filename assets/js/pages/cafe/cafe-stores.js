/* Chọn cửa hàng đặt nước.
   - Xin quyền vị trí → sắp xếp theo khoảng cách, tự chọn chi nhánh đang mở gần nhất (khách vẫn đổi được).
   - Đổi cửa hàng vẫn giữ giỏ; món không có ở chi nhánh này → hỏi xác nhận rồi bỏ món đó. */
(function () {
  var state = window.cafeOrderState;
  var ui = window.cafeUi;
  var search = document.getElementById('cafeStoreSearch');
  var list = document.getElementById('cafeStoreList');
  var empty = document.getElementById('cafeStoreEmpty');
  var locCard = document.getElementById('locCard');
  var continueButton = document.getElementById('cafeStoreContinue');
  var note = document.getElementById('cafeStoreNote');
  var params = new URLSearchParams(window.location.search);
  var draft = state.getDraft();
  var requestedStore = state.storeById(params.get('store'));
  var invalidRequest = params.get('requested');
  var selectedId = requestedStore ? requestedStore.id : invalidRequest ? null : draft.storeId;
  var userPickedThisVisit = !!requestedStore;
  var stores = [];
  var esc = ui.escapeHtml;
  var LOC_KEY = 'cosmo8-location-v1';
  var DEMO_POS = { lat: 10.7769, lng: 106.7009, label: 'Chợ Bến Thành, Quận 1 (vị trí mô phỏng)' };
  var loc = (function () { try { return JSON.parse(localStorage.getItem(LOC_KEY)) || {}; } catch (e) { return {}; } })();

  (function () {
    if (params.has('back')) return;
    var back = document.querySelector('.promotion-sticky-header .fav-back');
    if (back) back.remove();
    var screen = document.querySelector('.screen.is-subpage');
    if (screen) screen.classList.remove('is-subpage', 'slide-in-right');
  })();
  if (params.get('unavailable') && window.appToast) window.appToast.error('Cửa hàng bạn chọn hiện chưa nhận đơn. Hãy chọn cửa hàng khác.');

  function saveLoc() { try { localStorage.setItem(LOC_KEY, JSON.stringify(loc)); } catch (e) {} }
  function normalize(value) { return (value || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function km(a, b) {
    var R = 6371, toRad = function (x) { return x * Math.PI / 180; };
    var dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function withDistance() {
    stores.forEach(function (s) { s.km = loc.pos && s.lat ? km(loc.pos, s) : null; });
    if (loc.pos) stores.sort(function (a, b) { return (b.isOpen - a.isOpen) || (a.km - b.km); });
  }
  function nearestOpen() { return stores.filter(function (s) { return s.isOpen; }).sort(function (a, b) { return a.km - b.km; })[0]; }
  function distLabel(s) { return s.km != null ? s.km.toFixed(1).replace('.', ',') + ' km' : s.distance; }

  /* ── Thẻ vị trí ── */
  var PIN = '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/></svg>';
  function renderLoc(stateName) {
    var near = loc.pos ? nearestOpen() : null;
    if (stateName === 'locating') {
      locCard.innerHTML = '<div class="loc-inner"><span class="loc-icon is-pulse">' + PIN + '</span><div class="loc-copy"><strong>Đang xác định vị trí…</strong><span>Tìm quầy cafe gần bạn nhất</span></div></div>';
    } else if (loc.pos) {
      locCard.innerHTML = '<div class="loc-inner is-ok"><span class="loc-icon">' + PIN + '</span><div class="loc-copy"><strong>' + (near ? 'Gần bạn nhất: ' + esc(near.name.replace('COSMO8 ', '')) + ' · ' + distLabel(near) : 'Đã dùng vị trí của bạn') + '</strong><span>' + esc(loc.label || 'Theo vị trí hiện tại') + '</span></div><button class="co-link" type="button" id="locRefresh">Cập nhật</button></div>';
      document.getElementById('locRefresh').addEventListener('click', locate);
    } else {
      locCard.innerHTML = '<div class="loc-inner"><span class="loc-icon">' + PIN + '</span><div class="loc-copy"><strong>Tìm chi nhánh gần bạn</strong><span>Tự chọn chi nhánh gần bạn nhất</span></div><button class="btn btn-sm btn-primary" type="button" id="locAllow">Bật</button></div>';
      document.getElementById('locAllow').addEventListener('click', askPermission);
    }
  }
  function applyPosition(pos, label) {
    loc.pos = pos; loc.label = label; loc.consent = 'granted'; saveLoc();
    withDistance();
    var near = nearestOpen();
    if (near && (!selectedId || !userPickedThisVisit)) {
      var changed = selectedId !== near.id;
      selectedId = near.id;
      if (changed && window.appToast) window.appToast.success('Đã chọn chi nhánh gần bạn nhất: ' + near.name.replace('COSMO8 ', ''));
    }
    renderLoc(); render();
  }
  function locate() {
    renderLoc('locating');
    var done = false;
    function fallback(msg) {
      if (done) return; done = true;
      if (window.appToast) window.appToast.info(msg);
      applyPosition({ lat: DEMO_POS.lat, lng: DEMO_POS.lng }, DEMO_POS.label);
    }
    if (!navigator.geolocation) { fallback('Thiết bị không hỗ trợ định vị — dùng vị trí mô phỏng.'); return; }
    var guard = window.setTimeout(function () { fallback('Không lấy được vị trí — dùng vị trí mô phỏng ở Quận 1.'); }, 6000);
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        if (done) return; done = true; window.clearTimeout(guard);
        applyPosition({ lat: p.coords.latitude, lng: p.coords.longitude }, 'Vị trí hiện tại (±' + Math.round(p.coords.accuracy) + ' m)');
      }, function () {
        window.clearTimeout(guard);
        fallback('Trình duyệt chưa cho phép định vị — dùng vị trí mô phỏng ở Quận 1.');
      }, { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 });
    } catch (e) { window.clearTimeout(guard); fallback('Không lấy được vị trí — dùng vị trí mô phỏng ở Quận 1.'); }
  }
  function askPermission() {
    ui.confirm({
      title: 'Cho phép COSMO8 dùng vị trí?',
      text: 'App dùng vị trí để hiện khoảng cách và chỉ đường tới cửa hàng. Vị trí chỉ dùng khi bạn mở app.',
      confirmLabel: 'Cho phép', cancelLabel: 'Không', danger: false, icon: PIN
    }).then(function (yes) {
      if (yes) locate();
      else { loc.consent = 'denied'; saveLoc(); renderLoc(); }
    });
  }

  /* ── Danh sách cửa hàng ── */
  function storeMarkup(store) {
    var checked = store.id === selectedId;
    var near = loc.pos && nearestOpen() && nearestOpen().id === store.id;
    /* v2.1.0 — Figma: thẻ chi nhánh xám, icon tròn trắng, tên ngắn + nhãn "Gần nhất", giờ mở · thời gian lấy, khoảng cách bên phải. */
    var STORE_IC = '<svg viewBox="0 0 24 24"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4M2 7h20M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>';
    if (document.getElementById('cafeModeChips')) {
      return '<button class="cafe-store-card c8-store-card' + (checked ? ' is-selected' : '') + '" type="button" role="radio" aria-checked="' + checked + '" data-store-id="' + esc(store.id) + '"' + (store.isOpen ? '' : ' disabled') + '>' +
        '<span class="c8-store-ic" aria-hidden="true">' + STORE_IC + '</span>' +
        '<span class="c8-store-copy"><span class="c8-store-name"><strong>' + esc(store.name) + '</strong>' + (near ? '<em>Gần nhất</em>' : '') + '</span><span class="c8-store-addr">' + esc(store.address) + '</span><span class="c8-store-meta">' + (store.isOpen ? esc(store.hours) + ' · Lấy sau ' + esc(store.eta) : 'Quầy cafe tạm đóng') + '</span></span>' +
        '<span class="c8-store-km">' + esc(distLabel(store) || '') + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span></button>';
    }
    return '<button class="cafe-store-card' + (checked ? ' is-selected' : '') + '" type="button" role="radio" aria-checked="' + checked + '" data-store-id="' + esc(store.id) + '"' + (store.isOpen ? '' : ' disabled') + '>' +
      '<span class="cafe-store-icon ' + esc(store.tint) + (window.cosmoStoreAvatar && window.cosmoStoreAvatar(store.id || store.name) ? ' has-avatar' : '') + '" aria-hidden="true">' + ((window.cosmoStoreAvatarHtml && window.cosmoStoreAvatarHtml(store.id || store.name)) || '<svg viewBox="0 0 24 24"><path d="M3 9l1.5-5h15L21 9M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M3 9h18M9 20v-5h6v5"/></svg>') + '</span>' +
      '<span class="cafe-store-copy"><strong>' + esc(store.name) + (near ? ' <em class="loc-near">Gần nhất</em>' : '') + '</strong><span>' + esc(store.address) + '</span><span class="cafe-store-meta">' + esc(distLabel(store)) + ' · ' + esc(store.hours) + ' · ' + esc(store.eta) + '</span></span>' +
      '<span class="cafe-store-state ' + (store.isOpen ? 'is-open' : 'is-closed') + '">' + (store.isOpen ? 'Đang mở' : 'Tạm đóng') + '</span>' +
      '<span class="cafe-store-check" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>' +
      '<span class="cafe-store-go" aria-hidden="true">Chạm lần nữa để xem thực đơn ›</span>' +
    '</button>';
  }
  function syncSelection() {
    Array.prototype.slice.call(list.querySelectorAll('[data-store-id]')).forEach(function (card) {
      var selected = card.dataset.storeId === selectedId;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-checked', selected ? 'true' : 'false');
    });
    var selected = stores.find(function (store) { return store.id === selectedId; });
    continueButton.disabled = !selected || !selected.isOpen;
    if (selected && !selected.isOpen) note.textContent = selected.name + ' hiện chưa nhận đơn.';
    else if (!selected) note.textContent = 'Chọn một cửa hàng đang mở để tiếp tục.';
    else note.textContent = 'Nhận tại ' + selected.name + ' · ' + selected.eta;
    continueButton.textContent = draft.lines.length && draft.storeId && selected && draft.storeId !== selected.id ? 'Đổi sang chi nhánh này' : 'Xem thực đơn' + (selected ? ' · ' + selected.name.replace('COSMO8 ', '') : '');
  }
  function render() {
    var query = normalize(search.value);
    var shown = stores.filter(function (store) { return !query || normalize(store.name + ' ' + store.address).indexOf(query) !== -1; });
    list.innerHTML = shown.map(storeMarkup).join('');
    /* v2.5.0 — Figma 53:30671: "COSMO8 hiện có N cửa hàng. Nhấn để xem thực đơn." */
    var ln = document.querySelector('.c8-list-note'); if (ln) ln.textContent = 'COSMO8 hiện có ' + stores.length + ' cửa hàng. Nhấn để xem thực đơn.';
    empty.hidden = shown.length !== 0;
    syncSelection();
  }
  list.addEventListener('click', function (e) {
    var card = e.target.closest('[data-store-id]');
    if (!card || card.disabled) return;
    /* Chạm lần 2 vào chi nhánh đang chọn → vào thực đơn luôn. */
    if (card.dataset.storeId === selectedId) { continueButton.click(); return; }
    selectedId = card.dataset.storeId; userPickedThisVisit = true; syncSelection();
  });
  search.addEventListener('input', render);
  /* v2.1.0 — chip Đặt & lấy ngay / Hẹn giờ lấy: "Hẹn giờ" mở sẵn bảng chọn giờ ở bước xác nhận đơn. */
  var modeChips = document.getElementById('cafeModeChips');
  if (modeChips) modeChips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode]'); if (!b) return;
    modeChips.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('active', x === b); });
    try { if (b.dataset.mode === 'scheduled') localStorage.setItem('cosmo8-cafe-intent', 'scheduled'); else localStorage.removeItem('cosmo8-cafe-intent'); } catch (err) {}
  });

  function go() {
    var res = state.selectStore(selectedId);
    if (res.removed && res.removed.length && window.appToast) window.appToast.flash('Đã bỏ ' + res.removed.length + ' món không có ở chi nhánh này', 'info');
    window.location.href = './order-cafe.html?store=' + encodeURIComponent(selectedId);
  }
  continueButton.addEventListener('click', function () {
    if (!selectedId) return;
    draft = state.getDraft();
    var target = state.storeById(selectedId);
    if (draft.storeId && draft.storeId !== selectedId && draft.lines.length) {
      var missing = state.unavailableLinesFor(selectedId, draft);
      if (!missing.length) {
        if (window.appToast) window.appToast.flash('Đã đổi sang ' + target.name.replace('COSMO8 ', '') + ' — giữ nguyên giỏ hàng', 'success');
        go(); return;
      }
      var names = missing.map(function (l) { var it = state.itemById(l.productId); return '• ' + it.name + ' ×' + l.qty; }).join('\n');
      ui.confirm({
        title: 'Một số món không có ở chi nhánh này',
        text: target.name + ' hiện không phục vụ:\n' + names + '\n\nCác món này sẽ bị bỏ khỏi giỏ, các món còn lại được giữ nguyên. Bạn có muốn đổi chi nhánh không?',
        confirmLabel: 'Đổi chi nhánh & bỏ món', cancelLabel: 'Giữ chi nhánh cũ'
      }).then(function (yes) { if (yes) go(); });
      return;
    }
    go();
  });

  window.cafeOrderService.getStores().then(function (result) {
    stores = result;
    if (loc.pos) withDistance();
    renderLoc();
    render();
    /* Lần đầu vào (chưa hỏi) → hỏi quyền vị trí ngay; đã cho phép trước đó → cập nhật vị trí. */
    if (!loc.consent) window.setTimeout(askPermission, 450);
    else if (loc.consent === 'granted' && !draft.lines.length && !requestedStore) locate();
  });
})();
