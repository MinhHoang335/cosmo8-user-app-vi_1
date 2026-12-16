/* v2.4.1 — Màn "Hạng thành viên" theo Figma 53:32384: điểm xét hạng 12 tháng, thanh tiến độ tới hạng kế,
   chỉ số (tích điểm · quy đổi · hạn điểm), quyền lợi hạng hiện tại (SRS BR-LOY-13), cách xét hạng, liên kết.
   Khi đang "xem thử hạng (demo)" thì cả màn hiển thị theo hạng demo. */
(function () {
  var L = window.COSMO8_LOYALTY; if (!L) return;
  var DEMO_PTS = { star: 60, moon: 180, venus: 550, sun: 1240, galaxy: 2350 };
  function f(n) { return Number(n || 0).toLocaleString('vi-VN'); }
  function $(id) { return document.getElementById(id); }
  function render() {
    var tiers = L.tiers(), st = L.getState(), demo = '';
    try { demo = localStorage.getItem('cosmo8-demo-tier') || ''; } catch (e) {}
    var life = demo && DEMO_PTS[demo] != null ? DEMO_PTS[demo] : (st.lifetime || 0);
    var bal = demo && DEMO_PTS[demo] != null ? DEMO_PTS[demo] : (st.balance || 0);
    var idx = 0; tiers.forEach(function (t, i) { if (life >= t.min) idx = i; });
    var cur = tiers[idx], nx = tiers[idx + 1];
    var pct = nx ? Math.max(0, Math.min(100, (life - cur.min) / (nx.min - cur.min) * 100)) : 100;
    $('memLife').textContent = f(life) + ' điểm';
    $('memToNext').textContent = nx ? 'Còn ' + f(nx.min - life) + ' điểm lên ' + nx.name : 'Bạn đang ở hạng cao nhất';
    $('memBar').style.width = pct + '%';
    $('memFrom').textContent = cur.name + ' · ' + f(cur.min);
    $('memTo').textContent = nx ? nx.name + ' · ' + f(nx.min) : '';
    $('memValue').textContent = '≈ ' + f(L.vndForPoints ? L.vndForPoints(bal) : bal * 100) + 'đ';
    $('memBenTitle').textContent = 'Quyền lợi hạng ' + cur.name;
    var ben = (cur.benefits || []).slice();
    if (idx > 0) ben.push(idx === 1 ? 'Dùng AI Curator miễn phí' : 'Nhận thông tin khuyến mãi sớm, dùng AI Curator miễn phí');
    $('memBen').innerHTML = ben.map(function (b) { return '<li>' + b + '</li>'; }).join('');
    var box = $('tierDemo'), links = document.querySelector('.c8-mem-links');
    if (box && links && box.previousElementSibling !== links) links.insertAdjacentElement('afterend', box);
  }
  function run() { setTimeout(render, 0); }
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  document.addEventListener('click', function (e) { if (e.target.closest('[data-demo-tier]')) setTimeout(render, 30); });
})();
