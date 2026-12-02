/* v1.2 — Màn mở đầu "Đặt nước": khách chọn Lấy ngay hoặc Hẹn giờ lấy (không có giao hàng).
   Lựa chọn được mang sang màn xác nhận đơn: hẹn giờ → tự mở bộ chọn giờ; vẫn đổi lại được ở đó. */
(function () {
  var state = window.cafeOrderState;
  var INTENT_KEY = 'cosmo8-cafe-intent';
  var CHECKOUT_KEY = 'cosmo8-cafe-checkout-v1';
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Giỏ đang dở → gợi ý tiếp tục. */
  var draft = state ? state.getDraft() : null;
  if (draft && draft.lines.length && draft.storeId) {
    var store = state.storeById(draft.storeId), sum = state.cartSummary(draft);
    var box = document.getElementById('csResume');
    box.hidden = false;
    box.innerHTML = '<span><strong>' + sum.count + ' món</strong> đang chờ · ' + esc(store ? store.name.replace('COSMO8 ', '') : 'chi nhánh') + '</span><a href="./order-cafe.html">Tiếp tục</a>';
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-intent]'), function (b) {
    b.addEventListener('click', function () {
      var intent = b.getAttribute('data-intent');
      try {
        localStorage.setItem(INTENT_KEY, intent);
        var co = JSON.parse(localStorage.getItem(CHECKOUT_KEY) || '{}');
        if (intent === 'asap' || !co.pickup || co.pickup.mode !== 'scheduled') co.pickup = { mode: 'asap' };
        localStorage.setItem(CHECKOUT_KEY, JSON.stringify(co));
      } catch (e) {}
      window.location.href = './cafe-stores.html';
    });
  });
})();
