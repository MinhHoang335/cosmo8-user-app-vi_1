  (function () {
    /* Tier tabs — same behavior as Promotions / Favorites / Order history */
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tier]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.promotion-panel'));
    var active = 'gold';

    function sync() {
      tabs.forEach(function (t) {
        var on = t.dataset.tier === active;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('is-active', p.dataset.tierPanel === active);
      });
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { active = t.dataset.tier; sync(); });
    });

    sync();
  })();
