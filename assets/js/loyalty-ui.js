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

  /* v2.4.3 — Lịch sử điểm theo Figma 53:32544: tổng kết (Đã tích · Đã đổi · Giao dịch), chip lọc, nhóm theo tháng,
     hàng: icon tròn 40 nền #F3F2F0 (Lucide 1.5) · tên Medium 14 · "dd/mm · hh:mm · nơi" 11 xám · điểm Bold 15 + số tiền 11.
     Dòng "Lên hạng …" (0 điểm) suy ra từ điểm tích luỹ vượt mốc hạng. */
  var PH_IC = {
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    cafe: '<path d="M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    award: '<path d="m15.48 12.89 1.52 8.55a.5.5 0 0 1-.81.47l-3.59-2.69a1 1 0 0 0-1.19 0l-3.6 2.69a.5.5 0 0 1-.8-.47l1.51-8.55"/><circle cx="12" cy="8" r="6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>'
  };
  function ico(k) { return '<span class="ph-ic2"><svg viewBox="0 0 24 24" aria-hidden="true">' + PH_IC[k] + '</svg></span>'; }
  function when(iso) {
    var d = new Date(iso);
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function place(t) {
    if (t.pending) return t.where || '';
    if (t.type === 'REDEEM_VOUCHER' || t.type === 'SPEND') return 'Ví ưu đãi';
    if (t.channel === 'cafe') return 'Tầng 2 Café';
    if (t.channel === 'retail') return /giao/i.test(t.where || '') ? 'Giao tận nơi' : 'Tầng 1 Beauty';
    return t.where || '';
  }
  function row(t) {
    var k, title = t.title, sub, filt = 'other';
    if (t.tierUp) { k = 'award'; sub = String(new Date(t.createdAt).getDate()).padStart(2, '0') + '/' + String(new Date(t.createdAt).getMonth() + 1).padStart(2, '0') + ' · Đạt ' + fmt(t.min) + ' điểm tích luỹ'; }
    else {
      if (t.pending) { k = 'clock'; filt = 'earn'; }
      else if (t.type === 'EARN') { k = t.channel === 'cafe' ? 'cafe' : 'bag'; filt = 'earn'; title = title || (t.ref && /refund/.test(t.ref) ? 'Hoàn điểm' : 'Tích điểm'); }
      else if (t.type === 'REDEEM_VOUCHER' || t.type === 'SPEND') { k = 'ticket'; filt = 'redeem'; title = title || 'Đổi điểm'; }
      else if (t.type === 'USE_VOUCHER') { k = 'ticket'; title = title || 'Dùng voucher điểm'; }
      else { k = 'undo'; title = title || (t.type === 'ADJUST' ? 'Trừ điểm do trả hàng' : 'Điều chỉnh điểm'); }
      sub = [when(t.createdAt), place(t)].filter(Boolean).join(' · ');
      if (t.offset) sub += ' · đã cấn trừ ' + fmt(t.offset) + ' điểm âm';
      if (t.owed) sub += ' · ' + fmt(t.owed) + ' điểm cấn trừ lần tích sau';
    }
    var p = t.points || 0;
    var pts = p > 0 ? '+' + fmt(p) : p < 0 ? '−' + fmt(-p) : '0';
    var muted = p < 0 || t.pending;
    return '<div class="ph-row2" data-f="' + filt + '">' + ico(k) +
      '<div class="ph-body2"><div class="ph-title2">' + title + '</div><div class="ph-sub2">' + sub + '</div></div>' +
      '<div class="ph-pts2"><b' + (muted ? ' class="is-muted"' : '') + '>' + pts + (t.pending ? ' <small>chờ</small>' : '') + '</b>' + (t.amount ? '<span>' + fmt(t.amount) + 'đ</span>' : '') + '</div></div>';
  }

  var phFilter = 'all';
  function paintHistory(st) {
    var host = document.querySelector('[data-point-history]');
    if (!host) return;
    var sub = document.getElementById('phSub'); if (sub) sub.textContent = fmt(st.balance) + ' điểm khả dụng';
    var tx = st.transactions.slice();
    var earned = 0, redeemed = 0;
    tx.forEach(function (t) { if (t.type === 'EARN' && t.points > 0) earned += t.points; else if ((t.type === 'REDEEM_VOUCHER' || t.type === 'SPEND') && t.points < 0) redeemed -= t.points; });
    /* mốc lên hạng: cộng dồn điểm tích theo thời gian */
    var L = window.COSMO8_LOYALTY, tiers = L && L.tiers ? L.tiers() : [];
    var asc = tx.filter(function (t) { return t.type === 'EARN' && t.points > 0; }).sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt); });
    var run = 0, ups = [];
    asc.forEach(function (t) { var before = run; run += t.points; tiers.forEach(function (tr) { if (tr.min > 0 && before < tr.min && run >= tr.min) ups.push({ tierUp: true, title: 'Lên hạng ' + tr.name, min: tr.min, points: 0, createdAt: new Date(Date.parse(t.createdAt) + 1000).toISOString() }); }); });
    var list = pendingOrders().concat(tx, ups).sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
    var groups = {}, order = [];
    list.forEach(function (t) {
      var d = new Date(t.createdAt), k = 'Tháng ' + (d.getMonth() + 1) + '/' + d.getFullYear();
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(t);
    });
    host.innerHTML =
      '<div class="ph-sum"><div><span>Đã tích</span><b>+' + fmt(earned) + '</b></div><div><span>Đã đổi</span><b>' + (redeemed ? '−' + fmt(redeemed) : '0') + '</b></div><div><span>Giao dịch</span><b>' + fmt(tx.length) + '</b></div></div>' +
      (st.debt > 0 ? '<div class="ph-debt">Đang có ' + fmt(st.debt) + ' điểm âm do đơn được hoàn tiền sau khi bạn đã dùng điểm. Số dư khả dụng là 0 cho tới khi điểm tích mới bù đủ.</div>' : '') +
      '<div class="ph-chips" role="tablist">' + [['all', 'Tất cả'], ['earn', 'Tích điểm'], ['redeem', 'Đổi điểm']].map(function (c) { return '<button type="button" role="tab" class="ph-chip' + (phFilter === c[0] ? ' is-on' : '') + '" data-ph-filter="' + c[0] + '" aria-selected="' + (phFilter === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      (order.length ? order.map(function (k) {
        return '<section class="ph-month"><p class="ph-month-label">' + k + '</p><div class="ph-list">' + groups[k].map(row).join('') + '</div></section>';
      }).join('') : '<div class="ph-empty">Chưa có giao dịch điểm</div>') + '<p class="ph-empty ph-empty-f" hidden>Không có giao dịch phù hợp</p>';
    applyPhFilter(host);
  }
  function applyPhFilter(host) {
    host.setAttribute('data-filter', phFilter);
    var any = false;
    Array.prototype.forEach.call(host.querySelectorAll('.ph-month'), function (m) {
      var vis = 0;
      Array.prototype.forEach.call(m.querySelectorAll('.ph-row2'), function (r) { var on = phFilter === 'all' || r.getAttribute('data-f') === phFilter; r.hidden = !on; if (on) vis++; });
      m.hidden = !vis; if (vis) any = true;
      var rows = [].filter.call(m.querySelectorAll('.ph-row2'), function (r) { return !r.hidden; });
      rows.forEach(function (r, i) { r.classList.toggle('is-last', i === rows.length - 1); });
    });
    var e = host.querySelector('.ph-empty-f'); if (e) e.hidden = any || !host.querySelector('.ph-month');
    Array.prototype.forEach.call(host.querySelectorAll('[data-ph-filter]'), function (b) { var on = b.getAttribute('data-ph-filter') === phFilter; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ph-filter]'); if (!b) return;
    phFilter = b.getAttribute('data-ph-filter'); var host = document.querySelector('[data-point-history]'); if (host) applyPhFilter(host);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
  window.addEventListener('pageshow', paint);
  window.addEventListener('storage', paint);
  window.COSMO8_LOYALTY_UI = { paint: paint };
})();
