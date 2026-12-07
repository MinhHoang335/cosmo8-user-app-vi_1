/* v1.8.6 — Bỏ màn chọn "Lấy ngay / Hẹn giờ": Trang chủ có 2 lối tắt Đặt ngay / Hẹn lấy, và khách vẫn chọn hẹn giờ
   ở bước xác nhận đơn. Link cũ tới trang này (?intent=asap|scheduled) chuyển thẳng sang thực đơn. */
(function () {
  var intent = new URLSearchParams(location.search).get('intent') === 'scheduled' ? 'scheduled' : 'asap';
  try {
    localStorage.setItem('cosmo8-cafe-intent', intent);
    var co = JSON.parse(localStorage.getItem('cosmo8-cafe-checkout-v1') || '{}');
    if (intent === 'asap' || !co.pickup || co.pickup.mode !== 'scheduled') co.pickup = { mode: 'asap' };
    localStorage.setItem('cosmo8-cafe-checkout-v1', JSON.stringify(co));
  } catch (e) {}
  window.location.replace('./order-cafe.html');
})();
