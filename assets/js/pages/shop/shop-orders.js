/* Đơn mua mỹ phẩm — tab theo trạng thái (kiểu Shopee). */
(function () {
  var S = window.shopState, ui = window.cafeUi, esc = ui.escapeHtml, fmt = S.fmt;
  var TABS = [
    { id: 'awaiting', label: 'Chờ thanh toán', match: ['awaiting_payment'] },
    { id: 'placed', label: 'Đã đặt', match: ['placed'] },
    { id: 'process', label: 'Đang chuẩn bị', match: ['confirmed', 'preparing', 'ready'] },
    { id: 'shipping', label: 'Đang giao', match: ['shipping', 'delivered'] },
    { id: 'done', label: 'Đã nhận hàng', match: ['done'] },
    { id: 'returns', label: 'Đổi/trả', returns: true },
    { id: 'cancelled', label: 'Đã hủy', match: ['cancelled'] }
  ];
  /* v1.6: tab "Đổi/trả" là bộ lọc đơn có hồ sơ đổi/trả — đơn vẫn ở trạng thái gốc (không chuyển sang Đã hủy). */
  function inTab(t, o) { return t.returns ? !!S.returnBadge(o.id) : t.match.indexOf(o.status) !== -1; }
  var active = new URLSearchParams(location.search).get('tab') || 'placed';
  function render() {
    var orders = S.orders();
    if (active === 'placed' && !orders.some(function (o) { return o.status === 'placed'; }) && orders.some(function (o) { return o.status === 'awaiting_payment'; })) active = 'awaiting';
    document.getElementById('soTabs').innerHTML = TABS.map(function (t) {
      var n = orders.filter(function (o) { return inTab(t, o); }).length;
      return '<button type="button" class="shop-tab' + (t.id === active ? ' is-active' : '') + '" data-tab="' + t.id + '">' + esc(t.label) + (n ? ' <b>' + n + '</b>' : '') + '</button>';
    }).join('');
    var tab = TABS.find(function (t) { return t.id === active; });
    var shown = orders.filter(function (o) { return inTab(tab, o); });
    document.getElementById('soEmpty').hidden = !!shown.length;
    document.getElementById('soList').innerHTML = shown.map(function (o) {
      var l = o.lines[0];
      /* v1.6.1: hành động nhanh dưới thẻ — xác nhận nhận hàng, đổi/trả khi còn hạn, xem hồ sơ đổi/trả. */
      var href = './shop-order.html?order=' + encodeURIComponent(o.id), cr = S.canReturn(o), rs = S.receiveState(o), acts = '';
      if (o.status === 'delivered') acts = '<span class="shop-muted">' + (rs && rs.issue ? 'Đang xác minh giao hàng' : 'Tự xác nhận lúc ' + esc(S.vnTime(rs.autoAt))) + '</span><a class="btn btn-sm btn-primary" href="' + href + '">Đã nhận được hàng?</a>';
      else if (cr.ok && !cr.qualityOnly) acts = '<span class="shop-muted">Đổi/trả trước ' + esc(S.vnTime(cr.deadline)) + '</span><a class="btn btn-sm btn-secondary" href="' + href + '&rt=new">Đổi/trả</a>';
      else if (S.returnsFor(o.id).length) acts = '<span></span><a class="btn btn-sm btn-secondary" href="' + href + '">Xem đổi/trả</a>';
      return '<div class="shop-order-wrap' + (acts ? ' has-acts' : '') + '"><a class="shop-order-card" href="' + href + '"><div class="shop-order-top"><span>' + (o.shipping.mode === 'pickup' ? '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg>Nhận tại ' + esc(o.shipping.storeName.replace('COSMO8 ', '')) : '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>' + esc(o.shipping.tier + ' · ' + o.shipping.carrierName)) + '</span><span class="shop-order-status is-' + o.status + '">' + esc(S.LABEL[o.status]) + '</span></div>' + (function (b) { return b ? '<div class="shop-rt-badge is-' + b.tone + '">' + esc(b.label) + '</div>' : ''; })(S.returnBadge(o.id)) +
        '<div class="shop-co-item">' + (function (pp) { return pp && pp.image ? '<span class="shop-thumb is-sm has-img"><img src="' + esc(pp.image) + '" alt=""></span>' : '<span class="shop-thumb is-sm tint-' + esc(l.tint || 'rose') + '"><span class="shop-thumb-shape is-bottle"></span></span>'; })(S.product(l.productId)) + '<div class="shop-co-item-main"><strong>' + esc(l.name) + '</strong><span>' + esc(l.brand) + (l.variantName ? ' · ' + esc(l.variantName) : '') + '</span></div><div class="shop-co-item-price"><span>' + fmt(l.unit) + '</span><span class="shop-muted">x' + l.qty + '</span></div></div>' +
        (o.lines.length > 1 ? '<div class="shop-muted shop-more">Xem thêm ' + (o.lines.length - 1) + ' sản phẩm</div>' : '') +
        '<div class="shop-order-sum">' + o.totals.itemCount + ' sản phẩm · Thành tiền: <strong>' + fmt(o.totals.total) + '</strong></div></a>' + (acts ? '<div class="shop-order-acts">' + acts + '</div>' : '') + '</div>';
    }).join('');
  }
  document.getElementById('soTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; active = b.getAttribute('data-tab'); render(); });
  render();
})();
