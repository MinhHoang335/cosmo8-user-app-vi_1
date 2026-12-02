/* Dữ liệu demo cho đặt mỹ phẩm online (kiểu sàn TMĐT): địa chỉ, đơn vị vận chuyển, khuyến mãi, voucher. */
(function () {
  window.COSMO8_SHOP_DATA = {
    defaultAddress: { name: 'Homa Đoàn', phone: '0912 345 678', line: 'Tầng 5, 72 Lê Thánh Tôn', ward: 'Phường Sài Gòn', city: 'TP. Hồ Chí Minh', inHcm: true },

    /* Vận chuyển. Hỏa tốc chỉ nội thành TP.HCM và trong khung giờ của đơn vị. */
    carriers: [
      { id: 'ghtk', name: 'Giao Hàng Tiết Kiệm', tier: 'Tiết kiệm', fee: 18000, days: [3, 5], logo: 'GHTK', color: '#00904a' },
      { id: 'ghn', name: 'Giao Hàng Nhanh', tier: 'Tiêu chuẩn', fee: 25000, days: [2, 3], logo: 'GHN', color: '#f26522' },
      { id: 'jt', name: 'J&T Express', tier: 'Nhanh', fee: 32000, days: [1, 2], logo: 'J&T', color: '#d71920' },
      { id: 'ahamove', name: 'Ahamove', tier: 'Hỏa tốc', fee: 45000, hours: [2, 4], express: true, from: '08:00', to: '18:00', logo: 'AHA', color: '#ff7a00' },
      { id: 'grab', name: 'GrabExpress', tier: 'Hỏa tốc', fee: 52000, hours: [1, 2], express: true, from: '08:00', to: '20:00', logo: 'Grab', color: '#00b14f' }
    ],
    /* Nhận tại cửa hàng: miễn phí, sẵn sàng sau 2 giờ trong giờ mở cửa (09:00–22:00), giữ hàng 3 ngày. */
    pickup: { prepHours: 2, open: '09:00', close: '22:00', holdDays: 3 },

    /* Khuyến mãi mỹ phẩm — tự động áp dụng, cộng dồn giữa các nhóm khác nhau. */
    /* v1.4: miễn phí giao tiêu chuẩn/tiết kiệm/nhanh khi giá trị hàng (sau giảm giá sản phẩm) từ 500.000 ₫. Hỏa tốc vẫn tính phí. */
    freeShipThreshold: 500000,

    autoPromotions: [
      { id: 'serum-week', title: 'Tuần lễ serum · giảm 15%', desc: 'Giảm 15% trên giá mỗi serum.', category: 'serum', percent: 15 },
      { id: 'cleanser-refresh', title: 'Ưu đãi sữa rửa mặt · giảm 25%', desc: 'Giảm 25% trên giá mỗi sữa rửa mặt.', category: 'cleanser', percent: 25 },
      { id: 'mask-2-1', title: 'Combo mặt nạ mua 2 tặng 1', desc: 'Mua 2 tặng 1: cứ 3 mặt nạ trong giỏ, món giá thấp nhất được tặng.', category: 'mask', bundle: 3, unit: 'mặt nạ' },
      { id: 'routine', title: 'Trọn bộ chu trình · giảm 50.000 ₫', desc: 'Đơn từ 3 sản phẩm và từ 500.000 ₫.', minItems: 3, minSubtotal: 500000, amount: 50000 }
    ],

    /* Voucher của shop (chọn 1) và voucher vận chuyển (chọn 1). */
    shopVouchers: [
      { id: 'sv-skin50', code: 'SKIN50', title: 'Giảm 50.000 ₫', desc: 'Đơn mỹ phẩm từ 400.000 ₫.', amount: 50000, minSubtotal: 400000, expires: '31/12/2026' },
      { id: 'sv-beauty10', code: 'BEAUTY10', title: 'Giảm 10%, tối đa 80.000 ₫', desc: 'Đơn mỹ phẩm từ 300.000 ₫.', percent: 10, maxDiscount: 80000, minSubtotal: 300000, expires: '15/12/2026' },
      { id: 'sv-gold8', title: 'Hạng Vàng: giảm 8%, tối đa 60.000 ₫', desc: 'Dành riêng hạng Vàng, đơn từ 250.000 ₫.', percent: 8, maxDiscount: 60000, minSubtotal: 250000, expires: '31/12/2026', personal: true, tier: 'gold' },
      /* PLACEHOLDER — giá trị voucher Kim cương cần PM chốt */
      { id: 'sv-diamond12', title: 'Hạng Kim cương: giảm 12%, tối đa 100.000 ₫', desc: 'Dành riêng hạng Kim cương, đơn từ 250.000 ₫.', percent: 12, maxDiscount: 100000, minSubtotal: 250000, expires: '31/12/2026', personal: true, tier: 'diamond' }
    ],
    shipVouchers: [
      { id: 'fs30', code: 'FREESHIP30', title: 'Giảm 30.000 ₫ phí vận chuyển', desc: 'Đơn từ 200.000 ₫, giao tiêu chuẩn/tiết kiệm/nhanh.', shipAmount: 30000, minSubtotal: 200000, noExpress: true, expires: '31/12/2026' },
      { id: 'fsx', code: 'HOATOC50', title: 'Giảm 50% phí hỏa tốc, tối đa 25.000 ₫', desc: 'Chỉ áp dụng giao hỏa tốc.', shipPercent: 50, maxDiscount: 25000, expressOnly: true, expires: '31/12/2026' }
    ],
    /* Điểm: 100 điểm = 50.000 ₫, dùng tối đa 5.000 điểm và không quá 50% giá trị hàng. */
    pointsPerVnd: 10000
  };
})();
