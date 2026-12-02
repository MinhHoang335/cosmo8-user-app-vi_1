  /* Explore tabs — swap the visible article panel (Offers / Events / News). */
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-blog-mode]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.blog-panel'));

    function activate(mode, syncUrl) {
      if (!panels.some(function (p) { return p.dataset.blogPanel === mode; })) mode = 'offers';
      tabs.forEach(function (t) {
        var on = t.dataset.blogMode === mode;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        p.classList.toggle('is-active', p.dataset.blogPanel === mode);
      });

      /* Keep the selected tab in the current history entry. Smart-back uses
         browser history, so the URL itself must carry the restore state. */
      if (syncUrl !== false && window.history && window.history.replaceState) {
        var url = new URL(window.location.href);
        url.searchParams.set('tab', mode);
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { activate(t.dataset.blogMode); });
    });

    /* Restore the tab named in ?tab= (set by article back links) and
       pass the active tab along to each article so back returns here. */
    var requested = new URLSearchParams(location.search).get('tab');
    activate(requested || 'offers');

    Array.prototype.slice.call(document.querySelectorAll('.blog-panel a.explore-item'))
      .forEach(function (link) {
        link.addEventListener('click', function () {
          var mode = link.closest('.blog-panel').dataset.blogPanel;
          var url = new URL(link.href, window.location.href);
          url.searchParams.set('tab', mode);
          link.href = url.pathname + url.search;
        });
      });

    /* Safari may restore a page from the back-forward cache without rerunning
       the script. Repaint from the URL whenever that happens. */
    window.addEventListener('pageshow', function () {
      activate(new URLSearchParams(location.search).get('tab') || 'offers', false);
    });
  })();
