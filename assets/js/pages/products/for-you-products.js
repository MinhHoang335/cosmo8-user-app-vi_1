/* v2.0.5 — "Dành cho bạn" ở đầu trang Sản phẩm: top 4 sản phẩm khách mua gần đây và nhiều nhất.
   Nguồn: lịch sử đơn mỹ phẩm của khách (đơn online + mua tại cửa hàng), bỏ đơn đã hủy / chưa thanh toán, chỉ xét 12 tháng gần nhất.
   Điểm mỗi sản phẩm = Σ (số lượng × hệ số độ mới): mua trong 30 ngày ×3, trong 90 ngày ×2, cũ hơn ×1.
   Bằng điểm → sản phẩm mua gần đây hơn lên trước. Không có lịch sử mua → ẩn nhóm.
   Thẻ trong nhóm là bản sao của thẻ ở danh sách: chạm thẻ / nút giỏ hàng chuyển tiếp cho thẻ gốc. */
(function () {
  var P = window.COSMO8_PRODUCTS, O = window.COSMO8_ORDERS, grid = document.getElementById('catalogGrid');
  if (!P || !O || !grid) return;
  var DAY = 864e5, now = Date.now();
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function orderTime(o) {
    var t = Date.parse(o.createdAt); if (t) return t;
    var m = String(o.date || '').match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?:,\s*(\d{1,2}):(\d{2}))?/);
    if (/^Hôm nay/.test(o.date || '')) return now;
    if (!m) return 0;
    var y = m[3] ? +m[3] : new Date(now).getFullYear(), d = new Date(y, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime();
    return d > now ? new Date(y - 1, +m[2] - 1, +m[1]).getTime() : d;
  }
  function resolve(name) {
    var p = P.find(name); if (p) return p;
    var w = P.normalize(name);
    return P.all().filter(function (x) { return [x.id, P.normalize(x.brand + ' ' + x.name)].some(function (full) { return full.indexOf(w) === 0 || w.indexOf(full) === 0; }); })[0] || null;
  }
  function weight(age) { return age <= 30 * DAY ? 3 : age <= 90 * DAY ? 2 : age <= 365 * DAY ? 1 : 0; }
  function top(n) {
    var stat = {};
    O.all().forEach(function (o) {
      if (o.channel !== 'retail' || o.status === 'cancelled' || o.status === 'awaiting') return;
      var at = orderTime(o), w = weight(now - at); if (!w) return;
      (o.items || []).forEach(function (it) {
        var p = resolve(it[0]); if (!p) return;
        var x = stat[p.id] || (stat[p.id] = { p: p, score: 0, qty: 0, last: 0 });
        x.score += (it[1] || 1) * w; x.qty += it[1] || 1; x.last = Math.max(x.last, at);
      });
    });
    return Object.keys(stat).map(function (k) { return stat[k]; }).sort(function (a, b) { return b.score - a.score || b.last - a.last; }).slice(0, n);
  }
  function cardFor(p) {
    return Array.prototype.slice.call(grid.querySelectorAll('[data-product-card]')).filter(function (c) {
      var b = c.querySelector('.catalog-product-brand'), nm = c.querySelector('.catalog-product-name');
      var q = b && nm && P.find(b.textContent.trim() + ' ' + nm.textContent.trim());
      return q && q.id === p.id;
    })[0] || null;
  }
  var picks = top(4).map(function (x) { return { x: x, card: cardFor(x.p) }; }).filter(function (k) { return k.card; });
  if (!picks.length) return;

  var box = document.createElement('section');
  box.className = 'catalog-foryou'; box.id = 'catalogForYou';
  box.innerHTML = '<h2 class="catalog-section-title">Dành cho bạn<small>Bạn mua gần đây và nhiều nhất</small></h2><div class="catalog-grid catalog-foryou-grid"></div>';
  var allTitle = document.createElement('h2');
  allTitle.className = 'catalog-section-title catalog-all-title'; allTitle.textContent = 'Tất cả sản phẩm';
  grid.parentNode.insertBefore(box, grid); grid.parentNode.insertBefore(allTitle, grid);
  var host = box.querySelector('.catalog-foryou-grid');
  picks.forEach(function (k) {
    var c = k.card.cloneNode(true);
    c.removeAttribute('data-product-card'); c.removeAttribute('id'); c.hidden = false; c.setAttribute('data-for-you', k.x.p.id);
    var meta = document.createElement('div'); meta.className = 'catalog-foryou-meta';
    var d = new Date(k.x.last);
    meta.textContent = 'Đã mua ' + k.x.qty + ' · ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
    (c.querySelector('.catalog-product-body') || c).insertBefore(meta, c.querySelector('.catalog-product-price'));
    c._orig = k.card; host.appendChild(c);
  });
  host.addEventListener('click', function (e) {
    var c = e.target.closest('[data-for-you]'); if (!c) return;
    e.preventDefault(); e.stopPropagation();
    if (e.target.closest('.catalog-add')) { var b = c._orig.querySelector('.catalog-add'); if (b && !b.disabled) b.click(); return; }
    c._orig.click();
  });
  host.addEventListener('keydown', function (e) {
    var c = e.target.closest('[data-for-you]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c._orig.click(); }
  });
  window.productForYouSync = function (show) { box.hidden = !show; allTitle.hidden = !show; };
  if (window.reapplyProductFilters) window.reapplyProductFilters();
})();

