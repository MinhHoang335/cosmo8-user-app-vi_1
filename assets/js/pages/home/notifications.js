  /* Tap an item to mark it read; the header check marks everything read.
     When nothing is unread, remember it so the home bell dot clears too. */
  (function () {
    var items = Array.prototype.slice.call(document.querySelectorAll('.notif-item'));
    var markAll = document.getElementById('markAllRead');
    var empty = document.getElementById('notifEmpty');
    var READ_IDS_KEY = 'cosmo8-notif-read-ids';
    var ALL_READ_KEY = 'cosmo8-notif-read';

    function readIds() {
      try {
        var value = JSON.parse(window.localStorage.getItem(READ_IDS_KEY) || '[]');
        return Array.isArray(value) ? value : [];
      } catch (e) { return []; }
    }
    function saveIds(ids) {
      try { window.localStorage.setItem(READ_IDS_KEY, JSON.stringify(ids)); } catch (e) {}
    }
    function markRead(item, ids) {
      item.classList.remove('is-unread');
      var id = item.dataset.notificationId;
      if (id && ids.indexOf(id) === -1) ids.push(id);
    }

    var read = readIds();
    var allPreviouslyRead = false;
    try { allPreviouslyRead = window.localStorage.getItem(ALL_READ_KEY) === '1'; } catch (e) {}
    items.forEach(function (item) {
      if (allPreviouslyRead || read.indexOf(item.dataset.notificationId) !== -1) item.classList.remove('is-unread');
    });

    function persistIfClear() {
      var anyUnread = items.some(function (i) { return i.classList.contains('is-unread'); });
      if (!anyUnread) {
        try { window.localStorage.setItem(ALL_READ_KEY, '1'); } catch (e) {}
      }
    }

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        markRead(item, read);
        saveIds(read);
        persistIfClear();
        var href = item.getAttribute('data-href');
        if (href) window.location.href = href;
      });
    });

    if (markAll) {
      markAll.addEventListener('click', function () {
        items.forEach(function (item) { markRead(item, read); });
        saveIds(read);
        persistIfClear();
      });
    }
  })();
