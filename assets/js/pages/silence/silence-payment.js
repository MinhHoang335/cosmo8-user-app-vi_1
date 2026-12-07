/* v1.9.0 — Thanh toán online cho đơn tại quán: tái sử dụng màn/cổng thanh toán cafe hiện có (cafe-payment.js),
   chỉ đổi đích quay về sang màn theo dõi đơn tại quán. Hạn 10 phút tính từ lúc tạo đơn, không đặt lại khi đổi phương thức. */
(function () {
  var state = window.cafeOrderState, service = window.cafeOrderService;
  function status(id, placed) { return './silence-order-status.html?order=' + encodeURIComponent(id) + (placed ? '&placed=1' : ''); }
  window.PAYMENT_ADAPTER = {
    getOrder: function (id) { var o = state.getOrder(id); return o && o.orderChannel === 'SILENCE_QR' ? o : null; },
    markPaid: function (id, d) { service.markPaid(id, d); },
    fail: function (id, reason) { return service.failPayment(id, reason); },
    changeMethod: function (id, methodId) { service.changePaymentMethod(id, methodId); },
    successUrl: function (id) { return status(id, true); },
    viewUrl: function (id) { return status(id); },
    retry: function (id) {
      if (!window.silenceService.flowActive()) { window.location.href = '../qr/member-card.html?mode=scan'; return; }
      var n = state.restoreDraftFromOrder(state.getOrder(id));
      if (window.appToast) window.appToast.flash('Đã thêm lại ' + n + ' món vào giỏ', 'success');
      window.location.href = './silence-checkout.html';
    },
    merchant: 'COSMO8 Cafe · Tại quán',
    listUrl: '../orders/order-history.html'
  };
})();
