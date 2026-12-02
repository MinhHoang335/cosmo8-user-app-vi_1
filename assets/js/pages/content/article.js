  /* Render the article named in ?a=<id> from the shared content source. */
  (function () {
    var params = new URLSearchParams(location.search);
    var id = params.get('a');
    var articles = window.COSMO8_ARTICLES || {};
    var a = articles[id];
    if (!a) {
      var tabParam = params.get('tab');
      window.location.replace('./blog.html' + (tabParam ? '?tab=' + encodeURIComponent(tabParam) : ''));
      return;
    }

    var hero = document.getElementById('artHero');
    ['tint-rose', 'tint-lav', 'tint-champ', 'tint-ice'].forEach(function (t) { hero.classList.remove(t); });
    hero.classList.add(a.tint);
    document.getElementById('artEmoji').textContent = a.img ? '' : a.emoji;
    if (a.img) { hero.classList.add('has-img'); hero.style.backgroundImage = 'url(../../assets/img/' + a.img + ')'; }
    document.getElementById('artCat').textContent = a.cat;
    document.getElementById('artDate').textContent = a.date;
    document.getElementById('artTitle').textContent = a.title;
    document.getElementById('artBody').innerHTML =
      a.body.map(function (p) { return '<p>' + p + '</p>'; }).join('');
    document.title = 'COSMO8 · ' + a.title;

    /* Point the back fallback at the tab this article was opened from. */
    var tab = params.get('tab');
    var backLink = document.querySelector('a[data-back]');
    if (tab && backLink) backLink.href = './blog.html?back&tab=' + tab;
  })();
