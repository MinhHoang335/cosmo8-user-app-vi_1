  /* Explore h-scroll:
     Initial gutter on both ends matching top banner.
     Use padding + scroll-padding so on load and after snap it stays inset.
     During drag it can go full bleed.
  */
  (function () {
    var scroll = document.querySelector('.h-scroll');
    if (!scroll) return;

    // Force initial position after layout so the left gutter (padding) is respected on fresh load
    function forceInitialGutter() {
      scroll.scrollLeft = 0;
    }
    requestAnimationFrame(forceInitialGutter);
    // extra safety for snap on some browsers
    setTimeout(forceInitialGutter, 50);
  })();

  /* Reflect the saved profile name (written by Edit profile → cosmo8-profile). */
  (function () {
    try {
      var p = JSON.parse(window.localStorage.getItem('cosmo8-profile'));
      if (!p || !p.name) return;
      var name = p.name.trim();
      if (!name) return;
      var greet = document.querySelector('.greeting-name');
      if (greet) greet.textContent = 'Chào ' + name;
      var avatar = document.querySelector('.avatar');
      if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
    } catch (e) {}
  })();


  /* v1.7 — Figma home/ProductCard: rail "Khám phá mỹ phẩm" (tile xám #F3F2F0, nhãn danh mục, nút thêm nhanh, thương hiệu · tên · giá). */
  (function () {
    var host = document.getElementById('homeProducts');
    var P = window.COSMO8_PRODUCTS;
    if (!host || !P || !P.all) return;
    var CAT = { serum: 'Serum', toner: 'Toner', cream: 'Kem dưỡng', sunscreen: 'Chống nắng', mask: 'Mặt nạ', cleanser: 'Sữa rửa mặt', essence: 'Tinh chất', exfoliator: 'Tẩy tế bào chết', tools: 'Dụng cụ', lip: 'Son', cushion: 'Cushion', eye: 'Mắt', body: 'Cơ thể' };
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function price(p) { var n = parseInt(String(p.price).replace(/[^\d]/g, ''), 10) || 0; return n.toLocaleString('vi-VN') + 'đ'; }
    /* v2.1.0 — thứ tự theo Figma: PDRN Serum · Heartleaf Toner · 3CE Gummy Tint, rồi các sản phẩm còn lại. */
    var FIRST = ['beauty-of-joseon-glow-deep-serum-rice-arbutin', 'anua-heartleaf-77-soothing-toner', 'laneige-lip-sleeping-mask-berry'];
    var list = P.all().filter(function (p) { return p.image; });
    list.sort(function (a, b) { var ia = FIRST.indexOf(a.id), ib = FIRST.indexOf(b.id); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    host.innerHTML = list.slice(0, 8).map(function (p) {
      var href = '../products/product-detail.html?product=' + encodeURIComponent(p.id);
      return '<a class="c8-pcard" href="' + href + '"><span class="c8-pcard-tile" data-cq-pid="' + esc(p.id) + '"><span class="c8-pcard-tag">' + esc(CAT[p.category] || p.category || '') + '</span>' + (p.image ? '<img class="c8-pcard-img" src="' + esc(p.image) + '" alt="" loading="lazy">' : '<span class="cosmetic-bottle ' + esc(p.shape || 'bottle') + '"></span>') +
        '<span class="c8-pcard-add" role="button" tabindex="0" aria-label="Thêm vào giỏ"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></span></span>' +
        '<span class="c8-pcard-brand">' + esc(p.brand) + '</span><span class="c8-pcard-name">' + esc(p.name) + '</span><span class="c8-pcard-price">' + price(p) + '</span></a>';
    }).join('');
  })();

/* v2.1.0 — Figma "Featured carousel": banner giữa canh tâm (lề 30), hai bên lộ banner trước/sau. Mở màn ở banner thứ 2 (Your Lens). */
(function () {
  var rail = document.querySelector('.c8-banner-rail'); if (!rail) return;
  function center() { var b = rail.children[1]; if (b) rail.scrollLeft = b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2; }
  requestAnimationFrame(center); setTimeout(center, 60);
})();
