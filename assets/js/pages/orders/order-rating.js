  (function () {
    /* ── Order lookup (prototype data; keyed by ?order=<code>) ── */
    var ORDERS = {
      'RT0307-0915': { id: 'RT0307-0915', icon: '🛍️', chan: 'retail', code: '#RT0307-0915', sub: 'Nguyễn Huệ · Retail · Skin1004 Ampoule, Beauty of Joseon Serum', status: 'completed' },
      'CF2806-1105': { id: 'CF2806-1105', icon: '☕', chan: 'cafe', code: '#CF2806-1105', sub: 'Crescent Mall · Cafe · Americano Iced, Cookie', status: 'completed' },
      'RT2506-1648': { id: 'RT2506-1648', icon: '🛍️', chan: 'retail', code: '#RT2506-1648', sub: 'Vincom Đồng Khởi · Retail · Sunscreen, Serum +2 more', status: 'completed' }
    };
    /* v2.2.0: đơn mẫu cũ đã quá 72 giờ kể từ khi nhận → không còn đánh giá được. */
    Object.keys(ORDERS).forEach(function (k) { ORDERS[k].rate = { eligible: true, open: false, expired: true }; });
    if (window.COSMO8_ORDERS) {
      window.COSMO8_ORDERS.all().forEach(function (item) {
        ORDERS[item.id] = {
          id: item.id,
          icon: item.channel === 'cafe' ? '☕' : '🛍️',
          chan: item.channel,
          code: '#' + item.id,
          sub: item.sub + ' · ' + item.items.slice(0, 2).map(function (line) { return line[0]; }).join(', '),
          status: item.status === 'purchased' ? 'completed' : item.status,
          rate: item.rate
        };
      });
    }
    /* Sample orders rated before this prototype session (not in localStorage) */
    var DEFAULT_RATED = [
      { icon: '☕', chan: 'cafe',   code: '#CF1506-0918', sub: 'Nguyễn Huệ · Cafe · Matcha Latte, Croissant', stars: 5 },
      { icon: '🛍️', chan: 'retail', code: '#RT1006-1130', sub: 'Thảo Điền · Retail · Mixsoon Bean Essence +1 more', stars: 4 }
    ];
    var params = new URLSearchParams(window.location.search);
    var qOrder = params.get('order');
    var orderKey = qOrder;
    var order = qOrder ? ORDERS[qOrder] : null;

    /* Back destination depends on where we came from */
    var backHref = params.get('from') === 'account'
      ? '../personal/account-info.html?back'
      : './order-history.html?back&mode=' + encodeURIComponent(params.get('mode') || 'completed');
    document.getElementById('rateBack').setAttribute('href', backHref);
    var RATINGS_KEY = 'cosmo8-order-ratings';
    function readRatings() {
      try { return JSON.parse(localStorage.getItem(RATINGS_KEY)) || {}; } catch (e) { return {}; }
    }

    /* ── List view: no ?order → show unrated + rated orders instead of the form ── */
    if (!qOrder) {
      document.getElementById('rateFormView').hidden = true;
      document.getElementById('rateListView').hidden = false;
      document.querySelector('.top-bar-title').textContent = 'Order ratings';

      var stored = readRatings();

      var starsMarkup = function (n) {
        return '<span class="rate-item-stars">' +
                 '<span class="rate-item-on">' + '★'.repeat(n) + '</span>' +
                 '<span class="rate-item-off">' + '★'.repeat(5 - n) + '</span>' +
               '</span>';
      };
      var itemBody = function (o) {
        return '<span class="rate-item-icon ' + o.chan + '">' + o.icon + '</span>' +
               '<div class="rate-item-body">' +
                 '<div class="rate-item-code">' + o.code + '</div>' +
                 '<div class="rate-item-sub">' + o.sub + '</div>' +
               '</div>';
      };

      /* To rate — orders without a stored rating link into the form */
      /* v2.2.0: chỉ đơn còn trong 72 giờ kể từ khi nhận đơn. */
      var todo = Object.keys(ORDERS).filter(function (code) {
        return ORDERS[code].status === 'completed' && ORDERS[code].rate && ORDERS[code].rate.open && !(stored[code] && stored[code].stars);
      });
      var sourceParam = params.get('from') === 'account' ? '&from=account' : '';
      document.getElementById('rateTodoSection').hidden = todo.length === 0;
      document.getElementById('rateTodoList').innerHTML = todo.map(function (code) {
        var o = ORDERS[code];
        return '<a class="rate-item" href="?order=' + code + sourceParam + '">' +
                 itemBody(Object.assign({}, o, { sub: o.sub + (o.rate.leftText ? ' · ' + o.rate.leftText : '') })) +
                 '<svg class="rate-item-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>' +
               '</a>';
      }).join('');

      /* Rated — stored ratings first, then the default samples */
      var done = Object.keys(ORDERS).filter(function (code) {
        return stored[code] && stored[code].stars;
      }).map(function (code) {
        return { order: ORDERS[code], stars: stored[code].stars };
      }).concat(DEFAULT_RATED.map(function (o) {
        return { order: o, stars: o.stars };
      }));
      if (!document.getElementById('rateWindowHint')) document.getElementById('rateTodoSection').insertAdjacentHTML('beforebegin', '<p class="rate-window-hint" id="rateWindowHint">Bạn có thể đánh giá đơn trong vòng 72 giờ kể từ khi nhận đơn.</p>');
      document.getElementById('rateDoneList').innerHTML = done.map(function (entry) {
        /* Đã quá hạn 72 giờ → chỉ xem số sao, không mở sửa được. */
        var tag = entry.order.id && entry.order.rate && entry.order.rate.open ? 'a' : 'div';
        var href = entry.order.id ? ' href="?order=' + encodeURIComponent(entry.order.id) + sourceParam + '"' : '';
        return '<' + tag + ' class="rate-item is-rated"' + href + '>' +
                 itemBody(entry.order) +
                 starsMarkup(entry.stars) +
               '</' + tag + '>';
      }).join('');

      return;   /* skip the form wiring below */
    }

    if (!order) { window.location.replace('./order-history.html?invalid-order=1'); return; }

    var iconEl = document.getElementById('rateOrderIcon');
    iconEl.textContent = order.icon;
    iconEl.classList.add(order.chan);
    document.getElementById('rateOrderCode').textContent = order.code;
    document.getElementById('rateOrderSub').textContent = order.sub;

    var LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };
    var stars = Array.prototype.slice.call(document.querySelectorAll('.rate-star'));
    var label = document.getElementById('rateLabel');
    var tagsPos = document.getElementById('tagsPositive');
    var tagsNeg = document.getElementById('tagsNegative');
    var submit = document.getElementById('rateSubmit');
    var rating = 0;
    /* v2.2.0 — Hạn đánh giá 72 giờ kể từ khi nhận đơn. Quá hạn (hoặc đơn chưa hoàn thành) → khóa form, chỉ xem. */
    var win = order.rate || { open: false };
    var locked = !win.open;
    var formView = document.getElementById('rateFormView');
    var notice = document.createElement('p');
    notice.className = 'rate-window-note' + (locked ? ' is-locked' : '');
    notice.textContent = locked
      ? (order.status === 'completed' ? 'Đã quá 72 giờ kể từ khi nhận đơn nên không thể đánh giá đơn này nữa.' : 'Đơn chưa hoàn thành nên chưa thể đánh giá.')
      : (win.leftText || 'Bạn có 72 giờ kể từ khi nhận đơn để đánh giá') + '.';
    formView.querySelector('.rate-stars-block').insertAdjacentElement('beforebegin', notice);
    if (locked) formView.classList.add('is-rate-locked');

    function paint(n) {
      stars.forEach(function (s) {
        var on = Number(s.dataset.value) <= n;
        s.classList.toggle('is-on', on);
        s.setAttribute('aria-checked', Number(s.dataset.value) === n ? 'true' : 'false');
      });
    }

    function setRating(n) {
      rating = n;
      paint(n);
      label.textContent = LABELS[n] || '';
      /* Positive tags for 4–5, improvement tags for 1–3 */
      tagsPos.hidden = !(n >= 4);
      tagsNeg.hidden = !(n >= 1 && n <= 3);
      submit.disabled = n === 0 || locked;
      stars.forEach(function (star) { star.tabIndex = Number(star.dataset.value) === n ? 0 : -1; });
    }

    stars.forEach(function (s, index) {
      s.tabIndex = index === 0 ? 0 : -1;
      if (locked) s.disabled = true;
      s.addEventListener('click', function () { if (!locked) setRating(Number(s.dataset.value)); });
      s.addEventListener('mouseenter', function () { if (!locked) paint(Number(s.dataset.value)); });
      s.addEventListener('keydown', function (event) {
        var next = Number(s.dataset.value);
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(5, next + 1);
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(1, next - 1);
        else if (event.key === 'Home') next = 1;
        else if (event.key === 'End') next = 5;
        else return;
        event.preventDefault();
        setRating(next);
        stars[next - 1].focus();
      });
    });
    document.getElementById('rateStars').addEventListener('mouseleave', function () { paint(rating); });

    /* Multi-select tags */
    var tagEls = Array.prototype.slice.call(document.querySelectorAll('.rate-tag'));
    tagEls.forEach(function (t) {
      if (locked) t.disabled = true;
      t.addEventListener('click', function () { if (!locked) t.classList.toggle('active'); });
    });

    /* Prefill if this order was rated before → button becomes "Update rating" */
    var existing = readRatings()[orderKey];
    if (existing && existing.stars) {
      setRating(existing.stars);
      (existing.tags || []).forEach(function (label) {
        tagEls.forEach(function (t) { if (t.textContent === label) t.classList.add('active'); });
      });
      if (existing.note) document.getElementById('rateNote').value = existing.note;
      submit.textContent = 'Update rating';
    }
    if (locked) {
      document.getElementById('rateNote').disabled = true;
      submit.disabled = true;
      submit.textContent = 'Hết hạn đánh giá';
      if (order.status !== 'completed') submit.textContent = 'Chưa thể đánh giá';
    }

    /* Submit → persist → thank-you sheet → back to where we came from */
    var thanksSheet = document.getElementById('thanksSheet');
    var thanksBackdrop = document.getElementById('thanksBackdrop');

    submit.addEventListener('click', function () {
      if (rating === 0 || locked) return;
      var tags = tagEls.filter(function (t) { return t.classList.contains('active'); })
                       .map(function (t) { return t.textContent; });
      var all = readRatings();
      all[orderKey] = { stars: rating, tags: tags, note: document.getElementById('rateNote').value.trim() };
      try { localStorage.setItem(RATINGS_KEY, JSON.stringify(all)); } catch (e) {}
      thanksSheet.classList.add('is-open');
      thanksBackdrop.classList.add('is-open');
    });

    document.getElementById('thanksDone').addEventListener('click', function () {
      window.location.href = backHref;
    });
    thanksBackdrop.addEventListener('click', function () {
      window.location.href = backHref;
    });
  })();
