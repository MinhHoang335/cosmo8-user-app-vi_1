  (function () {
    /* ── Tab toggle — same behavior as Promotions / Favorites ── */
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.promotion-mode-tab'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.promotion-panel'));
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var mode = t.dataset.hcMode;
        tabs.forEach(function (o) {
          var on = o === t;
          o.classList.toggle('is-active', on);
          o.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach(function (p) {
          p.classList.toggle('is-active', p.dataset.hcPanel === mode);
        });
      });
    });

    /* ── FAQ accordion (one open at a time) ── */
    var items = Array.prototype.slice.call(document.querySelectorAll('.hc-faq-item'));
    items.forEach(function (item) {
      item.querySelector('.hc-faq-q').addEventListener('click', function () {
        var wasOpen = item.classList.contains('is-open');
        items.forEach(function (o) { o.classList.remove('is-open'); });
        if (!wasOpen) item.classList.add('is-open');
      });
    });

    /* ── Collapsible FAQ categories — same behavior as Promotions ── */
    Array.prototype.slice.call(document.querySelectorAll('[data-collapsible] .promotion-section-header'))
      .forEach(function (header) {
        header.addEventListener('click', function () {
          var section = header.closest('[data-collapsible]');
          var collapsed = section.classList.toggle('is-collapsed');
          header.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        });
      });
  })();