/* v2.1.0 — Figma home/ProductCard (bản thu nhỏ 143): nhãn danh mục góc trên trái ô ảnh, nút + thêm nhanh góc dưới phải ô ảnh. */
(function () {
  var CAT = { serum: 'Serum', toner: 'Toner', cream: 'Kem dưỡng', sunscreen: 'Chống nắng', mask: 'Mặt nạ', cleanser: 'Sữa rửa mặt', essence: 'Tinh chất', exfoliant: 'Tẩy da chết', eye: 'Mắt', lip: 'Son', body: 'Cơ thể', tools: 'Dụng cụ' };
  function deco(card) {
    var v = card.querySelector('.catalog-product-visual'); if (!v) return;
    if (!v.querySelector('.c8-cat-tag')) { var t = document.createElement('span'); t.className = 'c8-cat-tag'; t.textContent = CAT[card.dataset.category] || card.dataset.category || ''; v.appendChild(t); }
    var add = card.querySelector('.catalog-product-body .catalog-add'); if (add) v.appendChild(add);
    add = v.querySelector('.catalog-add'); if (add && !add.dataset.c8Plus) { add.dataset.c8Plus = '1'; add.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg>'; }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-product-card], [data-for-you]'), deco);
})();

/* v2.1.1 — Thẻ sản phẩm: khi đã có trong giỏ, nút + chuyển thành bộ đếm (− số lượng +) theo kiểu Stepper của Figma. */
(function () {
  var S = window.shopState; if (!S) return;
  function qtyOf(pid) { return S.cart().filter(function (l) { return l.productId === pid; }).reduce(function (n, l) { return n + l.qty; }, 0); }
  function sync() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-product-card], [data-for-you]'), function (card) {
      var src = card._orig || card, add = src.querySelector('.catalog-add'); if (!add || !add.dataset.pid) return;
      var v = card.querySelector('.catalog-product-visual'); if (!v) return;
      var n = qtyOf(add.dataset.pid), st = v.querySelector('.c8-qty-step'), own = v.querySelector('.catalog-add');
      if (!n) { if (st) st.remove(); if (own) own.hidden = false; return; }
      if (!st) { st = document.createElement('span'); st.className = 'c8-qty-step'; st.innerHTML = '<button type="button" data-q="-1" aria-label="Bớt 1">−</button><b></b><button type="button" data-q="1" aria-label="Thêm 1">+</button>'; v.appendChild(st); }
      st.dataset.pid = add.dataset.pid; st.dataset.vid = add.dataset.vid || '';
      st.querySelector('b').textContent = n; if (own) own.hidden = true;
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.c8-qty-step [data-q]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var st = b.closest('.c8-qty-step'), pid = st.dataset.pid, d = +b.getAttribute('data-q');
    if (d > 0) { S.addToCart(pid, st.dataset.vid, 1); }
    else {
      var c = S.cart(), l = c.filter(function (x) { return x.productId === pid; })[0];
      if (l) { l.qty -= 1; if (l.qty <= 0) c.splice(c.indexOf(l), 1); S.saveCart(c); }
    }
    if (window.c8RefreshCartBadge) window.c8RefreshCartBadge();
    sync();
  }, true);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.target.closest && e.target.closest('.c8-qty-step')) e.stopPropagation(); }, true); });
  window.c8SyncCardQty = sync;
  /* Mọi đường thêm vào giỏ (kể cả qua sheet chọn phân loại) đều cập nhật bộ đếm. */
  ['addToCart', 'saveCart'].forEach(function (k) { var f = S[k]; S[k] = function () { var r = f.apply(this, arguments); setTimeout(sync, 0); return r; }; });
  sync();
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);
})();

