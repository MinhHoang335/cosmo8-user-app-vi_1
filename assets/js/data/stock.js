/* Tồn kho theo TỪNG CỬA HÀNG — BR-08 FN6/FN6a/FN6b (quyết định PM 2026-08-10).
 *
 * User app KHÔNG hiện `Còn hàng`/`Hết hàng` nhị phân và KHÔNG BAO GIỜ hiện số lượng.
 * Nó hiện ĐỘ PHỦ CỬA HÀNG: `N/M` = số cửa hàng khả dụng trên tổng số cửa hàng
 * đang hoạt động. `N` đếm cả cửa hàng đang `SẮP HẾT` (FN6a — sắp hết vẫn bán được).
 *
 * ⚠️ Đây là PROTOTYPE: sản phẩm thật lấy tồn từ POS theo từng `storeId`. Ở đây tồn
 * được suy DETERMINISTIC từ cặp (productId, storeId) để hai màn `product-detail` và
 * `store-availability` luôn nói cùng một con số — dữ liệu nhảy giữa hai màn là lỗi
 * prototype hay bị bắt nhất. Không dùng Math.random().
 */
(function () {
  var LEVEL = { IN: 'in', LOW: 'low', OUT: 'out', UNKNOWN: 'unknown' };

  /* Hash ổn định (FNV-1a 32-bit) — cùng input luôn ra cùng output, kể cả sau reload. */
  function hash(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  /* Mức tồn của một SKU tại một cửa hàng. Sản phẩm khai `inStock: false` = hết ở
     MỌI cửa hàng (0/M) — đó là cách data hiện tại diễn đạt "ngừng bán". */
  /* PR29b (PM 2026-08-20) — grain thật của tồn là cặp (PHIÊN BẢN × CỬA HÀNG). `variantId`
     rỗng nghĩa là sản phẩm một phiên bản: khoá hash giữ nguyên như trước để con số cũ
     không nhảy. Trạng thái UNKNOWN (chưa có bản ghi tồn) là ca riêng của PR32 — nó KHÔNG
     phải "hết hàng", nên không gộp vào OUT. */
  function levelAt(product, storeId, variantId) {
    if (!product || product.inStock === false) return LEVEL.OUT;
    var key = product.id + '|' + storeId + (variantId ? '|' + variantId : '');
    if (hash('unknown|' + key) % 100 < 8) return LEVEL.UNKNOWN;  // ~8% cặp chưa có bản ghi tồn
    var bucket = hash(key) % 100;
    if (bucket < 18) return LEVEL.OUT;   // ~18% cửa hàng hết
    if (bucket < 30) return LEVEL.LOW;   // ~12% sắp hết — VẪN tính là còn (FN6a)
    return LEVEL.IN;
  }

  function isAvailable(product, storeId, variantId) {
    var level = levelAt(product, storeId, variantId);
    // PR32 — cửa hàng chưa có bản ghi tồn ⛔ KHÔNG tính vào `N`, và cũng không phải "hết".
    return level === LEVEL.IN || level === LEVEL.LOW;
  }

  /* Độ phủ `N/M` — M chỉ đếm cửa hàng ĐANG HOẠT ĐỘNG (FN6b). */
  function coverage(product, variantId) {
    var stores = (window.COSMO8_STORES && window.COSMO8_STORES.all()) || [];
    // PR31 — chỉ cửa hàng ĐANG HOẠT ĐỘNG; cửa hàng đã đóng không vào danh sách và không vào M.
    var active = stores.filter(function (store) { return store.isActive !== false; });
    var available = active.filter(function (store) { return isAvailable(product, store.id, variantId); });
    return { available: available.length, total: active.length, stores: active };
  }

  /* PR15 — MỘT DÒNG MỖI PHIÊN BẢN. Sản phẩm không khai `variants` ra đúng một dòng, dùng
     chung đường này: ⛔ không dựng nhánh hiển thị thứ hai cho ca một phiên bản. */
  function variantsOf(product) {
    var list = (product && product.variants) || [];
    return list.length ? list : [{ id: '', name: product && product.volumeLabel ? product.volumeLabel : 'Standard' }];
  }

  function coverageLines(product) {
    return variantsOf(product).map(function (variant) {
      var c = coverage(product, variant.id);
      return {
        variantId: variant.id,
        variantName: variant.name,
        available: c.available,
        total: c.total,
        label: c.total === 0
          ? 'No stores yet'
          : (c.available ? 'Available at ' + c.available + ' of ' + c.total + ' stores'
                         : 'Unavailable at all ' + c.total + ' stores')
      };
    });
  }

  /* PR15a — dòng tổng kết cấp sản phẩm là một NHÃN, không phải con số: `Available` khi
     ≥1 phiên bản còn ở ≥1 cửa hàng. ⛔ Không bao giờ gộp `N/M` lên cấp sản phẩm (Q6). */
  function productVerdict(product) {
    var lines = coverageLines(product);
    return lines.some(function (line) { return line.available > 0; }) ? 'in' : 'out';
  }

  /* Câu chữ dùng chung cho mọi bề mặt user-app — một nguồn để hai màn không lệch lời. */
  function coverageLabel(product) {
    var c = coverage(product);
    if (!c.total) return 'Chưa có cửa hàng nào';
    if (!c.available) return 'Hết hàng ở cả ' + c.total + ' cửa hàng';
    return 'Còn ở ' + c.available + '/' + c.total + ' cửa hàng';
  }

  window.COSMO8_STOCK = {
    LEVEL: LEVEL,
    levelAt: levelAt,
    isAvailable: isAvailable,
    coverage: coverage,
    coverageLabel: coverageLabel,
    coverageLines: coverageLines,
    productVerdict: productVerdict,
    variantsOf: variantsOf
  };
})();
