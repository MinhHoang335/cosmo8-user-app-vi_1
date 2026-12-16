/* v2.1.3 — Bộ đếm số lượng trên thẻ sản phẩm (Figma component "Stepper": 2 nút tròn 32 viền #E6E4E1 + số đậm 14).
   Dùng chung cho trang Sản phẩm và Trang chủ (Khám phá). Phần tử ảnh của thẻ mang data-cq-pid (+ data-cq-vid);
   chưa có trong giỏ → hiện nút + ; đã có → nút + đổi thành Stepper "− n +". Bớt về 0 thì bỏ khỏi giỏ. */
(function () {
  var S = window.shopState; if (!S) return;
  var MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 12h14"/></svg>';
  var TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg>';
  function qtyOf(pid) { return S.cart().filter(function (l) { return l.productId === pid; }).reduce(function (n, l) { return n + l.qty; }, 0); }
  function firstVariant(pid) {
    var p = S.product(pid); if (!p) return '';
    var vs = p.variants || []; return (vs.filter(function (v) { return S.onlineAvail(p, v.id); })[0] || vs[0] || { id: '' }).id;
  }
  function badge() {
    var b = document.getElementById('shopCartBadge'); if (!b) return;
    var n = S.cartCount(); b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
  }
  function sync() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-cq-pid]'), function (v) {
      var n = qtyOf(v.dataset.cqPid), st = v.querySelector('.c8-qty-step');
      var add = v.querySelectorAll('.catalog-add, .c8-pcard-add');
      if (!n) { if (st) st.remove(); Array.prototype.forEach.call(add, function (a) { a.hidden = false; }); return; }
      if (!st) {
        st = document.createElement('span'); st.className = 'c8-qty-step';
        st.innerHTML = '<button type="button" data-q="-1" aria-label="Bớt 1"></button><b></b><button type="button" data-q="1" aria-label="Thêm 1">' + PLUS + '</button>';
        v.appendChild(st);
      }
      st.querySelector('b').textContent = n;
      /* v2.4.0 — Figma: thanh đen "− n +" dưới ảnh; còn 1 thì nút trái là thùng rác (bớt nữa = bỏ khỏi giỏ) */
      var mb = st.querySelector('[data-q="-1"]'); mb.innerHTML = n <= 1 ? TRASH : MINUS; mb.setAttribute('aria-label', n <= 1 ? 'Bỏ khỏi giỏ' : 'Bớt 1');
      Array.prototype.forEach.call(add, function (a) { a.hidden = true; });
    });
  }
  function stop(e) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.c8-qty-step [data-q], .c8-pcard-add');
    if (!t) return;
    var v = t.closest('[data-cq-pid]'); if (!v) return;
    stop(e);
    var pid = v.dataset.cqPid;
    if (t.classList.contains('c8-pcard-add')) { openQuick(pid); return; }
    if (+t.getAttribute('data-q') > 0) {
      var p = S.product(pid);
      /* v2.4.3 — sản phẩm nhiều phân loại / màu: mỗi lần + đều mở sheet Thêm nhanh để chọn phân loại (trước chỉ lần đầu được chọn, lần sau cộng dồn vào phân loại cũ) */
      if (p && ((p.variants || []).length > 1 || (p.shades || []).length > 1)) { openQuick(pid); return; }
      if (p && p.inStock === false) { if (window.appToast) window.appToast.error('Sản phẩm tạm hết hàng'); return; }
      S.addToCart(pid, v.dataset.cqVid || firstVariant(pid), 1);
      if (t.classList.contains('c8-pcard-add') && window.appToast) window.appToast.success('Đã thêm vào giỏ hàng');
    } else {
      /* bớt ở dòng phân loại thêm gần nhất */
      var c = S.cart(), l = c.filter(function (x) { return x.productId === pid; }).sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); })[0];
      if (l) { l.qty -= 1; if (l.qty <= 0) c.splice(c.indexOf(l), 1); S.saveCart(c); }
    }
    badge(); sync();
  }, true);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (k) { document.addEventListener(k, function (e) { if (e.target.closest && e.target.closest('.c8-qty-step, .c8-pcard-add')) e.stopPropagation(); }, true); });
  /* Mọi đường thêm vào giỏ (kể cả sheet chọn phân loại) đều cập nhật bộ đếm. */
  ['addToCart', 'saveCart'].forEach(function (k) { var f = S[k]; S[k] = function () { var r = f.apply(this, arguments); setTimeout(sync, 0); return r; }; });

  /* v2.4.0 — Figma "Sản phẩm — Thêm vào giỏ nhanh (sheet, nhấn + trên thẻ)": ảnh 64 · "THƯƠNG HIỆU · Tên" · giá · tình trạng · Xem chi tiết;
     PHÂN LOẠI (chip, chỉ khi có > 1 phân loại) · Số lượng (bộ đếm tròn 40) · nút L "THÊM VÀO GIỎ · giá × số lượng". */
  var qa = null;
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function buildQuick() {
    var device = document.querySelector('.device') || document.body;
    var bd = document.createElement('div'); bd.className = 'sheet-backdrop c8-qa-backdrop';
    var sh = document.createElement('div'); sh.className = 'sheet c8-qa-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-hidden', 'true');
    device.appendChild(bd); device.appendChild(sh);
    function close() { sh.classList.remove('is-open'); bd.classList.remove('is-open'); sh.setAttribute('aria-hidden', 'true'); }
    bd.addEventListener('click', close);
    if (window.appSheet && window.appSheet.attachDrag) window.appSheet.attachDrag(sh);
    qa = { sh: sh, bd: bd, close: close };
    sh.addEventListener('click', function (e) {
      if (e.target.closest('[data-qa-close]')) { close(); return; }
      var ch = e.target.closest('[data-qa-v]'); if (ch && !ch.disabled) { qa.vid = ch.getAttribute('data-qa-v'); paintQuick(); return; }
      var sc = e.target.closest('[data-qa-s]'); if (sc && !sc.disabled) { qa.shade = sc.getAttribute('data-qa-s'); paintQuick(); return; }
      var q = e.target.closest('[data-qa-q]'); if (q) { qa.qty = Math.max(1, Math.min(99, qa.qty + (+q.getAttribute('data-qa-q')))); paintQuick(); return; }
      if (e.target.closest('[data-qa-add]')) {
        var p = S.product(qa.pid);
        if (!S.onlineAvail(p, qa.vid)) { if (window.appToast) window.appToast.error('Phân loại này tạm hết hàng online'); return; }
        S.addToCart(qa.pid, qa.vid, qa.qty, qa.shade ? { shade: qa.shade } : undefined); badge(); sync(); close();
        /* v2.4.3 — báo trang đang mở (vd. Giỏ hàng) vẽ lại khi thêm từ sheet Thêm nhanh */
        try { document.dispatchEvent(new CustomEvent('c8:cart-changed')); } catch (e) {}
        if (window.appToast) window.appToast.success('Đã thêm vào giỏ hàng');
      }
    });
  }
  function paintQuick() {
    var p = S.product(qa.pid); if (!p) return;
    var vs = p.variants || [], unit = S.salePrice(p, qa.vid).sale, ok = S.onlineAvail(p, qa.vid);
    var img = p.image ? (/^https?:|^\.\.\//.test(p.image) ? p.image : '../../assets/img/' + p.image) : '';
    var href = '../products/product-detail.html?product=' + encodeURIComponent(p.id);
    qa.sh.innerHTML = '<div class="sheet-handle"></div>' +
      '<div class="c8-qa-head">' + (img ? '<span class="c8-qa-img"><img src="' + esc(img) + '" alt=""></span>' : '') +
        '<div class="c8-qa-info"><div class="c8-qa-name">' + esc(String(p.brand || '').toUpperCase()) + ' · ' + esc(p.name) + '</div>' +
        '<div class="c8-qa-price">' + S.fmt(unit) + '</div>' +
        '<div class="c8-qa-stock' + (ok ? '' : ' is-out') + '">' + (ok ? 'Còn hàng · giao tận nơi 1–3 ngày' : 'Tạm hết hàng online') + '</div>' +
        '<a class="c8-qa-link" href="' + href + '">Xem chi tiết sản phẩm ›</a></div>' +
        '<button type="button" class="c8-qa-close" data-qa-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
      '<div class="c8-qa-div"></div>' +
      (vs.length > 1 ? '<div class="c8-qa-label">PHÂN LOẠI</div><div class="c8-qa-chips">' + vs.map(function (v) { var av = S.onlineAvail(p, v.id); return '<button type="button" class="c8-qa-chip' + (v.id === qa.vid ? ' is-on' : '') + '" data-qa-v="' + esc(v.id) + '"' + (av ? '' : ' disabled') + '>' + esc(v.name) + '</button>'; }).join('') + '</div><div class="c8-qa-div"></div>' : '') +
      /* v2.4.3 — sản phẩm có màu sắc: chọn màu ngay trong sheet (mỗi màu là 1 dòng giỏ riêng) */
      ((p.shades || []).length > 1 ? '<div class="c8-qa-label">MÀU SẮC</div><div class="c8-qa-chips">' + p.shades.map(function (sd) { return '<button type="button" class="c8-qa-chip c8-qa-shade' + (sd.id === qa.shade ? ' is-on' : '') + '" data-qa-s="' + esc(sd.id) + '"' + (sd.out ? ' disabled' : '') + '><i style="background:' + esc(sd.hex) + '"></i>' + esc(sd.name) + '</button>'; }).join('') + '</div><div class="c8-qa-div"></div>' : '') +
      '<div class="c8-qa-qty"><span>Số lượng</span><button type="button" class="c8-qa-qbtn" data-qa-q="-1" aria-label="Bớt"' + (qa.qty <= 1 ? ' disabled' : '') + '>' + MINUS + '</button><b>' + qa.qty + '</b><button type="button" class="c8-qa-qbtn" data-qa-q="1" aria-label="Thêm">' + PLUS + '</button></div>' +
      '<button type="button" class="btn btn-primary btn-xl btn-block c8-qa-add" data-qa-add' + (ok ? '' : ' disabled') + '>Thêm vào giỏ · ' + S.fmt(unit * qa.qty) + '</button>';
  }
  function openQuick(pid, vid) {
    var p = S.product(pid); if (!p) return;
    if (!qa) buildQuick();
    qa.pid = pid; qa.vid = vid || firstVariant(pid); qa.qty = 1;
    var shs = p.shades || []; qa.shade = shs.length ? (p.defaultShade || (shs.filter(function (x) { return !x.out; })[0] || shs[0]).id) : '';
    paintQuick();
    qa.sh.classList.add('is-open'); qa.bd.classList.add('is-open'); qa.sh.setAttribute('aria-hidden', 'false');
  }
  window.c8QuickAdd = openQuick;
  window.c8CardQty = { sync: sync };
  window.c8SyncCardQty = sync;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);
})();
