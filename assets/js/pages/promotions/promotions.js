  (function () {
    /* LY51a (2026-10-06): the redeem cards are GENERATED from the published policy —
       first card = one step, each next card = one more step, last card = the cap.
       Value = points × rate. No reward catalog, no hand-typed name or description. */
    /* v5: mỗi mức đổi điểm có trạng thái rõ ràng — ĐỔI ĐƯỢC (viền xanh, badge ✓) hoặc CHƯA ĐỦ ĐIỂM
       (xám, khóa, thanh tiến độ + số điểm còn thiếu). Trạng thái được vẽ lại tại chỗ sau mỗi lần đổi. */
    function paintRedeemStates() {
      var list = document.getElementById('redeemLevels');
      if (!list || !window.COSMO8_LOYALTY) return;
      var balance = window.COSMO8_LOYALTY.getState().balance;
      var ok = 0, lock = 0;
      list.querySelectorAll('.promotion-ticket[data-points]').forEach(function (t) {
        var pts = +t.getAttribute('data-points');
        var missing = Math.max(0, pts - balance);
        var can = missing === 0;
        if (can) ok++; else lock++;
        t.classList.toggle('is-redeemable', can);
        t.classList.toggle('is-locked', !can);
        t.setAttribute('data-missing', String(missing));
        t.setAttribute('aria-label', (can ? 'Đổi được: ' : 'Chưa đủ điểm: ') + t.querySelector('.promotion-ticket-title').textContent);
        var desc = t.querySelector('.promotion-ticket-desc');
        desc.textContent = can ? '' : 'Thiếu ' + missing.toLocaleString('vi-VN') + ' điểm'; desc.hidden = can;
        t.querySelector('.redeem-state').innerHTML = can ? 'Đổi được' : 'Chưa đủ điểm';
        t.querySelector('.redeem-progress > i').style.width = Math.min(100, Math.round(balance / pts * 100)) + '%';
        t.querySelector('.redeem-progress').hidden = can;
        /* nhóm: đổi được lên trước, chưa đủ điểm xuống sau (giữ thứ tự điểm tăng dần trong từng nhóm) */
        list.appendChild(t);
      });
      var lockHead = document.getElementById('redeemLockHead');
      var firstLocked = list.querySelector('.promotion-ticket.is-locked');
      list.querySelectorAll('.promotion-ticket.is-locked').forEach(function (t) { list.appendChild(t); });
      if (lockHead) { lockHead.hidden = !lock || !ok; if (lock) list.insertBefore(lockHead, list.querySelector('.promotion-ticket.is-locked')); }
      var legend = document.getElementById('redeemLegend');
      if (legend) legend.remove();
    }
    window.paintRedeemStates = paintRedeemStates;

    (function buildRedeemLevels() {
      var list = document.getElementById('redeemLevels');
      if (!list || !window.COSMO8_LOYALTY || !window.COSMO8_LOYALTY.levels) return;
      var levels = window.COSMO8_LOYALTY.levels();
      list.querySelectorAll('.promotion-ticket').forEach(function (n) { n.remove(); });
      var legend = document.createElement('div'); legend.className = 'redeem-legend'; legend.id = 'redeemLegend'; list.appendChild(legend);
      var lockHead = document.createElement('div'); lockHead.className = 'redeem-group-title'; lockHead.id = 'redeemLockHead'; lockHead.textContent = 'Chưa đủ điểm'; list.appendChild(lockHead);
      levels.forEach(function (level) {
        var short = level.vnd >= 1000 ? Math.round(level.vnd / 1000) + 'k' : String(level.vnd);
        var article = document.createElement('article');
        article.className = 'promotion-ticket';
        article.setAttribute('role', 'button');
        article.setAttribute('tabindex', '0');
        article.setAttribute('data-voucher-id', 'level-' + level.points);
        article.setAttribute('data-points', String(level.points));
        article.innerHTML =
          '<div class="promotion-ticket-stub"><div class="promotion-ticket-value">' + short + '</div>' +
          '<div class="promotion-ticket-unit">VND</div></div>' +
          '<div class="promotion-ticket-body">' +
          '<div class="promotion-ticket-title">Voucher ' + level.vnd.toLocaleString('vi-VN') + ' ₫</div>' +
          '<div class="promotion-ticket-meta">' + level.points.toLocaleString('vi-VN') + ' điểm</div>' +
          '<div class="promotion-ticket-desc"></div>' +
          '<div class="redeem-progress"><i></i></div>' +
          '<span class="redeem-state"></span>' +
          '</div>';
        list.appendChild(article);
      });
      var count = document.getElementById('redeemLevelCount');
      if (count) count.textContent = String(levels.length);
      paintRedeemStates();
    })();

    var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-promo-mode]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.promotion-panel'));
    var actionCards = Array.prototype.slice.call(document.querySelectorAll('[data-promo-action]'));
    var tickets = Array.prototype.slice.call(document.querySelectorAll('.promotion-ticket'));
    var detail = document.getElementById('voucherDetail');
    var detailBackdrop = document.getElementById('voucherDetailBackdrop');
    var detailClose = document.getElementById('voucherDetailClose');
    var detailTitle = document.getElementById('voucherDetailTitle');
    var detailDesc = document.getElementById('voucherDetailDesc');
    var detailMeta = document.getElementById('voucherDetailMeta');
    var detailProgram = document.getElementById('voucherDetailProgram');
    var detailTerms = document.getElementById('voucherDetailTerms');
    var detailCta = document.getElementById('voucherDetailCta');
    var detailExpiry = document.getElementById('voucherDetailExpiry');
    var detailCard = document.getElementById('voucherDetailCard');
    var activeMode = 'offers';
    var detailMode = 'offers';
    var detailName = '';
    var detailValue = '';
    var detailOfferId = '';
    var detailPoints = 0;

    function loyaltyState() {
      return window.COSMO8_LOYALTY ? window.COSMO8_LOYALTY.getState() : { balance: 0, vouchers: [] };
    }

    function paintBalance() {
      var value = document.querySelector('.promotion-points-value');
      if (value) value.textContent = loyaltyState().balance.toLocaleString('vi-VN');
      var sheetValue = document.getElementById('redeemBalance');
      if (sheetValue) sheetValue.textContent = loyaltyState().balance.toLocaleString('vi-VN');
    }

    function syncPanels() {
      modeButtons.forEach(function (button) {
        var active = button.dataset.promoMode === activeMode;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      panels.forEach(function (panel) {
        var modeMatch = panel.dataset.promoPanel === activeMode;
        panel.classList.toggle('is-active', modeMatch);
      });

      actionCards.forEach(function (card) {
        card.classList.toggle('is-active', card.dataset.promoAction === activeMode);
      });
    }

    modeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        activeMode = button.dataset.promoMode;
        syncPanels();
      });
    });

    function normalizeExpiry(meta) {
      if (!meta) return '31/07/2026 23:59';
      if (meta.indexOf('Jul 14') >= 0) return '14/07/2026 23:59';
      if (meta.indexOf('Jul 18') >= 0) return '18/07/2026 23:59';
      return '31/07/2026 23:59';
    }

    function setTerms(mode) {
      var terms = mode === 'redeem'
        ? [
            'Points are deducted after the voucher is issued.',
            'Voucher is valid for one checkout only.',
            'Cannot be exchanged for cash or transferred.',
            'Show your member code at the counter — the voucher applies automatically.'
          ]
        : [
            'Show your member code at the counter — the offer applies automatically.',
            'Valid for one use only and cannot be exchanged for cash.',
            'Cannot be combined with selected campaigns unless stated.',
            'Available at participating COSMO8 retail and cafe counters.'
          ];
      detailTerms.innerHTML = terms.map(function (term) {
        return '<li>' + term + '</li>';
      }).join('');
    }

    function openDetail(ticket) {
      var title = ticket.querySelector('.promotion-ticket-title');
      var desc = ticket.querySelector('.promotion-ticket-desc');
      var meta = ticket.querySelector('.promotion-ticket-meta');
      var mode = ticket.closest('[data-promo-panel]')?.dataset.promoPanel || activeMode;
      var value = ticket.querySelector('.promotion-ticket-value');
      detailMode = mode;
      detailName = title ? title.textContent.trim() : 'COSMO8 offer';
      detailValue = value ? value.textContent.trim() : '';
      detailPoints = parseInt((meta ? meta.textContent : '').replace(/[^0-9]/g, ''), 10) || 0;
      detailOfferId = ticket.getAttribute('data-voucher-id') ||
        detailName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      detailTitle.textContent = title ? title.textContent.trim() : 'COSMO8 offer';
      detailDesc.textContent = desc ? desc.textContent.trim() : 'Use this offer at checkout.';
      detailMeta.textContent = meta ? meta.textContent.trim() : '';
      detailExpiry.textContent = normalizeExpiry(detailMeta.textContent);
      detailProgram.textContent = mode === 'redeem' ? 'POINT REWARD VOUCHER' : 'KHUYẾN MÃI · TỰ ĐỘNG ÁP DỤNG';
      /* 2026-10-02 (BR-06 PV1h): ưu đãi ở tab Offers CHỈ ĐỂ XEM — chi tiết ⛔ nút hành động nào.
         Nút chỉ còn ở tab Redeem (đổi điểm). */
      detailCta.hidden = mode !== 'redeem';
      detailCta.textContent = 'Redeem now';
      detailCta.disabled = false;
      if (mode === 'redeem' && ticket.classList.contains('is-locked')) {
        detailCta.disabled = true;
        detailCta.textContent = 'Chưa đủ điểm · thiếu ' + (+ticket.getAttribute('data-missing')).toLocaleString('vi-VN') + ' điểm';
      } else if (mode === 'redeem') {
        detailCta.textContent = 'Đổi ngay';
      }
      detailCta.classList.remove('voucher-detail-cta-ghost');
      setTerms(mode);

      detailCard.classList.remove('is-flipped');   /* always open on the front face */
      detail.classList.add('is-open');
      detailBackdrop.classList.add('is-open');
    }

    function closeDetail() {
      detail.classList.remove('is-open');
      detailBackdrop.classList.remove('is-open');
    }

    tickets.forEach(function (ticket) {
      var title = ticket.querySelector('.promotion-ticket-title');
      if (!ticket.getAttribute('data-voucher-id') && title) {
        ticket.setAttribute('data-voucher-id', title.textContent.trim().toLowerCase()
          .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
      }
      ticket.addEventListener('click', function () {
        openDetail(ticket);
      });
      ticket.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDetail(ticket);
        }
      });
    });

    if (detailClose) detailClose.addEventListener('click', closeDetail);
    if (detailBackdrop) detailBackdrop.addEventListener('click', closeDetail);

    // Voucher CTA — only the Redeem tab has one (BR-06 PV1h, 2026-10-02): an
    // offer in the Offers tab is information only and applies itself at the till.
    if (detailCta) detailCta.addEventListener('click', function () {
      if (detailMode === 'redeem') {
        var result = window.COSMO8_LOYALTY.redeem({
          offerId: detailOfferId + '-' + Date.now(),
          title: detailName,
          desc: detailDesc.textContent.trim(),
          meta: detailMeta.textContent.trim(),
          value: detailValue,
          points: detailPoints
        });
        if (!result.ok) {
          window.appToast.error(result.reason === 'duplicate'
            ? 'This voucher is already in your wallet'
            : 'Not enough points available');
          return;
        }
        closeDetail();
        paintBalance();
        paintRedeemStates();
        window.appToast.success('Redeemed — voucher added to your wallet');
      }
    });

    // Collapsible offer sections — tap the header to fold a type in/out.
    Array.prototype.slice.call(document.querySelectorAll('[data-collapsible] .promotion-section-header'))
      .forEach(function (header) {
        header.addEventListener('click', function () {
          var section = header.closest('[data-collapsible]');
          var collapsed = section.classList.toggle('is-collapsed');
          header.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        });
      });

    // ── Redeem points sheet ──────────────────────────────────────────
    //  The Redeem CTA opens a sheet where the member enters how many
    //  points to convert. Below the input, a summary previews the voucher
    //  value at the policy rate (BR-05 LY9b — never hard-coded).
    function vndFor(points) { return window.COSMO8_LOYALTY.vndForPoints(points); }

    var rateEl = document.getElementById('redeemRate');
    if (rateEl) {
      var rate = window.COSMO8_LOYALTY.redemption();
      rateEl.textContent = rate.points_per_voucher.toLocaleString('en-US') + ' points = ' +
        rate.voucher_value_vnd.toLocaleString('en-US') + '\u00a0₫';
    }

    var rule = window.COSMO8_LOYALTY.redemption();
    var ruleEl = document.getElementById('redeemRule');
    if (ruleEl) ruleEl.textContent = 'Multiples of ' + rule.step_points.toLocaleString('en-US') +
      ' points, up to ' + rule.cap_points.toLocaleString('en-US') + ' points per redemption.';

    var redeemCta = document.querySelector('.promotion-points-cta');
    var redeemSheet = document.getElementById('redeemSheet');
    var redeemBackdrop = document.getElementById('redeemBackdrop');
    var redeemClose = document.getElementById('redeemClose');
    var redeemInput = document.getElementById('redeemInput');
    var redeemError = document.getElementById('redeemError');
    var redeemValue = document.getElementById('redeemValue');
    var redeemConfirm = document.getElementById('redeemConfirm');

    function formatVnd(n) { return n.toLocaleString('en-US') + ' ₫'; }

    function refreshRedeem() {
      var pts = parseInt(redeemInput.value, 10);
      var availablePoints = loyaltyState().balance;
      var onStep = !isNaN(pts) && pts > 0 && pts % rule.step_points === 0 && pts <= rule.cap_points;
      var over = !isNaN(pts) && pts > availablePoints;
      var valid = onStep && !over;

      redeemValue.textContent = formatVnd(isNaN(pts) || pts < 0 ? 0 : vndFor(pts));
      redeemError.hidden = !over;
      redeemInput.classList.toggle('error', over);
      redeemConfirm.disabled = !valid;
    }

    function openRedeem() {
      redeemInput.value = '';
      refreshRedeem();
      redeemSheet.classList.add('is-open');
      redeemBackdrop.classList.add('is-open');
    }

    function closeRedeem() {
      redeemSheet.classList.remove('is-open');
      redeemBackdrop.classList.remove('is-open');
    }

    if (redeemCta) redeemCta.addEventListener('click', openRedeem);
    if (redeemClose) redeemClose.addEventListener('click', closeRedeem);
    if (redeemBackdrop) redeemBackdrop.addEventListener('click', closeRedeem);
    if (redeemInput) redeemInput.addEventListener('input', refreshRedeem);
    // Confirm — simulate the exchange, then confirm what was applied.
    if (redeemConfirm) redeemConfirm.addEventListener('click', function () {
      var pts = parseInt(redeemInput.value, 10);
      if (isNaN(pts) || pts <= 0 || pts > loyaltyState().balance ||
          pts % rule.step_points !== 0 || pts > rule.cap_points) return;
      window.appLoading.show('Redeeming points…');
      setTimeout(function () {
        var result = window.COSMO8_LOYALTY.redeemCustom(pts);
        window.appLoading.hide();
        if (!result.ok) {
          window.appToast.error('Not enough points available');
          return;
        }
        closeRedeem();
        paintBalance(); paintRedeemStates();
        window.appToast.success(
          pts.toLocaleString('en-US') + ' points redeemed — ' +
          vndFor(pts).toLocaleString('en-US') + '₫ off your next bill'
        );
      }, 900);
    });

    paintBalance();
    var query = new URLSearchParams(window.location.search);
    if (query.get('mode') === 'redeem') activeMode = 'redeem';
    syncPanels();
    var requestedVoucher = query.get('voucher');
    var requestedTicket = requestedVoucher
      ? tickets.filter(function (ticket) { return ticket.getAttribute('data-voucher-id') === requestedVoucher; })[0]
      : null;
    if (requestedTicket) {
      activeMode = requestedTicket.closest('[data-promo-panel]').dataset.promoPanel;
      syncPanels();
      openDetail(requestedTicket);
    } else if (query.get('points')) {
      activeMode = 'redeem';
      syncPanels();
      openRedeem();
      redeemInput.value = query.get('points');
      refreshRedeem();
    }
  })();
