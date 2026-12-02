  /* Explore h-scroll:
     Initial gutter on both ends matching top banner.
     Use padding + scroll-padding so on load and after snap it stays inset.
     During drag it can go full bleed.
  */
  (function () {
    var scroll = document.querySelector('.h-scroll');
    if (!scroll) return;

    // Force initial position after layout so the left gutter (padding) is respected on fresh load
    function forceInitialGutter() {
      scroll.scrollLeft = 0;
    }
    requestAnimationFrame(forceInitialGutter);
    // extra safety for snap on some browsers
    setTimeout(forceInitialGutter, 50);
  })();

  /* Reflect the saved profile name (written by Edit profile → cosmo8-profile). */
  (function () {
    try {
      var p = JSON.parse(window.localStorage.getItem('cosmo8-profile'));
      if (!p || !p.name) return;
      var name = p.name.trim();
      if (!name) return;
      var greet = document.querySelector('.greeting-name');
      if (greet) greet.textContent = 'Hi, ' + name.split(/\s+/)[0];
      var avatar = document.querySelector('.avatar');
      if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
    } catch (e) {}
  })();

  /* Clear the bell's unread dot once the Notifications screen marked all read. */
  (function () {
    var dot = document.getElementById('notifBellDot');
    if (!dot) return;
    try {
      if (window.localStorage.getItem('cosmo8-notif-read') === '1') dot.style.display = 'none';
    } catch (e) {}
  })();
