/* v2.4.1 — Màn "Các hạng thành viên" (Figma 53:32455): 5 hạng theo SRS BR-LOY-01/13, đánh dấu hạng hiện tại
   (theo hạng demo nếu đang xem thử ở màn Hạng thành viên). Thay 3 tab Bạc/Vàng/Kim cương cũ. */
(function () {
  function f(n) { return Number(n || 0).toLocaleString('vi-VN'); }
  function render() {
    var L = window.COSMO8_LOYALTY, box = document.getElementById('tierList'); if (!L || !box) return;
    var tiers = L.tiers(), cur = L.tier().key, demo = '';
    try { demo = localStorage.getItem('cosmo8-demo-tier') || ''; } catch (e) {}
    if (demo) cur = demo;
    box.innerHTML = tiers.map(function (t) {
      var sub = t.min === 0 ? '0 điểm · ' + (t.note || 'khi đăng ký thành viên') : 'Từ ' + f(t.min) + ' điểm · chi tiêu ≈ ' + f(t.min * 10000) + 'đ';
      return '<article class="c8-tier-item' + (t.key === cur ? ' is-current' : '') + '"><div class="c8-tier-item-head"><div><h2>' + t.name + '</h2><p>' + sub + '</p></div>' + (t.key === cur ? '<span class="c8-tier-now">Hạng hiện tại</span>' : '') + '</div><ul>' + (t.benefits || []).map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul></article>';
    }).join('');
  }
  if (document.readyState === 'complete') render(); else window.addEventListener('load', render);
})();
