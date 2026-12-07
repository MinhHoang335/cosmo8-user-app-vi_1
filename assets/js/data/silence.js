/* v1.9.0 — Đặt món tại quán (Silence Order): dữ liệu mẫu cho bản demo.
   Production: điểm QR, bàn, trạng thái bàn do backend quản lý cửa hàng cấp; token QR do backend ký.
   Bản demo dùng chi nhánh Nguyễn Huệ làm "COSMO8 Flagship" (2 tầng). */
(function () {
  window.COSMO8_SILENCE_DATA = {
    branch: { id: 'nguyen-hue', name: 'COSMO8 Flagship · Nguyễn Huệ', short: 'Flagship Nguyễn Huệ' },
    /* QR động đặt cố định. servicePointType: FLOOR_ZONE (tầng 1, nhận tại quầy) | TABLE (bàn tầng 2). */
    stations: [
      { stationId: 'F1-COSMETICS-COUNTER', branchId: 'nguyen-hue', floor: 1, servicePointType: 'FLOOR_ZONE', tableId: null, label: 'Tầng 1 · Nhận tại quầy', short: 'Tầng 1 — Nhận tại quầy', zone: 'Khu mỹ phẩm' },
      { stationId: 'F2-T01', branchId: 'nguyen-hue', floor: 2, servicePointType: 'TABLE', tableId: 'T01', tableLabel: 'Bàn 01', label: 'Tầng 2 · Bàn 01', short: 'Bàn 01' },
      { stationId: 'F2-T08', branchId: 'nguyen-hue', floor: 2, servicePointType: 'TABLE', tableId: 'T08', tableLabel: 'Bàn 08', label: 'Tầng 2 · Bàn 08', short: 'Bàn 08' },
      { stationId: 'F2-T12', branchId: 'nguyen-hue', floor: 2, servicePointType: 'TABLE', tableId: 'T12', tableLabel: 'Bàn 12', label: 'Tầng 2 · Bàn 12', short: 'Bàn 12' }
    ],
    /* Tài khoản mẫu: C8-1024 là tài khoản của máy này; 2 tài khoản còn lại mô phỏng khách khác ngồi cùng bàn. */
    accounts: [
      { id: 'C8-1024', name: 'Minh Anh', short: 'Minh A.', note: 'Tài khoản trên máy này' },
      { id: 'C8-2048', name: 'Quốc Bảo', short: 'Quốc B.', note: 'Khách mẫu ngồi Bàn 08' },
      { id: 'C8-3072', name: 'Thu Hà', short: 'Thu H.', note: 'Khách mẫu ngồi Bàn 08' }
    ],
    tokenTtlMs: 3 * 60 * 1000,
    bubbleTtlMs: 3 * 60 * 1000,
    /* v1.9.2: phiên đặt món tại quán (giỏ, quay lại từ Trang chủ) giữ tối đa 2 giờ kể từ lần quét gần nhất — GIẢ ĐỊNH. */
    flowTtlMs: 2 * 60 * 60 * 1000,
    /* v1.9.5: không có thao tác nào trong app 30 phút → đóng phiên (giỏ vẫn giữ, quét lại QR là tiếp tục). */
    idleTtlMs: 30 * 60 * 1000,
    /* Món tạm hết tại quầy tầng 2 (demo) — nhân viên bật/tắt trong panel demo. */
    defaultSoldOut: ['green-muse', 'cherry-rooibos'],
    unserveReasons: ['Khách không còn ở bàn', 'Yêu cầu trùng', 'Ngoài phạm vi phục vụ', 'Lý do khác'],
    hotline: '1900 8888'
  };
})();
