/* v2.1.3 — Bộ đếm số lượng trên thẻ sản phẩm (Figma component "Stepper": 2 nút tròn 32 viền #E6E4E1 + số đậm 14).
   Dùng chung cho trang Sản phẩm và Trang chủ (Khám phá). Phần tử ảnh của thẻ mang data-cq-pid (+ data-cq-vid);
   chưa có trong giỏ → hiện nút + ; đã có → nút + đổi thành Stepper "− n +". Bớt về 0 thì bỏ khỏi giỏ. */
(function () {
  var S = window.shopState; if (!S) return;
  var MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 12h14"/></svg>';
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
        st.innerHTML = '<button type="button" data-q="-1" aria-label="Bớt 1">' + MINUS + '</button><b></b><button type="button" data-q="1" aria-label="Thêm 1">' + PLUS + '</button>';
        v.appendChild(st);
      }
      st.querySelector('b').textContent = n;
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
    if (t.classList.contains('c8-pcard-add') || +t.getAttribute('data-q') > 0) {
      var p = S.product(pid);
      if (p && p.inStock === false) { if (window.appToast) window.appToast.error('Sản phẩm tạm hết hàng'); return; }
      S.addToCart(pid, v.dataset.cqVid || firstVariant(pid), 1);
      if (t.classList.contains('c8-pcard-add') && window.appToast) window.appToast.success('Đã thêm vào giỏ hàng');
    } else {
      var c = S.cart(), l = c.filter(function (x) { return x.productId === pid; })[0];
      if (l) { l.qty -= 1; if (l.qty <= 0) c.splice(c.indexOf(l), 1); S.saveCart(c); }
    }
    badge(); sync();
  }, true);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (k) { document.addEventListener(k, function (e) { if (e.target.closest && e.target.closest('.c8-qty-step, .c8-pcard-add')) e.stopPropagation(); }, true); });
  /* Mọi đường thêm vào giỏ (kể cả sheet chọn phân loại) đều cập nhật bộ đếm. */
  ['addToCart', 'saveCart'].forEach(function (k) { var f = S[k]; S[k] = function () { var r = f.apply(this, arguments); setTimeout(sync, 0); return r; }; });
  window.c8CardQty = { sync: sync };
  window.c8SyncCardQty = sync;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);
})();
