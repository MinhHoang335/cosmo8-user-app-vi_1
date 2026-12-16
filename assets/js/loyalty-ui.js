/* COSMO8 — one loyalty balance for every screen (home, membership, personal, QR card, benefits, point history). */
(function () {
  var L = window.COSMO8_LOYALTY;
  if (!L) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('vi-VN'); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var TIER_CLS = ['star', 'moon', 'venus', 'sun', 'galaxy', 'silver', 'gold', 'diamond'];
  /* v2.4.0 — 5 hạng: mốc trên thanh tiến độ đặt CÁCH ĐỀU (Figma), vị trí hiện tại nội suy giữa 2 mốc kề nhau. */
  function railPos(tiers, lifetime) {
    var n = tiers.length - 1, i = 0;
    for (var k = 0; k < tiers.length; k++) if (lifetime >= tiers[k].min) i = k;
    if (i >= n) return 100;
    var a = tiers[i].min, b = tiers[i + 1].min;
    return (i + Math.min(1, (lifetime - a) / (b - a))) / n * 100;
  }

  function swapTier(el, prefix, key) {
    TIER_CLS.forEach(function (k) { el.classList.remove(prefix + k); });
    el.classList.add(prefix + key);
  }

  function paint() {
    var st = L.getState();
    var t = L.tier();
    var tiers = L.tiers();
    var top = tiers[tiers.length - 1].min;
    var pct = t.next ? Math.round((t.lifetime - t.min) / (t.next.min - t.min) * 100) : 100;
    var nextText = t.next ? 'Còn ' + fmt(t.toNext) + ' điểm để lên hạng ' + t.next.name : 'Bạn đang ở hạng cao nhất';

    // Home tier band
    $$('.tier-band').forEach(function (el) {
      swapTier(el, 'tier-', t.key);
      el.setAttribute('aria-label', 'Hạng ' + t.name + ' — xem thành viên');
      var n = el.querySelector('.tier-band-name'); if (n) n.textContent = 'Hạng ' + t.name;
      var p = el.querySelector('.tier-band-points strong'); if (p) p.textContent = fmt(st.balance);
      var ps = el.querySelector('.tier-band-points span'); if (ps) ps.textContent = 'điểm';
      var note = el.querySelector('.tier-band-note'); if (note) note.textContent = 'Điểm khả dụng · tích lũy ' + fmt(t.lifetime);
      var cta = el.querySelector('.tier-band-cta'); if (cta) cta.textContent = nextText;
      /* v1.7 — thẻ hạng kiểu Figma (member card Erewhon): tên hạng không kèm chữ "Hạng", số điểm còn thiếu in đậm. */
      if (el.classList.contains('c8-tier')) {
        if (n) n.textContent = t.name;
        if (cta) cta.innerHTML = t.next ? 'Còn <b>' + fmt(t.toNext) + '</b> điểm lên ' + t.next.name : 'Bạn đang ở hạng cao nhất';
      }
      var fill = el.querySelector('.tier-rail-fill'); if (fill) fill.style.width = railPos(tiers, t.lifetime) + '%';
      /* v2.1.0 — Figma: mốc hạng đặt đúng tỉ lệ điểm (Bạc 0 · Vàng 50% · Kim cương cuối), chấm "vị trí hiện tại" 12px trên vạch. */
      var track = el.querySelector('.tier-rail-track');
      if (track && el.classList.contains('c8-tier')) {
        track.querySelectorAll('.tr-dot, .tr-cur').forEach(function (d) { d.remove(); });
        var cur = railPos(tiers, t.lifetime);
        tiers.forEach(function (tr, i) {
          var d = document.createElement('span'); d.className = 'tr-dot' + (i === 0 ? ' is-first' : i === tiers.length - 1 ? ' is-last' : '') + (t.lifetime >= tr.min ? '' : ' is-ahead');
          d.style.left = (i / (tiers.length - 1) * 100) + '%'; track.appendChild(d);
        });
        if (cur > 0 && cur < 100) { var c = document.createElement('span'); c.className = 'tr-cur'; c.style.left = cur + '%'; track.appendChild(c); }
      }
      el.querySelectorAll('.tier-step').forEach(function (s, i) {
        var tr = tiers[i]; if (!tr) return;
        s.querySelector('.tier-step-name').textContent = tr.name;
        s.querySelector('.tier-step-goal').textContent = fmt(tr.min);
        s.classList.toggle('is-passed', t.lifetime >= tr.min && tr.key !== t.key);
        s.classList.toggle('is-current', tr.key === t.key);
      });
    });

    // Member cards (membership + personal) — v1.8.9: thẻ 3 hạng theo thiết kế (Bạc bạc ánh kim · Vàng vàng ánh kim · Kim cương đen).
    // Demo đổi hạng (màn Hội viên): chỉ đổi giao diện thẻ + điểm mẫu, không đụng dữ liệu điểm thật.
    var demoKey = ''; try { demoKey = localStorage.getItem('cosmo8-demo-tier') || ''; } catch (e) {}
    var demoTier = demoKey ? tiers.filter(function (x) { return x.key === demoKey; })[0] : null;
    var DEMO_PTS = { star: 60, moon: 180, venus: 550, sun: 1240, galaxy: 2350 };
    var ct = demoTier || t, cardPts = demoTier ? DEMO_PTS[demoTier.key] : st.balance;
    var ctIdx = tiers.map(function (x) { return x.key; }).indexOf(ct.key), ctNext = tiers[ctIdx + 1];
    var caption = ct.name.toUpperCase() + ' · ' + (ctNext ? fmt(ct.min) + ' – ' + fmt(ctNext.min - 1) + ' điểm' : 'từ ' + fmt(ct.min) + ' điểm') + ' · 10.000đ = 1 điểm'; /* v2.4.1 — mọi hạng cùng mức tích điểm (SRS) */
    $$('.mcard:not(.tier-card)').forEach(function (el) {
      swapTier(el, 'mcard-', ct.key);
      var tier = el.querySelector('.mcard-tier'); if (tier) tier.textContent = ct.name.toUpperCase();
      var lab = el.querySelector('.mcard-label'); if (lab) lab.textContent = 'Điểm khả dụng';
      var v = el.querySelector('.mcard-value strong'); if (v) v.textContent = fmt(cardPts);
      var cap = el.nextElementSibling && el.nextElementSibling.classList.contains('mcard-caption') ? el.nextElementSibling : null;
      if (!cap) { cap = document.createElement('div'); cap.className = 'mcard-caption'; el.parentNode.insertBefore(cap, el.nextSibling); }
      cap.textContent = caption + (demoTier ? ' · đang xem thử' : '');
      var vs = el.querySelector('.mcard-value span'); if (vs) vs.textContent = 'điểm';
      var fill = el.querySelector('.mcard-fill'); if (fill) fill.style.width = pct + '%';
      var nx = el.querySelector('.mcard-next'); if (nx) nx.textContent = nextText;
    });

    // Demo đổi hạng thẻ — chỉ trên màn Hội viên
    var rw = document.querySelector('.rw-card');
    if (rw && !document.getElementById('tierDemo')) {
      var box = document.createElement('div'); box.className = 'tier-demo'; box.id = 'tierDemo';
      box.innerHTML = '<span>Xem thử hạng thẻ (demo)</span><div class="tier-demo-seg" role="group" aria-label="Xem thử hạng thẻ">' +
        [['', 'Thật'], ['star', 'Star'], ['moon', 'Moon'], ['venus', 'Venus'], ['sun', 'Sun'], ['galaxy', 'Galaxy']].map(function (o) { return '<button type="button" data-demo-tier="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
      var capEl = rw.nextElementSibling && rw.nextElementSibling.classList.contains('mcard-caption') ? rw.nextElementSibling : rw;
      capEl.parentNode.insertBefore(box, capEl.nextSibling);
      box.addEventListener('click', function (e) {
        var b2 = e.target.closest('[data-demo-tier]'); if (!b2) return;
        try { var k = b2.getAttribute('data-demo-tier'); if (k) localStorage.setItem('cosmo8-demo-tier', k); else localStorage.removeItem('cosmo8-demo-tier'); } catch (err) {}
        paint();
      });
    }
    $$('[data-demo-tier]').forEach(function (b3) { b3.classList.toggle('is-active', b3.getAttribute('data-demo-tier') === demoKey); });

    // QR card
    $$('.qr-points-value').forEach(function (el) { el.textContent = fmt(st.balance) + ' ✦'; });

    // Benefits: tier cards in order Bạc / Vàng / Kim cương
    $$('.tier-card').forEach(function (el, i) {
      var tr = tiers[i]; if (!tr) return;
      var badge = el.querySelector('.tier-card-badge'); if (!badge) return;
      if (tr.key === t.key) badge.textContent = '✦ Hạng hiện tại';
      else if (t.lifetime >= tr.min) badge.textContent = '✓ Đã đạt';
      else badge.textContent = '🔒 Còn ' + fmt(tr.min - t.lifetime) + ' điểm';
    });

    paintHistory(st);
    paintExpiry(st);
  }

  /* Nhắc voucher đổi điểm sắp hết hạn (≤ 3 ngày) — trang chủ & ưu đãi. */
  function paintExpiry(st) {
    var host = document.querySelector('.tier-band') || document.querySelector('.promotion-content');
    if (!host) return;
    var warn = (L.policy && L.policy.expiryWarnDays) || 3;
    var soon = st.vouchers.filter(function (v) { var d = L.daysLeft(v); return !v.used && !L.isExpired(v) && d != null && d <= warn; });
    var el = document.getElementById('voucherExpiryBanner');
    if (!soon.length) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('a'); el.id = 'voucherExpiryBanner'; el.className = 'voucher-expiry-banner';
      el.href = '../promotions/promotions.html';
      if (host.classList.contains('tier-band')) host.insertAdjacentElement('afterend', el); else host.insertBefore(el, host.firstChild);
    }
    var min = Math.min.apply(null, soon.map(function (v) { return Math.max(0, L.daysLeft(v)); }));
    var sum = soon.reduce(function (a, v) { return a + L.vndForPoints(v.points || 0); }, 0);
    el.innerHTML = '<span aria-hidden="true">⏰</span><span><strong>' + soon.length + ' voucher đổi điểm (' + fmt(sum) + 'đ) sắp hết hạn</strong> — còn ' + (min ? min + ' ngày' : 'dưới 1 ngày') + '. Dùng cho đơn cafe hoặc mỹ phẩm trước khi hết hạn.</span>';
  }

  /* ---------- Point history ---------- */
  function readJson(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function pendingOrders() {
    var out = [];
    var cafe = readJson('cosmo8-cafe-orders-v2');
    (Array.isArray(cafe) ? cafe : (cafe && cafe.orders) || []).forEach(function (o) {
      if (!o || o.pointsCredited || !o.pointsEarned) return;
      if (['cancelled', 'awaiting_payment', 'done'].indexOf(o.status) >= 0) return;
      out.push({ pending: true, points: o.pointsEarned, title: 'Đơn cafe ' + o.id, channel: 'cafe', amount: o.total, where: 'Cộng khi đơn hoàn thành', createdAt: o.createdAt });
    });
    var shop = readJson('cosmo8-shop-orders-v1');
    (Array.isArray(shop) ? shop : (shop && shop.orders) || []).forEach(function (o) {
      if (!o || o.pointsCredited || !o.totals || !o.totals.pointsEarned) return;
      if (['cancelled', 'awaiting_payment', 'done'].indexOf(o.status) >= 0) return;
      if (o.payment && o.payment.status === 'pending') return;
      out.push({ pending: true, points: o.totals.pointsEarned, title: 'Đơn mỹ phẩm ' + o.id, channel: 'retail', amount: o.totals.total, where: 'Cộng khi nhận hàng', createdAt: o.createdAt });
    });
    return out;
  }

  function when(iso) {
    var d = new Date(iso), now = new Date();
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var day = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
    if (day === 0) return 'Hôm nay, ' + hm;
    if (day === 1) return 'Hôm qua, ' + hm;
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ', ' + hm;
  }

  function row(t) {
    var kind, ic, cls, title = t.title, sub = t.where || '';
    if (t.offset) sub = (sub ? sub + ' · ' : '') + 'đã cấn trừ ' + fmt(t.offset) + ' điểm âm';
    if (t.pending) { kind = 'pending'; ic = '⏳'; cls = 'adjust'; }
    else if (t.type === 'EARN') { kind = 'earn ' + (t.channel || ''); ic = t.channel === 'cafe' ? '☕' : '🛍️'; cls = t.channel === 'cafe' ? 'cafe' : 'retail'; title = title || (t.ref && /refund/.test(t.ref) ? 'Hoàn điểm' : 'Tích điểm'); }
    else if (t.type === 'REDEEM_VOUCHER' || t.type === 'SPEND') { kind = 'spend'; ic = '🎁'; cls = 'redeem'; title = title || 'Đổi điểm'; }
    else if (t.type === 'RETURN_VOUCHER') { kind = 'adjust'; ic = '↩︎'; cls = 'adjust'; }
    else if (t.type === 'ADJUST') { kind = 'spend'; ic = '↩︎'; cls = 'adjust'; title = title || 'Trừ điểm do trả hàng'; if (t.owed) sub = (sub ? sub + ' · ' : '') + fmt(t.owed) + ' điểm cấn trừ vào lần tích sau'; }
    else if (t.type === 'USE_VOUCHER') { kind = 'adjust'; ic = '🏷️'; cls = 'adjust'; title = title || 'Dùng voucher điểm'; }
    else { kind = 'adjust'; ic = '⚖️'; cls = 'adjust'; title = title || 'Điều chỉnh điểm'; }
    var pts = t.points ? (t.points > 0 ? '+' : '−') + fmt(Math.abs(t.points)) : '';
    var valCls = t.pending ? 'pending' : (t.points > 0 ? 'earn' : 'spend');
    return '<div class="ph-row" data-type="' + kind + '"><span class="ph-ic ' + cls + '">' + ic + '</span>' +
      '<div class="ph-body"><div class="ph-title">' + title + '</div><div class="ph-sub">' + when(t.createdAt) + (sub ? ' · ' + sub : '') + '</div></div>' +
      '<div class="ph-pts">' + (pts ? '<div class="ph-val ' + valCls + '">' + pts + (t.pending ? ' <small>chờ</small>' : '') + '</div>' : '') +
      (t.amount ? '<div class="ph-amt">' + fmt(t.amount) + 'đ</div>' : '') + '</div></div>';
  }

  function paintHistory(st) {
    var host = document.querySelector('[data-point-history]');
    if (!host) return;
    var tx = st.transactions.slice();
    var earned = 0, redeemed = 0;
    tx.forEach(function (t) { if (t.points > 0) earned += t.points; else if (t.points < 0) redeemed -= t.points; });
    var list = pendingOrders().concat(tx).sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
    var groups = {};
    var order = [];
    list.forEach(function (t) {
      var d = new Date(t.createdAt), k = 'Tháng ' + (d.getMonth() + 1) + '/' + d.getFullYear();
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(t);
    });
    host.innerHTML =
      '<div class="ph-stats">' +
        '<div class="ph-stat"><div class="ph-stat-value">' + fmt(st.balance) + '</div><div class="ph-stat-label">Khả dụng</div></div>' +
        '<div class="ph-stat"><div class="ph-stat-value earn">+' + fmt(earned) + '</div><div class="ph-stat-label">Đã tích</div></div>' +
        '<div class="ph-stat"><div class="ph-stat-value spend">−' + fmt(redeemed) + '</div><div class="ph-stat-label">Đã đổi</div></div>' +
      '</div>' +
      (st.debt > 0 ? '<div class="ph-debt">Đang có ' + fmt(st.debt) + ' điểm âm do đơn được hoàn tiền sau khi bạn đã dùng điểm. Số dư khả dụng là 0 cho tới khi điểm tích mới bù đủ phần này.</div>' : '') +
      (order.length ? order.map(function (k) {
        return '<div class="ph-group"><div class="month-divider">' + k + '</div><div class="ph-card">' + groups[k].map(row).join('') + '</div></div>';
      }).join('') : '<div class="ph-empty">Chưa có giao dịch điểm</div>');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
  window.addEventListener('pageshow', paint);
  window.addEventListener('storage', paint);
  window.COSMO8_LOYALTY_UI = { paint: paint };
})();
