/* Bộ lọc mở rộng cho trang Sản phẩm (tham khảo Sephora): sắp xếp, khoảng giá (thanh trượt), đang giảm giá,
   tình trạng hàng theo chi nhánh, loại da, vấn đề da, thành phần nổi bật, hàng mới.
   Gắn vào products.js qua các hook window.productExtra*. */
(function () {
  var S = window.shopState, P = window.COSMO8_PRODUCTS, SD = window.COSMO8_SHOP_DATA;
  var accordion = document.querySelector('.catalog-filter-accordion');
  if (!S || !P || !accordion) return;
  var fmt = S.fmt;
  var PRICE_MAX = 1000000, STEP = 10000; /* đầu phải thanh trượt = Không giới hạn */
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-product-card]'));
  var grid = document.getElementById('catalogGrid');
  var originalOrder = cards.slice();

  /* ── Dữ liệu suy ra cho từng sản phẩm ── */
  var SALE = {}, BUNDLE = {};
  (SD.autoPromotions || []).forEach(function (pr) { if (pr.category) SALE[pr.category] = pr.percent ? '−' + pr.percent + '%' : pr.bundle ? 'Mua 2 tặng 1' : 'Sale'; if (pr.category && pr.bundle) BUNDLE[pr.category] = true; });
  var SKIN = [['oily', 'Da dầu', /oily/i], ['dry', 'Da khô', /dry|dehydrated/i], ['combination', 'Da hỗn hợp', /combination/i], ['sensitive', 'Da nhạy cảm', /sensitive|reactive/i], ['normal', 'Da thường', /normal/i], ['acne', 'Da dễ nổi mụn', /blemish|acne/i], ['mature', 'Da lão hóa', /mature/i]];
  var CONCERN = [['hydrate', 'Cấp ẩm', /hydrat|moist|humectant|hyaluron/i], ['bright', 'Làm sáng · mờ thâm', /bright|dark spot|tone|arbutin|vitamin c/i], ['calm', 'Làm dịu · đỏ rát', /calm|sooth|heartleaf|centella|redness/i], ['pore', 'Mụn · lỗ chân lông', /blemish|pore|salicylic|bha|exfoli/i], ['aging', 'Chống lão hóa', /retin|firming|mature|ginseng|wrinkle/i], ['sun', 'Chống nắng', /spf|uv|sunscreen|broad-spectrum/i], ['barrier', 'Phục hồi hàng rào da', /barrier|ceramide|panthenol/i]];
  var INGR = [['niacinamide', 'Niacinamide', /niacinamide/i], ['hyaluronic', 'Hyaluronic acid', /hyaluron/i], ['centella', 'Rau má (Centella)', /centella|madecass/i], ['bha', 'BHA / Salicylic', /salicylic|bha/i], ['retinal', 'Retinol / Retinal', /retin/i], ['ceramide', 'Ceramide', /ceramide/i], ['snail', 'Dịch ốc sên', /snail/i], ['heartleaf', 'Diếp cá (Heartleaf)', /heartleaf/i]];
  var info = new Map();
  cards.forEach(function (card) {
    var brand = (card.querySelector('.catalog-product-brand') || {}).textContent || '';
    var name = (card.querySelector('.catalog-product-name') || {}).textContent || '';
    var p = P.find(brand.trim() + ' ' + name.trim());
    if (!p) return;
    var text = JSON.stringify([p.name, p.description, p.badges, p.ingredients, p.category]);
    var vs = p.variants || [];
    var prices = vs.length ? vs.map(function (v) { return S.salePrice(p, v.id).sale; }) : [S.salePrice(p, '').sale];
    info.set(card, {
      p: p, price: Math.min.apply(null, prices), sale: SALE[p.category] || '',
      inStock: vs.length ? vs.some(function (v) { return S.onlineAvail(p, v.id); }) : S.onlineAvail(p, ''),
      stores: S.stores().filter(function (st) { return vs.length ? vs.some(function (v) { return S.storeAvail(p, st.id, v.id); }) : S.storeAvail(p, st.id, ''); }).map(function (st) { return st.id; }),
      skin: SKIN.filter(function (x) { return x[2].test(text) || /all skin/i.test(text); }).map(function (x) { return x[0]; }),
      concern: CONCERN.filter(function (x) { return x[2].test(text); }).map(function (x) { return x[0]; }),
      ingr: INGR.filter(function (x) { return x[2].test(text); }).map(function (x) { return x[0]; }),
      isNew: card.dataset.new === 'true'
    });
    if (SALE[p.category]) {
      var visual = card.querySelector('.catalog-product-visual');
      if (visual && !visual.querySelector('.pf-sale-badge')) visual.insertAdjacentHTML('beforeend', '<span class="pf-sale-badge' + (BUNDLE[p.category] ? ' is-bundle' : '') + '">' + (BUNDLE[p.category] ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M12 9v11M3.5 13h17M12 9C10.5 5.5 7 5 7 7.2 7 8.6 9.5 9 12 9zM12 9c1.5-3.5 5-4 5-1.8 0 1.4-2.5 1.8-5 1.8z"/></svg>' : '') + SALE[p.category] + '</span>');
    }
  });

  function blank() { return { sort: 'relevant', min: 0, max: PRICE_MAX, sale: false, inStock: false, store: '', skin: [], concern: [], ingr: [], isNew: false }; }
  var active = blank(), draft = blank();
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ── Giao diện các nhóm lọc ──
     v2.4.0 — Figma "Sản phẩm — Bộ lọc (sheet)": mỗi nhóm là 1 hàng tiêu đề cao 52 (Bold 15 · huy hiệu số đã chọn · tóm tắt xám 13 canh phải · chevron),
     chạm để thu gọn / mở. Lựa chọn là các hàng 44 chia 2 cột: Sắp xếp = radio 20, các nhóm khác = checkbox 20 bo 4. Thứ tự theo Figma:
     Sắp xếp theo (mở) · Loại da (mở) · Vấn đề da · Thương hiệu · Khoảng giá; sau đó giữ thêm Tình trạng hàng và Thành phần nổi bật (SRS UC-SHP-01). */
  var CHEV = '<svg class="fg-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function head(key, title) {
    return '<button type="button" class="fg-head" data-fg-toggle="' + key + '" aria-expanded="false"><span class="fg-title">' + title + '</span><span class="fg-badge" data-fg-badge="' + key + '" hidden></span><span class="fg-sum" data-fg-sum="' + key + '"></span>' + CHEV + '</button>';
  }
  function rows(group, items, radio) {
    return '<div class="fg-rows">' + items.map(function (x) {
      return '<button type="button" class="fg-row' + (radio ? ' is-radio' : '') + '" ' + (radio ? 'data-pf-sort' : 'data-pf-multi="' + group + '" data-v') + '="' + x[0] + '"><span class="fg-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span><span class="fg-label">' + x[1] + '</span></button>';
    }).join('') + '</div>';
  }
  function group(key, title, body, open) { return '<section class="pf-group fg' + (open ? ' is-open' : '') + '" data-fg="' + key + '">' + head(key, title) + '<div class="fg-panel">' + body + '</div></section>'; }
  var SORTS = [['relevant', 'Phù hợp nhất'], ['new', 'Mới nhất'], ['price-asc', 'Giá thấp → cao'], ['price-desc', 'Giá cao → thấp'], ['sale', 'Đang giảm giá trước']];
  var storeOptions = S.stores().map(function (st) { return '<option value="' + st.id + '">' + st.name.replace('COSMO8 ', '') + '</option>'; }).join('');
  var wrap = document.createElement('div'), wrap2 = document.createElement('div');
  wrap.className = 'pf-wrap'; wrap2.className = 'pf-wrap pf-wrap-2';
  wrap.innerHTML =
    group('sort', 'Sắp xếp theo', rows('sort', SORTS, true), true) +
    group('skin', 'Loại da', rows('skin', SKIN), true) +
    group('concern', 'Vấn đề da', rows('concern', CONCERN));
  wrap2.innerHTML =
    group('price', 'Khoảng giá',
      '<div class="pf-range"><div class="pf-range-track"><div class="pf-range-fill" id="pfRangeFill"></div></div>' +
      '<input type="range" id="pfMin" min="0" max="' + PRICE_MAX + '" step="' + STEP + '" aria-label="Giá thấp nhất"><input type="range" id="pfMax" min="0" max="' + PRICE_MAX + '" step="' + STEP + '" aria-label="Giá cao nhất"></div>' +
      '<div class="pf-range-scale"><span>0đ</span><span id="pfRangeLabel"></span><span>Không giới hạn</span></div>' +
      '<div class="fg-rows">' + [[0, 200000, 'Dưới 200K'], [200000, 400000, '200K – 400K'], [400000, PRICE_MAX, 'Trên 400K']].map(function (x) { return '<button type="button" class="fg-row is-radio" data-pf-preset="' + x[0] + '-' + x[1] + '"><span class="fg-box" aria-hidden="true"></span><span class="fg-label">' + x[2] + '</span></button>'; }).join('') + '</div>') +
    group('stock', 'Tình trạng hàng',
      '<div class="fg-rows"><label class="fg-row"><input type="checkbox" id="pfStock" hidden><span class="fg-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span><span class="fg-label">Còn hàng</span></label>' +
      '<label class="fg-row"><input type="checkbox" id="pfNew" hidden><span class="fg-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span><span class="fg-label">Hàng mới về</span></label></div>' +
      '<div class="pf-store"><label for="pfStore">Có sẵn tại chi nhánh</label><select class="field-input" id="pfStore"><option value="">Tất cả chi nhánh</option>' + storeOptions + '</select></div>') +
    group('ingr', 'Thành phần nổi bật', rows('ingr', INGR));
  var brandSec = accordion.querySelector('[data-filter-group="brand"]');
  accordion.insertBefore(wrap, accordion.firstChild);
  if (brandSec && brandSec.nextSibling) accordion.insertBefore(wrap2, brandSec.nextSibling); else accordion.appendChild(wrap2);
  /* Thương hiệu (do products.js dựng): thêm ô tóm tắt "Tất cả" / tên đã chọn vào hàng tiêu đề như Figma */
  if (brandSec) {
    var bh = brandSec.querySelector('.catalog-filter-group-head');
    if (bh && !bh.querySelector('.fg-sum')) {
      var bt = bh.querySelector('.catalog-filter-group-title'); if (bt) bt.textContent = 'Thương hiệu';
      var tools = bh.querySelector('.catalog-filter-group-tools');
      if (tools) tools.insertAdjacentHTML('beforebegin', '<span class="fg-sum" data-fg-sum="brand">Tất cả</span>');
    }
  }
  function shortK(v) { return v >= PRICE_MAX ? 'Không giới hạn' : v === 0 ? '0' : (v / 1000) + 'K'; }
  function labelsOf(list, sel) { return list.filter(function (x) { return sel.indexOf(x[0]) !== -1; }).map(function (x) { return x[1]; }).join(' · '); }
  function paintHeads() {
    function set(key, n, sum) {
      var b = accordion.querySelector('[data-fg-badge="' + key + '"]'); if (b) { b.hidden = !n; b.textContent = n || ''; }
      var sm = accordion.querySelector('[data-fg-sum="' + key + '"]'); if (sm) sm.textContent = sum || '';
    }
    set('sort', 0, '');
    set('skin', draft.skin.length, draft.skin.length ? labelsOf(SKIN, draft.skin) : 'Tất cả');
    set('concern', draft.concern.length, draft.concern.length ? labelsOf(CONCERN, draft.concern) : 'Tất cả');
    var priced = draft.min > 0 || draft.max < PRICE_MAX;
    set('price', priced ? 1 : 0, priced ? shortK(draft.min) + ' – ' + shortK(draft.max) : 'Tất cả');
    var st = []; if (draft.inStock) st.push('Còn hàng'); if (draft.isNew) st.push('Hàng mới về'); if (draft.store) { var o = accordion.querySelector('#pfStore option[value="' + draft.store + '"]'); if (o) st.push(o.textContent); }
    set('stock', st.length, st.length ? st.join(' · ') : 'Tất cả');
    set('ingr', draft.ingr.length, draft.ingr.length ? labelsOf(INGR, draft.ingr) : 'Tất cả');
    if (brandSec) {
      var on = Array.prototype.slice.call(brandSec.querySelectorAll('.catalog-filter-option[aria-pressed="true"]')).map(function (x) { return x.getAttribute('data-filter-label'); });
      var bs = brandSec.querySelector('[data-fg-sum="brand"]'); if (bs) bs.textContent = on.length ? on.join(' · ') : 'Tất cả';
    }
  }
  accordion.addEventListener('click', function (e) {
    var t = e.target.closest('[data-fg-toggle]'); if (!t) return;
    var sec = t.closest('.fg'); var open = !sec.classList.contains('is-open');
    sec.classList.toggle('is-open', open); t.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  accordion.querySelectorAll('.fg.is-open > .fg-head').forEach(function (h) { h.setAttribute('aria-expanded', 'true'); });
  if (brandSec) new MutationObserver(function () { paintHeads(); }).observe(brandSec, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });

  var minEl = document.getElementById('pfMin'), maxEl = document.getElementById('pfMax');
  function priceLabel(v) { return v >= PRICE_MAX ? 'Không giới hạn' : fmt(v); }
  function paint() {
    minEl.value = draft.min; maxEl.value = draft.max;
    document.getElementById('pfRangeLabel').textContent = priceLabel(draft.min) + ' – ' + priceLabel(draft.max);
    paintHeads();
    var fill = document.getElementById('pfRangeFill');
    fill.style.left = (draft.min / PRICE_MAX * 100) + '%'; fill.style.right = (100 - draft.max / PRICE_MAX * 100) + '%';
    accordion.querySelectorAll('[data-pf-sort]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-pf-sort') === draft.sort); });
    accordion.querySelectorAll('[data-pf-preset]').forEach(function (b) { var r = b.getAttribute('data-pf-preset').split('-'); b.classList.toggle('active', +r[0] === draft.min && +r[1] === draft.max); });
    accordion.querySelectorAll('[data-pf-multi]').forEach(function (b) { b.classList.toggle('active', draft[b.getAttribute('data-pf-multi')].indexOf(b.getAttribute('data-v')) !== -1); });
    document.getElementById('pfStock').checked = draft.inStock; document.getElementById('pfStock').closest('.fg-row').classList.toggle('active', draft.inStock);
    document.getElementById('pfNew').checked = draft.isNew; document.getElementById('pfNew').closest('.fg-row').classList.toggle('active', draft.isNew);
    document.getElementById('pfStore').value = draft.store;
    refreshCount();
    if (window.productFilterChrome) window.productFilterChrome();
  }
  /* Số kết quả ở nút "Xem N kết quả": khớp bộ lọc phụ (nháp) + thương hiệu / danh mục / tìm kiếm đang chọn. */
  function refreshCount() {
    var apply = document.getElementById('catalogSheetDone');
    if (!apply) return;
    apply.textContent = 'Xem ' + cards.filter(function (c) { return matches(c, draft) && (!window.productDraftBaseMatch || window.productDraftBaseMatch(c)); }).length + ' kết quả';
  }
  window.productExtraRefreshCount = refreshCount;
  minEl.addEventListener('input', function () { draft.min = Math.min(+minEl.value, draft.max - STEP); paint(); });
  maxEl.addEventListener('input', function () { draft.max = Math.max(+maxEl.value, draft.min + STEP); paint(); });
  accordion.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pf-sort]'); if (b) { draft.sort = b.getAttribute('data-pf-sort'); paint(); return; }
    b = e.target.closest('[data-pf-preset]'); if (b) { var r = b.getAttribute('data-pf-preset').split('-'); var same = +r[0] === draft.min && +r[1] === draft.max; draft.min = same ? 0 : +r[0]; draft.max = same ? PRICE_MAX : +r[1]; paint(); return; }
    b = e.target.closest('[data-pf-multi]'); if (b) { var g = b.getAttribute('data-pf-multi'), v = b.getAttribute('data-v'); var i = draft[g].indexOf(v); if (i === -1) draft[g].push(v); else draft[g].splice(i, 1); paint(); }
  });
  accordion.addEventListener('change', function (e) {
    if (e.target.id === 'pfStock') draft.inStock = e.target.checked;
    if (e.target.id === 'pfNew') draft.isNew = e.target.checked;
    if (e.target.id === 'pfStore') draft.store = e.target.value;
    paint();
  });

  /* ── Logic lọc ── */
  function anyOf(sel, have) { return !sel.length || sel.some(function (x) { return have.indexOf(x) !== -1; }); }
  function matches(card, f) {
    var d = info.get(card); if (!d) return true;
    if (d.price < f.min) return false;
    if (f.max < PRICE_MAX && d.price > f.max) return false;
    if (f.sale && !d.sale) return false;
    if (f.inStock && !d.inStock) return false;
    if (f.isNew && !d.isNew) return false;
    if (f.store && d.stores.indexOf(f.store) === -1) return false;
    return anyOf(f.skin, d.skin) && anyOf(f.concern, d.concern) && anyOf(f.ingr, d.ingr);
  }
  function countOf(f) {
    return (f.min > 0 || f.max < PRICE_MAX ? 1 : 0) + (f.sale ? 1 : 0) + (f.inStock ? 1 : 0) + (f.isNew ? 1 : 0) + (f.store ? 1 : 0) + f.skin.length + f.concern.length + f.ingr.length + (f.sort !== 'relevant' ? 1 : 0);
  }
  window.productExtraFilter = function (card) { return matches(card, active); };
  window.productExtraActiveCount = function () { return countOf(active); };
  window.productExtraDraftCount = function () { return countOf(draft); };
  window.productExtraCommit = function () { active = clone(draft); };
  window.productExtraSyncDraft = function () { draft = clone(active); paint(); };
  window.productExtraReset = function () { draft = blank(); paint(); };
  window.productExtraSort = function () {
    var list = originalOrder.slice();
    var price = function (c) { return (info.get(c) || {}).price || 0; };
    if (active.sort === 'price-asc') list.sort(function (a, b) { return price(a) - price(b); });
    if (active.sort === 'price-desc') list.sort(function (a, b) { return price(b) - price(a); });
    if (active.sort === 'new') list.sort(function (a, b) { return (b.dataset.new === 'true') - (a.dataset.new === 'true'); });
    if (active.sort === 'sale') list.sort(function (a, b) { return !!(info.get(b) || {}).sale - !!(info.get(a) || {}).sale; });
    list.forEach(function (c) { grid.appendChild(c); });
  };
  paint();
  if (window.reapplyProductFilters) window.reapplyProductFilters();
})();
