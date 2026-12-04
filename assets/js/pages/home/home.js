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
    var CAT = { serum: 'Serum', toner: 'Toner', cream: 'Kem dưỡng', sunscreen: 'Chống nắng', mask: 'Mặt nạ', cleanser: 'Sữa rửa mặt', essence: 'Tinh chất', exfoliator: 'Tẩy tế bào chết', tools: 'Dụng cụ' };
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function price(p) { var n = parseInt(String(p.price).replace(/[^\d]/g, ''), 10) || 0; return n.toLocaleString('vi-VN') + 'đ'; }
    host.innerHTML = P.all().filter(function (p) { return p.image; }).slice(0, 8).map(function (p) {
      var href = '../products/product-detail.html?product=' + encodeURIComponent(p.id);
      return '<a class="c8-pcard" href="' + href + '"><span class="c8-pcard-tile"><span class="c8-pcard-tag">' + esc(CAT[p.category] || p.category || '') + '</span>' + (p.image ? '<img class="c8-pcard-img" src="' + esc(p.image) + '" alt="" loading="lazy">' : '<span class="cosmetic-bottle ' + esc(p.shape || 'bottle') + '"></span>') +
        '<span class="c8-pcard-add" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></span></span>' +
        '<span class="c8-pcard-brand">' + esc(p.brand) + '</span><span class="c8-pcard-name">' + esc(p.name) + '</span><span class="c8-pcard-price">' + price(p) + '</span></a>';
    }).join('');
  })();
