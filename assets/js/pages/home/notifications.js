/* Màn Thông báo: đọc từ COSMO8_NOTIFY (điểm thưởng, lên hạng, trạng thái đơn, ưu đãi).
   Chạm vào thông báo để đánh dấu đã đọc và mở màn liên quan; nút dấu tích đánh dấu tất cả. */
document.addEventListener('DOMContentLoaded', function () {
  var N = window.COSMO8_NOTIFY;
  var groups = document.getElementById('notifGroups');
  var empty = document.getElementById('notifEmpty');
  var markAll = document.getElementById('markAllRead');
  var countEl = document.getElementById('notifCount');
  if (!N || !groups) return;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function itemHtml(n) {
    return '<button class="notif-item' + (n.read ? '' : ' is-unread') + '" data-notification-id="' + esc(n.id) + '" data-href="' + esc(n.href) + '" type="button">' +
      '<span class="notif-icon ' + N.tone(n.type) + '"><svg viewBox="0 0 24 24">' + N.icon(n.type) + '</svg></span>' +
      '<span class="notif-body">' +
        '<span class="notif-title">' + esc(n.title) + '</span>' +
        '<span class="notif-text">' + esc(n.text) + '</span>' +
        '<span class="notif-time">' + esc(N.when(n.createdAt)) + '</span>' +
      '</span>' +
      '<span class="notif-dot" aria-hidden="true"></span>' +
    '</button>';
  }
  function groupHtml(title, items) {
    if (!items.length) return '';
    return '<section class="notif-group"><h2 class="notif-group-title">' + title + '</h2><div class="notif-list">' + items.map(itemHtml).join('') + '</div></section>';
  }

  function render() {
    var all = N.list();
    var today = all.filter(function (n) { return N.isToday(n.createdAt); });
    var earlier = all.filter(function (n) { return !N.isToday(n.createdAt); });
    groups.innerHTML = groupHtml('Hôm nay', today) + groupHtml('Trước đó', earlier);
    if (empty) empty.style.display = all.length ? 'none' : 'block';
    var unread = N.unreadCount();
    if (countEl) { countEl.textContent = N.badgeText(unread); countEl.hidden = unread === 0; }
    if (markAll) markAll.disabled = unread === 0;
  }

  groups.addEventListener('click', function (e) {
    var item = e.target.closest ? e.target.closest('.notif-item') : null;
    if (!item) return;
    N.markRead(item.dataset.notificationId);
    var href = item.getAttribute('data-href');
    if (href) window.location.href = href;
  });
  if (markAll) markAll.addEventListener('click', function () { N.markAllRead(); });

  N.subscribe(render);
  render();
});
