/* Canonical order adapter shared by history, detail, status deep-links and ratings.
   v1.2: mỗi đơn có channel (cafe | retail) và mode — hình thức mua:
     cafe   : counter (mua tại quầy) · asap (đặt app, lấy ngay) · scheduled (đặt app, hẹn giờ)
     retail : instore (mua tại cửa hàng) · pickup (đặt app, nhận tại cửa hàng) · delivery (đặt app, giao tận nơi)
   Đơn mua tại chỗ (counter / instore) KHÔNG có tiến trình thực hiện: status = 'purchased'. */
(function () {
  /* v2.0.0: bỏ các đơn cafe mẫu của thực đơn cũ (Oat Latte, Matcha Latte, Americano…) — đơn cafe giờ lấy từ đơn thật đặt trong app. */
  var staticOrders = [
    { id: 'RT2607-1180', channel: 'retail', mode: 'pickup', store: 'Thảo Điền', date: 'Hôm nay, 09:12', status: 'ready', items: [['COSRX Advanced Snail 96 Mucin', 1, 315000], ['Anua Heartleaf 77% Soothing Toner', 1, 240000], ['Torriden Cellmazing Firming Cream', 1, 150000]] },
    { id: 'RT2507-1402', channel: 'retail', mode: 'delivery', store: 'Kho online', date: '25/07, 14:02', status: 'shipping', carrier: 'GHN Express', items: [['Beauty of Joseon Relief Sun SPF50+', 2, 320000]] },
    { id: 'RT0307-0915', channel: 'retail', mode: 'instore', store: 'Nguyễn Huệ', date: '03/07, 09:15', receivedAt: '2026-07-03T09:15:00+07:00', status: 'purchased', items: [['Skin1004 Madagascar Centella Ampoule', 1, 385000], ['Beauty of Joseon Glow Deep Serum', 1, 360000]] },
    { id: 'RT2506-1648', channel: 'retail', mode: 'delivery', store: 'Kho online', date: '25/06, 16:48', receivedAt: '2026-06-28T10:20:00+07:00', status: 'completed', carrier: 'Giao Hàng Tiết Kiệm', items: [['Round Lab Birch Juice Sunscreen SPF50+', 1, 295000], ['Torriden Dive-In Low Molecular Serum', 1, 330000], ['Isntree Hyaluronic Acid Toner Plus', 1, 260000], ['Abib Gummy Sheet Mask Heartleaf', 1, 235000]] }
  ];

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function when(iso) {
    var d = new Date(iso); if (isNaN(d)) return 'Vừa xong';
    var now = new Date(), same = d.toDateString() === now.toDateString();
    return (same ? 'Hôm nay' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1)) + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function modeLabel(o) {
    if (o.channel === 'cafe' && o.mode === 'onsite') return 'Đặt tại quán · ' + (o.locLabel || '');
    if (o.channel === 'cafe') return o.mode === 'counter' ? 'Mua tại quầy' : o.mode === 'scheduled' ? 'Đặt qua app · Hẹn lấy ' + (o.time || '') : 'Đặt qua app · Lấy ngay';
    return o.mode === 'instore' ? 'Mua tại cửa hàng' : o.mode === 'pickup' ? 'Đặt online · Nhận tại cửa hàng' : 'Đặt online · Giao tận nơi' + (o.carrier ? ' (' + o.carrier + ')' : '');
  }
  /* v2.2.0 — Đánh giá đơn: chỉ được đánh giá trong 72 giờ kể từ lúc nhận đơn (đơn Hoàn thành / Đã nhận hàng / mua tại chỗ). */
  var RATE_HOURS = 72, HOUR_MS = 3600e3;
  function doneAt(history) {
    var h = history || [];
    for (var i = h.length - 1; i >= 0; i -= 1) if (h[i] && h[i].status === 'done') return h[i].at;
    return null;
  }
  function leftText(ms) {
    if (ms <= 0) return '';
    var h = Math.floor(ms / HOUR_MS);
    return h >= 1 ? 'Còn ' + h + ' giờ để đánh giá' : 'Còn ' + Math.max(1, Math.ceil(ms / 60e3)) + ' phút để đánh giá';
  }
  function rateWindow(o) {
    if (!o || (o.status !== 'completed' && o.status !== 'purchased')) return { eligible: false, open: false };
    var r = Date.parse(o.receivedAt);
    if (isNaN(r)) return { eligible: true, open: false, expired: true };
    var dl = r + RATE_HOURS * HOUR_MS, left = dl - Date.now();
    return { eligible: true, open: left > 0, expired: left <= 0, receivedAt: o.receivedAt, deadline: new Date(dl).toISOString(), left: left, leftText: leftText(left) };
  }
  function decorate(order) {
    var copy = clone(order);
    copy.pickupCode = copy.pickupCode || copy.id;
    copy.total = copy.total != null ? copy.total : copy.items.reduce(function (sum, item) { return sum + item[1] * item[2]; }, 0);
    copy.itemCount = copy.items.reduce(function (sum, item) { return sum + item[1]; }, 0);
    copy.unit = copy.channel === 'cafe' ? 'món' : 'sản phẩm';
    copy.modeLabel = modeLabel(copy);
    copy.inStore = copy.mode === 'counter' || copy.mode === 'instore';
    copy.sub = copy.store + ' · ' + (copy.channel === 'cafe' ? 'Cafe' : 'Mỹ phẩm') + ' · ' + copy.date;
    copy.rate = rateWindow(copy);
    return copy;
  }
  function cafeOrders() {
    if (!window.cafeOrderState) return [];
    var statusMap = { awaiting_payment: 'awaiting', placed: 'placed', received: 'placed', making: 'preparing', ready: 'ready', done: 'completed', cancelled: 'cancelled' };
    /* v1.9.0: đơn Đặt món tại quán (SILENCE_QR) chỉ hiện với đúng tài khoản đã đặt; mở màn theo dõi riêng. */
    var me = window.cafeOrderState.currentCustomerId ? window.cafeOrderState.currentCustomerId() : null;
    return window.cafeOrderState.getOrders().filter(function (order) { return !order.customerId || order.customerId === me; }).map(function (order) {
      var store = window.cafeOrderState.storeById(order.storeId);
      if (order.orderChannel === 'SILENCE_QR') {
        return decorate({
          id: order.id, channel: 'cafe', mode: 'onsite', locLabel: order.serviceLocation ? order.serviceLocation.label : '', local: true,
          href: '../silence/silence-order-status.html?order=' + encodeURIComponent(order.id),
          payHref: '../silence/silence-payment.html?order=' + encodeURIComponent(order.id), payExpiresAt: order.payment && order.payment.expiresAt,
          store: store ? store.name.replace('COSMO8 ', '') : 'Cafe', createdAt: order.createdAt,
          date: when(order.createdAt), status: statusMap[order.status] || 'placed', pickupCode: order.pickupCode, total: order.total, receivedAt: doneAt(order.history),
          items: order.lines.map(function (line) { var item = window.cafeOrderState.itemById(line.productId); return [item ? item.name : (line.name || 'Món không còn trong thực đơn'), line.qty, window.cafeOrderState.lineUnitPrice(line)]; })
        });
      }
      var sched = order.pickup && order.pickup.mode === 'scheduled';
      return decorate({
        id: order.id, channel: 'cafe', mode: sched ? 'scheduled' : 'asap', time: order.pickup && order.pickup.time + (order.pickup.date && window.cafeOrderState.dayOffset(order.pickup.date) !== 0 ? ' · ' + window.cafeOrderState.dayLabel(order.pickup.date) : ''), local: true,
        href: '../cafe/cafe-order-status.html?order=' + encodeURIComponent(order.id) + '&from=history',
        payHref: '../cafe/cafe-payment.html?order=' + encodeURIComponent(order.id), payExpiresAt: order.payment && order.payment.expiresAt,
        store: store ? store.name.replace('COSMO8 ', '') : 'Cafe', createdAt: order.createdAt,
        date: when(order.createdAt), status: statusMap[order.status] || 'placed', pickupCode: order.pickupCode, total: order.total, receivedAt: doneAt(order.history),
        items: order.lines.map(function (line) {
          var item = window.cafeOrderState.itemById(line.productId);
          return [item ? item.name : (line.name || 'Món không còn trong thực đơn'), line.qty, window.cafeOrderState.lineUnitPrice(line)];
        })
      });
    });
  }
  function shopOrders() {
    var list;
    try { list = window.shopState ? window.shopState.orders() : JSON.parse(localStorage.getItem('cosmo8-shop-orders-v1') || '[]'); } catch (e) { list = []; }
    var statusMap = { awaiting_payment: 'awaiting', placed: 'placed', confirmed: 'preparing', preparing: 'preparing', shipping: 'shipping', delivered: 'delivered', ready: 'ready', done: 'completed', cancelled: 'cancelled' };
    return (list || []).map(function (o) {
      var pickup = o.shipping && o.shipping.mode === 'pickup';
      return decorate({
        id: o.id, channel: 'retail', mode: pickup ? 'pickup' : 'delivery', local: true, rawStatus: o.status,
        href: '../shop/shop-order.html?order=' + encodeURIComponent(o.id),
        payHref: '../shop/shop-payment.html?order=' + encodeURIComponent(o.id), payExpiresAt: o.payment && o.payment.expiresAt,
        carrier: !pickup && o.shipping ? o.shipping.carrierName : '', createdAt: o.createdAt,
        store: pickup ? String(o.shipping.storeName || 'Cửa hàng').replace('COSMO8 ', '') : 'Kho online',
        date: when(o.createdAt), status: statusMap[o.status] || 'placed', pickupCode: pickup ? o.shipping.pickupCode : o.id,
        total: o.totals ? o.totals.total : undefined, receivedAt: o.receivedAt || doneAt(o.history),
        returnBadge: window.shopState && window.shopState.returnBadge ? window.shopState.returnBadge(o.id) : null,
        /* v1.6.1: đơn còn hạn đổi/trả → nút "Đổi/trả" ngay trên thẻ lịch sử và trong sheet chi tiết. */
        canReturn: !pickup && window.shopState && window.shopState.canReturn ? (function (c) { return c.ok && !c.qualityOnly; })(window.shopState.canReturn(o)) : false, /* v2.3.0: quá 15 ngày chỉ khiếu nại chất lượng ở chi tiết đơn */
        returnHref: '../shop/shop-order.html?order=' + encodeURIComponent(o.id) + '&rt=new',
        hasReturns: !!(window.shopState && window.shopState.returnsFor && window.shopState.returnsFor(o.id).length),
        items: (o.lines || []).map(function (l) { return [l.brand ? l.brand + ' ' + l.name : l.name, l.qty, l.unit]; })
      });
    });
  }
  function all() {
    var local = cafeOrders().concat(shopOrders()).sort(function (a, b) { return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0); });
    return local.concat(staticOrders.map(decorate));
  }
  function byId(id) {
    var orders = all();
    for (var i = 0; i < orders.length; i += 1) if (orders[i].id === id) return orders[i];
    return null;
  }

  window.COSMO8_ORDERS = { all: all, byId: byId, modeLabel: modeLabel, rateWindow: rateWindow, RATE_HOURS: RATE_HOURS };
})();
