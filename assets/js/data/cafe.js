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
    /* v1.8.1 — Thực đơn Inner Beauty Café theo cosmo8.co/fnb (tên, giá, mô tả, ảnh lấy từ website; ảnh tải trực tiếp từ cosmo8.co). Website ghi thực đơn có thể thay đổi — POS8 là nguồn đúng. */
    menuItems: [
      { id: 'spirulina-inner-b', category: 'inner-beauty', name: 'Spirulina Inner-B', description: 'Xanh biếc lấp lánh, mát lạnh và thanh nhẹ.', price: 89000, image: 'https://cosmo8.co/assets/photos/menu/spirulina.webp?v=54b7270c45', emoji: '🌿', tint: 'tint-champ', modifiers: ['ice', 'sweetness'] },
      { id: 'collagen-inner-b', category: 'inner-beauty', name: 'Collagen Inner-B', description: 'Đỏ ruby tươi tắn, chua ngọt tràn đầy sức sống.', price: 89000, image: 'https://cosmo8.co/assets/photos/menu/collagen.webp?v=ab1a712a44', emoji: '✨', tint: 'tint-champ', modifiers: ['ice', 'sweetness'] },
      { id: 'hyaluronic-inner-b', category: 'inner-beauty', name: 'Hyaluronic Acid Inner-B', description: 'Vàng óng trong veo, ngọt thanh và rạng rỡ.', price: 89000, image: 'https://cosmo8.co/assets/photos/menu/hyaluronic.webp?v=3828ec01f7', emoji: '💧', tint: 'tint-champ', modifiers: ['ice', 'sweetness'] },
      { id: 'vitamin-inner-b', category: 'inner-beauty', name: 'Vitamin Inner-B', description: 'Hổ phách căng mọng, ngọt dịu từng ngụm.', price: 89000, image: 'https://cosmo8.co/assets/photos/menu/vitamin.webp?v=33f0b3a841', emoji: '🍊', tint: 'tint-champ', modifiers: ['ice', 'sweetness'] },
      { id: 'calamansi-tea', category: 'tea', name: 'Calamansi Tea', description: 'Chua thanh tươi rói, sảng khoái tức thì.', price: 39000, image: 'https://cosmo8.co/assets/photos/menu/calamansi.webp?v=2066225916', emoji: '🍋', tint: 'tint-champ', modifiers: ['temperature', 'ice', 'sweetness'] },
      { id: 'oolong-jeju', category: 'tea', name: 'Oolong Jeju', description: 'Êm và sâu, như buổi chiều lặng gió trên đảo.', price: 55000, image: 'https://cosmo8.co/assets/photos/menu/oolong.webp?v=bbeb5c58bd', emoji: '🍵', tint: 'tint-champ', modifiers: ['temperature', 'ice', 'sweetness'] },
      { id: 'cherry-rooibos', category: 'tea', name: 'Cherry Rooibos', description: 'Đỏ ấm ngọt thơm, cho phút giây thả lỏng.', price: 55000, image: 'https://cosmo8.co/assets/photos/menu/rooibos.webp?v=1425b1c638', emoji: '🍒', tint: 'tint-champ', modifiers: ['temperature', 'ice', 'sweetness'] },
      { id: 'chamomile-lavender', category: 'tea', name: 'Chamomile Lavender', description: 'Dịu êm hương hoa, như lời chúc ngủ ngon.', price: 55000, image: 'https://cosmo8.co/assets/photos/menu/chamomile.webp?v=942c4485ec', emoji: '🌼', tint: 'tint-champ', modifiers: ['temperature', 'ice', 'sweetness'] },
      { id: 'pink-crush', category: 'smoothie', name: 'Pink Crush', description: 'Hồng phấn mềm mịn, ngọt dịu như nắng sớm.', price: 92000, image: 'https://cosmo8.co/assets/photos/menu/pink-crush.webp?v=3024a909e1', emoji: '🍓', tint: 'tint-champ', modifiers: ['size', 'sweetness'] },
      { id: 'green-muse', category: 'smoothie', name: 'Green Muse', description: 'Xanh mát như khu vườn sau cơn mưa.', price: 109000, image: 'https://cosmo8.co/assets/photos/menu/green-muse.webp?v=3833126d49', emoji: '🥬', tint: 'tint-champ', modifiers: ['size', 'sweetness'] },
      { id: 'rainbow-glow', category: 'smoothie', name: 'Rainbow Glow', description: 'Ba tầng sắc màu, một thiên đường nhỏ trong ly.', price: 99000, image: 'https://cosmo8.co/assets/photos/menu/rainbow-glow.webp?v=db3a9a0e4e', emoji: '🌈', tint: 'tint-champ', modifiers: ['size', 'sweetness'] },
      { id: 'golden-hour', category: 'smoothie', name: 'Golden Hour', description: 'Sắc hoàng hôn béo nhẹ, cho buổi chiều chậm lại.', price: 99000, image: 'https://cosmo8.co/assets/photos/menu/golden-hour.webp?v=73a957c12b', emoji: '🥭', tint: 'tint-champ', modifiers: ['size', 'sweetness'] }
    ],
    /* Món nào có trong danh sách = còn phục vụ tại cửa hàng; món còn lại vẫn hiện trên menu nhưng mờ ("Tạm hết"). */
    storeAvailability: {
      'nguyen-hue': ['spirulina-inner-b', 'collagen-inner-b', 'hyaluronic-inner-b', 'vitamin-inner-b', 'calamansi-tea', 'oolong-jeju', 'cherry-rooibos', 'chamomile-lavender', 'pink-crush', 'green-muse', 'rainbow-glow', 'golden-hour'],
      'landmark': ['spirulina-inner-b', 'collagen-inner-b', 'hyaluronic-inner-b', 'vitamin-inner-b', 'calamansi-tea', 'oolong-jeju', 'cherry-rooibos', 'chamomile-lavender', 'pink-crush', 'rainbow-glow', 'golden-hour'],
      'thao-dien': ['spirulina-inner-b', 'collagen-inner-b', 'hyaluronic-inner-b', 'vitamin-inner-b', 'calamansi-tea', 'oolong-jeju', 'chamomile-lavender', 'pink-crush', 'green-muse', 'golden-hour'],
      'crescent': []
    },

    /* v1.9.0: channels = kênh được áp ('app' = đặt trước qua app, 'onsite' = đặt món tại quán sau khi quét QR). Thiếu channels = chỉ 'app'.
       ── Khuyến mãi chung: tự động áp dụng, hệ thống chọn mức có lợi nhất (không cộng dồn giữa các KM chung). ── */
    autoPromotions: [
      { id: 'preorder10', title: 'Giảm 10% đơn đặt trước qua app', desc: 'Đơn từ 100.000 ₫, giảm tối đa 30.000 ₫. Không cộng dồn với ưu đãi tự động khác.', minSubtotal: 100000, percent: 10, maxDiscount: 30000, channels: ['app'] },
      { id: 'duo15', title: 'Đi đôi vui hơn: giảm 15.000 ₫', desc: 'Đơn có từ 2 đồ uống. Không cộng dồn với ưu đãi tự động khác.', minDrinks: 2, amount: 15000, channels: ['app', 'onsite'] },
      /* v1.9.0 — Ưu đãi kênh "Tại cửa hàng" (chỉ áp cho Đặt món tại quán / Silence Order). Giá trị là GIẢ ĐỊNH — chờ marketing chốt. */
      { id: 'onsite8', title: 'Ưu đãi tại quán: giảm 8%', desc: 'Đơn đặt tại quán từ 150.000 ₫, giảm tối đa 20.000 ₫.', minSubtotal: 150000, percent: 8, maxDiscount: 20000, channels: ['onsite'] }
    ],

    /* ── Mã khuyến mãi nhập tay ── */
    promoCodes: {
      'CAFE20': { code: 'CAFE20', title: 'Mã CAFE20 · Giảm 20%', desc: 'Giảm 20%, tối đa 25.000 ₫ cho đơn từ 60.000 ₫.', percent: 20, maxDiscount: 25000, minSubtotal: 60000, channels: ['app', 'onsite'] },
      'COSMO8NEW': { code: 'COSMO8NEW', title: 'Mã COSMO8NEW · Giảm 30.000 ₫', desc: 'Áp dụng cho đơn từ 90.000 ₫.', amount: 30000, minSubtotal: 90000, channels: ['app'] },
      /* Demo: mã test luồng đơn 0 ₫ — miễn phí toàn bộ đơn. */
      'FREE': { code: 'FREE', title: 'Mã FREE · Miễn phí toàn bộ đơn', desc: 'Mã test: giảm 100% giá trị đơn.', percent: 100, channels: ['app', 'onsite'] }
    },

    /* ── Voucher riêng của khách (seed cho bản demo) ── */
    personalVouchers: [
      { id: 'pv-birthday', title: 'Quà sinh nhật: tặng 1 đồ uống size M', desc: 'Giảm tối đa 65.000 ₫ — áp dụng cho món nước có giá cao nhất trong đơn.', type: 'free-drink', maxDiscount: 65000, expires: '31/12/2026', channels: ['app', 'onsite'] },
      { id: 'pv-gold25', title: 'Hạng Vàng: giảm 25.000 ₫', desc: 'Cho đơn cafe từ 99.000 ₫.', amount: 25000, minSubtotal: 99000, expires: '15/12/2026', tier: 'gold', channels: ['app', 'onsite'] },
      /* PLACEHOLDER — giá trị voucher Kim cương cần PM chốt */
      { id: 'pv-diamond40', title: 'Hạng Kim cương: giảm 40.000 ₫', desc: 'Cho đơn cafe từ 99.000 ₫.', amount: 40000, minSubtotal: 99000, expires: '15/12/2026', tier: 'diamond', channels: ['app', 'onsite'] },
      { id: 'pv-weekend', title: 'Cuối tuần: giảm 15%', desc: 'Tối đa 40.000 ₫, đơn từ 150.000 ₫.', percent: 15, maxDiscount: 40000, minSubtotal: 150000, expires: '28/12/2026', channels: ['app'] }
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
