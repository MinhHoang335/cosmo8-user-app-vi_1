/* Shared silent-order prototype data. POS will replace this adapter in production.
   Store identity comes from the canonical store catalog; this file only owns
   cafe-specific operating metadata and menu availability. */
(function () {
  /* v1.4: giờ mở/đóng quầy cafe lấy theo giờ hoạt động của từng chi nhánh (stores.js). App nhận đơn & giờ hẹn từ 30 phút sau mở đến 30 phút trước đóng. lat/lng dùng để tìm quán gần nhất. */
  var cafeMeta = {
    'nguyen-hue': { eta: '10–15 phút', prepMin: 15, tint: 'tint-rose', isOpen: true, lat: 10.7745, lng: 106.7035 },
    'landmark': { eta: '15–20 phút', prepMin: 20, tint: 'tint-lav', isOpen: true, lat: 10.7950, lng: 106.7218 },
    'thao-dien': { eta: '10–15 phút', prepMin: 15, tint: 'tint-ice', isOpen: true, lat: 10.8040, lng: 106.7365 },
    'crescent': { eta: '20–25 phút', prepMin: 25, tint: 'tint-champ', isOpen: false, lat: 10.7290, lng: 106.7190 }
  };
  var catalog = window.COSMO8_STORES ? window.COSMO8_STORES.all() : [];
  var cafeStores = catalog.filter(function (store) {
    return store.cafe && cafeMeta[store.id];
  }).map(function (store) {
    var meta = cafeMeta[store.id];
    var hm = /(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/.exec(store.hours || '') || [null, '07:00', '22:00'];
    var open = hm[1].padStart(5, '0'), close = hm[2].padStart(5, '0');
    return {
      id: store.id,
      name: store.name,
      address: store.address,
      distance: store.distance,
      hours: open + '–' + close,
      eta: meta.eta,
      open: open,
      close: close,
      prepMin: meta.prepMin,
      lat: meta.lat,
      lng: meta.lng,
      tint: meta.tint,
      isOpen: meta.isOpen,
      cafeEnabled: true
    };
  });

  window.COSMO8_CAFE_DATA = {
    stores: cafeStores,
    modifierGroups: {
      size: { id: 'size', name: 'Kích cỡ', type: 'single', required: true, options: [
        { id: 'regular', name: 'Size M', price: 0 },
        { id: 'large', name: 'Size L', price: 10000 }
      ] },
      temperature: { id: 'temperature', name: 'Nóng / lạnh', type: 'single', required: true, options: [
        { id: 'iced', name: 'Lạnh', price: 0 },
        { id: 'hot', name: 'Nóng', price: 0 }
      ] },
      ice: { id: 'ice', name: 'Lượng đá', type: 'single', required: true, showWhen: { group: 'temperature', notValue: 'hot' }, options: [
        { id: 'regular', name: 'Đá bình thường', price: 0 },
        { id: 'less', name: 'Ít đá', price: 0 },
        { id: 'none', name: 'Không đá', price: 0 },
        { id: 'separate', name: 'Đá để riêng', price: 0 }
      ] },
      milk: { id: 'milk', name: 'Loại sữa', type: 'single', required: true, options: [
        { id: 'fresh', name: 'Sữa tươi', price: 0 },
        { id: 'oat', name: 'Sữa yến mạch', price: 10000 },
        { id: 'almond', name: 'Sữa hạnh nhân', price: 12000 }
      ] },
      sweetness: { id: 'sweetness', name: 'Lượng đường', type: 'single', required: true, options: [
        { id: 'regular', name: '100% đường', price: 0 },
        { id: 'seventy', name: '70% đường', price: 0 },
        { id: 'less', name: '50% đường', price: 0 },
        { id: 'none', name: 'Không đường', price: 0 }
      ] },
      extras: { id: 'extras', name: 'Topping', type: 'multiple', required: false, options: [
        { id: 'espresso-shot', name: 'Thêm shot espresso', price: 15000 },
        { id: 'cream', name: 'Kem tươi', price: 10000 },
        { id: 'cheese-foam', name: 'Kem phô mai', price: 12000 },
        { id: 'pearl', name: 'Trân châu trắng', price: 8000 }
      ] },
      pastryPrep: { id: 'pastryPrep', name: 'Cách dùng', type: 'single', required: true, options: [
        { id: 'warm', name: 'Hâm nóng', price: 0 },
        { id: 'as-is', name: 'Để nguyên', price: 0 }
      ] }
    },
    menuItems: [
      { id: 'phin-sua-da', category: 'coffee', name: 'Cà phê sữa đá', description: 'Cà phê phin Robusta, sữa đặc, đậm vị truyền thống.', price: 39000, emoji: '🧋', tint: 'tint-champ', modifiers: ['size', 'ice', 'sweetness', 'extras'] },
      { id: 'bac-xiu', category: 'coffee', name: 'Bạc xỉu', description: 'Nhiều sữa, ít cà phê, béo nhẹ dễ uống.', price: 42000, emoji: '🥛', tint: 'tint-rose', modifiers: ['size', 'temperature', 'ice', 'sweetness', 'extras'] },
      { id: 'signature-espresso', category: 'coffee', name: 'Espresso Signature', description: 'Hai shot espresso với lớp crema dày.', price: 55000, emoji: '☕', tint: 'tint-rose', modifiers: ['size', 'temperature', 'ice', 'sweetness', 'extras'] },
      { id: 'almond-latte', category: 'coffee', name: 'Latte hạnh nhân', description: 'Espresso, sữa nóng đánh mịn và hạnh nhân rang.', price: 65000, emoji: '🥛', tint: 'tint-champ', modifiers: ['size', 'temperature', 'ice', 'milk', 'sweetness', 'extras'] },
      { id: 'coconut-cold-brew', category: 'coffee', name: 'Cold brew nước dừa', description: 'Cà phê ủ lạnh 18 giờ cùng nước dừa tươi.', price: 69000, emoji: '🥥', tint: 'tint-ice', modifiers: ['size', 'ice', 'sweetness', 'extras'] },
      { id: 'jasmine-green-tea', category: 'tea', name: 'Trà xanh hoa nhài', description: 'Trà xanh tươi ướp hoa nhài thơm dịu.', price: 49000, emoji: '🍵', tint: 'tint-lav', modifiers: ['size', 'temperature', 'ice', 'sweetness', 'extras'] },
      { id: 'peach-oolong', category: 'tea', name: 'Trà ô long đào', description: 'Ô long ủ lạnh cùng đào ngâm ngọt dịu.', price: 59000, emoji: '🍑', tint: 'tint-champ', modifiers: ['size', 'ice', 'sweetness', 'extras'] },
      { id: 'lychee-black-tea', category: 'tea', name: 'Trà đen vải', description: 'Trà đen, vải thiều và chút chanh tươi.', price: 55000, emoji: '🫖', tint: 'tint-rose', modifiers: ['size', 'ice', 'sweetness', 'extras'] },
      { id: 'butter-croissant', category: 'pastry', name: 'Croissant bơ', description: 'Vỏ giòn xốp, nướng mới mỗi sáng.', price: 45000, emoji: '🥐', tint: 'tint-champ', modifiers: ['pastryPrep'] },
      { id: 'matcha-cheesecake', category: 'pastry', name: 'Cheesecake matcha', description: 'Phô mai mềm mịn trên đế bánh quy matcha.', price: 62000, emoji: '🍰', tint: 'tint-lav', modifiers: [] },
      { id: 'almond-tart', category: 'pastry', name: 'Tart hạnh nhân', description: 'Vỏ tart giòn, nhân kem hạnh nhân frangipane.', price: 52000, emoji: '🥧', tint: 'tint-ice', modifiers: ['pastryPrep'] }
    ],
    /* Món nào có trong danh sách = còn phục vụ tại cửa hàng; món còn lại vẫn hiện trên menu nhưng mờ ("Tạm hết"). */
    storeAvailability: {
      'nguyen-hue': ['phin-sua-da', 'bac-xiu', 'signature-espresso', 'almond-latte', 'coconut-cold-brew', 'jasmine-green-tea', 'peach-oolong', 'butter-croissant', 'matcha-cheesecake'],
      'landmark': ['phin-sua-da', 'bac-xiu', 'signature-espresso', 'almond-latte', 'coconut-cold-brew', 'jasmine-green-tea', 'peach-oolong', 'butter-croissant', 'matcha-cheesecake'],
      'thao-dien': ['phin-sua-da', 'signature-espresso', 'almond-latte', 'jasmine-green-tea', 'peach-oolong', 'lychee-black-tea', 'butter-croissant', 'almond-tart'],
      'crescent': []
    },

    /* ── Khuyến mãi chung: tự động áp dụng, hệ thống chọn mức có lợi nhất (không cộng dồn giữa các KM chung). ── */
    autoPromotions: [
      { id: 'preorder10', title: 'Giảm 10% đơn đặt trước qua app', desc: 'Đơn từ 100.000 ₫, giảm tối đa 30.000 ₫. Không cộng dồn với ưu đãi tự động khác.', minSubtotal: 100000, percent: 10, maxDiscount: 30000 },
      { id: 'duo15', title: 'Đi đôi vui hơn: giảm 15.000 ₫', desc: 'Đơn có từ 2 đồ uống. Không cộng dồn với ưu đãi tự động khác.', minDrinks: 2, amount: 15000 }
    ],

    /* ── Mã khuyến mãi nhập tay ── */
    promoCodes: {
      'CAFE20': { code: 'CAFE20', title: 'Mã CAFE20 · Giảm 20%', desc: 'Giảm 20%, tối đa 25.000 ₫ cho đơn từ 60.000 ₫.', percent: 20, maxDiscount: 25000, minSubtotal: 60000 },
      'COSMO8NEW': { code: 'COSMO8NEW', title: 'Mã COSMO8NEW · Giảm 30.000 ₫', desc: 'Áp dụng cho đơn từ 90.000 ₫.', amount: 30000, minSubtotal: 90000 },
      /* Demo: mã test luồng đơn 0 ₫ — miễn phí toàn bộ đơn. */
      'FREE': { code: 'FREE', title: 'Mã FREE · Miễn phí toàn bộ đơn', desc: 'Mã test: giảm 100% giá trị đơn.', percent: 100 }
    },

    /* ── Voucher riêng của khách (seed cho bản demo) ── */
    personalVouchers: [
      { id: 'pv-birthday', title: 'Quà sinh nhật: tặng 1 đồ uống size M', desc: 'Giảm tối đa 65.000 ₫ — áp dụng cho món nước có giá cao nhất trong đơn.', type: 'free-drink', maxDiscount: 65000, expires: '31/12/2026' },
      { id: 'pv-gold25', title: 'Hạng Vàng: giảm 25.000 ₫', desc: 'Cho đơn cafe từ 99.000 ₫.', amount: 25000, minSubtotal: 99000, expires: '15/12/2026', tier: 'gold' },
      /* PLACEHOLDER — giá trị voucher Kim cương cần PM chốt */
      { id: 'pv-diamond40', title: 'Hạng Kim cương: giảm 40.000 ₫', desc: 'Cho đơn cafe từ 99.000 ₫.', amount: 40000, minSubtotal: 99000, expires: '15/12/2026', tier: 'diamond' },
      { id: 'pv-weekend', title: 'Cuối tuần: giảm 15%', desc: 'Tối đa 40.000 ₫, đơn từ 150.000 ₫.', percent: 15, maxDiscount: 40000, minSubtotal: 150000, expires: '28/12/2026' }
    ],

    /* ── Phương thức thanh toán ── */
    paymentMethods: [
      { id: 'vietqr', group: 'Chuyển khoản', name: 'Chuyển khoản ngân hàng (VietQR)', note: 'Quét mã QR bằng app ngân hàng bất kỳ', icon: 'qr', online: true },
      { id: 'momo', group: 'Ví điện tử', name: 'Ví MoMo', note: 'Chuyển sang ứng dụng MoMo để xác nhận', icon: 'momo', online: true },
      { id: 'zalopay', group: 'Ví điện tử', name: 'Ví ZaloPay', note: 'Chuyển sang ứng dụng ZaloPay để xác nhận', icon: 'zalopay', online: true },
      { id: 'shopeepay', group: 'Ví điện tử', name: 'ShopeePay', note: 'Chuyển sang ứng dụng Shopee để xác nhận', icon: 'shopeepay', online: true },
      { id: 'applepay', group: 'Ví điện tử', name: 'Apple Pay', note: 'Xác nhận bằng Face ID / Touch ID', icon: 'applepay', online: true },
      { id: 'card', group: 'Thẻ', name: 'Thẻ quốc tế Visa / Mastercard / JCB', note: 'Nhập thông tin thẻ, xác thực OTP 3-D Secure', icon: 'card', online: true },
      { id: 'atm', group: 'Thẻ', name: 'Thẻ ATM nội địa (NAPAS)', note: 'Thẻ có đăng ký thanh toán trực tuyến', icon: 'atm', online: true },
      { id: 'cod', group: 'Tiền mặt', name: 'Tiền mặt khi nhận món', note: 'Thanh toán tại quầy khi lấy món', icon: 'cash', online: false }
    ],

    /* 1 điểm cho mỗi 10.000 ₫ thực trả — theo chính sách tích điểm của app. */
    pointsPerVnd: 10000
  };
})();
