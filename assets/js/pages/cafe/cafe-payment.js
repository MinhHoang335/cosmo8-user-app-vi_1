/* Thanh toán online (giả lập cổng): VietQR, ví MoMo/ZaloPay/ShopeePay, Apple Pay, thẻ quốc tế, thẻ ATM nội địa.
   Đơn tạo ra ở trạng thái "Chờ thanh toán" (chưa gửi quầy). Thành công → "Đã đặt" → màn theo dõi đơn.
   Thất bại / hết hạn / khách hủy → đơn chuyển "Đã hủy" với lý do, voucher được trả lại. */
(function () {
  var state = window.cafeOrderState;
  var service = window.cafeOrderService;
  var ui = window.cafeUi;
  var esc = ui.escapeHtml;
  var fmt = state.formatVnd;
  /* Bộ chuyển: mặc định là đơn cafe; trang thanh toán mỹ phẩm khai window.PAYMENT_ADAPTER riêng. */
  var A = window.PAYMENT_ADAPTER || {
    getOrder: function (id) { return state.getOrder(id); },
    markPaid: function (id, d) { service.markPaid(id, d); },
    fail: function (id, reason) { return service.failPayment(id, reason); },
    changeMethod: function (id, methodId) { service.changePaymentMethod(id, methodId); },
    successUrl: function (id) { return './cafe-order-status.html?order=' + encodeURIComponent(id) + '&placed=1'; },
    viewUrl: function (id) { return './cafe-order-status.html?order=' + encodeURIComponent(id); },
    retry: function (id) { var n = state.restoreDraftFromOrder(state.getOrder(id)); if (window.appToast) window.appToast.flash('Đã thêm lại ' + n + ' món vào giỏ', 'success'); window.location.href = './cafe-review.html'; },
    merchant: 'COSMO8 Cafe',
    listUrl: '../orders/order-history.html'
  };
  var orderId = new URLSearchParams(window.location.search).get('order');
  var order = A.getOrder(orderId);
  if (!order) { window.location.replace(A.listUrl); return; }
  /* v1.4: đơn 0đ không cần cổng thanh toán (không hiện QR). */
  if (order.payment.status === 'pending' && !(order.total > 0)) { A.markPaid(order.id, { zeroTotal: true }); window.location.replace(A.successUrl(order.id)); return; }
  if (order.payment.status !== 'pending') { window.location.replace(A.viewUrl(order.id)); return; }
  /* Thoát giữa chừng → về màn đơn (trạng thái "Chờ thanh toán", có nút Thanh toán tiếp). */
  document.getElementById('payBack').href = A.viewUrl(order.id);

  var method = state.paymentMethodById(order.payment.method);
  var panel = document.getElementById('payPanel');
  var finished = false;
  var timer = null;
  var otpTries = 0;
  /* v1.8.6 — Khách đổi ý / không còn nhu cầu: nút "Ngừng thanh toán & hủy đơn" luôn có ngay dưới khu vực thanh toán
     (QR, thông tin thẻ, ví…). Ẩn khi đang xử lý / đã có kết quả (các màn đó có nút riêng). */
  var abortBox = document.createElement('div');
  abortBox.className = 'pay-abort';
  /* v2.1.0 — Figma: ĐỔI PHƯƠNG THỨC (Secondary L) + HUỶ ĐƠN (Text) dưới khu vực thanh toán. */
  abortBox.innerHTML = '<p class="c8-pay-note" id="payNote"></p><button class="btn btn-lg btn-secondary btn-block" type="button" id="payChange">Đổi phương thức</button><button class="btn btn-md btn-ghost btn-block" type="button" id="payAbort">Huỷ đơn</button>';
  panel.parentNode.insertBefore(abortBox, panel.nextSibling);
  abortBox.querySelector('#payChange').addEventListener('click', function () { showChange(); });
  abortBox.querySelector('#payAbort').addEventListener('click', function () {
    ui.confirm({ title: 'Ngừng thanh toán và hủy đơn?', text: 'Đơn #' + order.id + ' sẽ bị hủy, voucher và điểm đã dùng (nếu có) được hoàn lại.', confirmLabel: 'Hủy đơn', cancelLabel: 'Tiếp tục', danger: true })
      .then(function (yes) { if (yes) hardFail('Khách ngừng thanh toán và hủy đơn'); });
  });

  document.getElementById('payOrderLabel').textContent = 'Đơn #' + order.id;
  document.getElementById('payAmount').textContent = fmt(order.total);
  document.getElementById('payMethodLabel').textContent = method.name;

  /* ── Đếm ngược thời hạn thanh toán ── */
  function startTimer() {
    var el = document.getElementById('payTimer');
    var text = document.getElementById('payTimerText');
    el.hidden = false;
    function tick() {
      var left = Math.max(0, new Date(order.payment.expiresAt).getTime() - Date.now());
      var m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
      text.textContent = 'Đơn được giữ trong ' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      if (left <= 0) hardFail('Quá hạn thanh toán');
    }
    tick();
    timer = window.setInterval(tick, 1000);
  }

  /* ── Kết quả ── */
  function busy(message) {
    abortBox.hidden = true;
    panel.innerHTML = '<div class="pay-wallet"><div class="pay-spinner" aria-hidden="true"></div><p>' + esc(message) + '</p></div>';
  }
  function succeed(detail) {
    abortBox.hidden = true;
    if (finished) return;
    finished = true;
    window.clearInterval(timer);
    A.markPaid(order.id, detail || null);
    document.getElementById('payTimer').hidden = true;
    panel.innerHTML = '<div class="pay-result"><div class="cafe-status-icon is-done"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></div><h2>Thanh toán thành công</h2><p>Đơn #' + esc(order.id) + ' đã được gửi tới ' + esc(A.merchant) + '.<br>Đang chuyển sang màn theo dõi đơn…</p></div>';
    window.setTimeout(function () { window.location.replace(A.successUrl(order.id)); }, 1400);
  }
  function hardFail(reason) {
    abortBox.hidden = true;
    if (finished) return;
    finished = true;
    window.clearInterval(timer);
    var failed = A.fail(order.id, reason) || {};
    order.voucherReturned = failed.voucherReturned;
    document.getElementById('payTimer').hidden = true;
    panel.innerHTML = '<div class="pay-result"><div class="cafe-status-icon is-cancelled"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/><circle cx="12" cy="12" r="9"/></svg></div><h2>' + (/^Khách/.test(reason) ? 'Đã hủy đơn' : 'Thanh toán không thành công') + '</h2><p>Lý do: <strong>' + esc(reason) + '</strong></p><p>Đơn #' + esc(order.id) + ' đã chuyển sang trạng thái <strong>Đã hủy</strong>. Bạn chưa bị trừ tiền' + (order.voucherReturned ? ', voucher đã được trả lại vào ví' : '') + '.</p></div>' +
      '<div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="button" id="payRetry">Đặt lại đơn này</button><a class="btn btn-lg btn-secondary btn-block" href="' + A.viewUrl(order.id) + '">Xem đơn đã hủy</a></div>';
    document.getElementById('payRetry').addEventListener('click', function () {
      try { A.retry(order.id); } catch (error) { if (window.appToast) window.appToast.error(error.message); }
    });
  }

  /* Giao dịch lỗi / khách hủy giao dịch: KHÔNG hủy đơn. Đơn vẫn "Chờ thanh toán" tới hết hạn (10 phút) để thử lại hoặc đổi phương thức. */
  function fail(reason) {
    abortBox.hidden = true;
    if (finished) return;
    var until = new Date(order.payment.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    var others = ((window.COSMO8_CAFE_DATA && window.COSMO8_CAFE_DATA.paymentMethods) || []).filter(function (m) { return m.online && m.id !== method.id; });
    panel.innerHTML = '<div class="pay-result"><div class="cafe-status-icon is-cancelled"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/><circle cx="12" cy="12" r="9"/></svg></div><h2>Chưa thanh toán được</h2><p>Lý do: <strong>' + esc(reason) + '</strong></p><p>Đơn #' + esc(order.id) + ' vẫn được giữ đến <strong>' + until + '</strong>. Bạn có thể thử lại hoặc đổi phương thức khác.</p></div>' +
      '<div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="button" id="payAgain">Thử lại</button>' +
      (others.length ? '<button class="btn btn-lg btn-secondary btn-block" type="button" id="payChange">Đổi phương thức</button><div id="payMethodList" hidden style="display:grid;gap:8px">' + others.map(function (m) { return '<button class="btn btn-md btn-secondary btn-block" type="button" data-method="' + esc(m.id) + '">' + esc(m.name) + '</button>'; }).join('') + '</div>' : '') +
      '<button class="btn btn-lg btn-danger-soft btn-block" type="button" id="payCancel">Hủy đơn</button></div>';
    document.getElementById('payAgain').addEventListener('click', function () { otpTries = 0; startRenderer(); });
    var ch = document.getElementById('payChange');
    if (ch) {
      var list = document.getElementById('payMethodList');
      ch.addEventListener('click', function () { list.hidden = !list.hidden; list.style.display = list.hidden ? 'none' : 'grid'; });
      list.addEventListener('click', function (e) {
        var b = e.target.closest('[data-method]'); if (!b) return;
        try { A.changeMethod(order.id, b.getAttribute('data-method')); window.location.reload(); } catch (error) { if (window.appToast) window.appToast.error(error.message); }
      });
    }
    document.getElementById('payCancel').addEventListener('click', function () {
      ui.confirm({ title: 'Hủy đơn này?', text: 'Đơn #' + order.id + ' sẽ bị hủy, voucher (nếu có) được trả lại.', confirmLabel: 'Hủy đơn', cancelLabel: 'Giữ đơn', danger: true }).then(function (yes) { if (yes) hardFail('Khách hủy đơn'); });
    });
  }

  /* ── VietQR ── */
  function qrSvg(seed) {
    var n = 25, cells = '', h = 0;
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }
    function finder(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#111"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#111"/>'; }
    for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) {
      var inFinder = (xx < 8 && yy < 8) || (xx > n - 9 && yy < 8) || (xx < 8 && yy > n - 9);
      if (!inFinder && rnd() > 0.52) cells += '<rect x="' + xx + '" y="' + yy + '" width="1" height="1"/>';
    }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Mã VietQR mẫu"><g fill="#111">' + cells + '</g>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  }
  /* v1.1.1 — tải mã QR về máy: vẽ QR + thông tin chuyển khoản lên canvas rồi lưu PNG. */
  var DL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 19h14"/></svg>';
  function qrDownloadBtn(id) { return '<button class="btn btn-md btn-secondary pay-qr-dl" type="button" id="' + id + '">' + DL_ICON + 'Tải mã QR</button>'; }
  function downloadQr(svgMarkup, title, lines, fileName) {
    var W = 720, H = 980, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2a1f24'; g.fillRect(0, 0, W, 110);
    g.fillStyle = '#ffffff'; g.font = 'bold 38px Georgia, serif'; g.textAlign = 'center'; g.fillText('COSMO8', W / 2, 70);
    g.fillStyle = '#2a1f24'; g.font = 'bold 30px Arial, sans-serif'; g.fillText(title, W / 2, 170);
    var svg = svgMarkup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="460" height="460" ');
    var img = new Image();
    img.onload = function () {
      g.fillStyle = '#ffffff'; g.fillRect(130, 200, 460, 460); g.drawImage(img, 130, 200, 460, 460);
      g.textAlign = 'left'; var y = 720;
      lines.forEach(function (l) { g.font = '22px Arial, sans-serif'; g.fillStyle = '#7a6a70'; g.fillText(l[0], 70, y); g.font = 'bold 24px Arial, sans-serif'; g.fillStyle = '#2a1f24'; g.textAlign = 'right'; g.fillText(l[1], W - 70, y); g.textAlign = 'left'; y += 46; });
      g.font = '18px Arial, sans-serif'; g.fillStyle = '#9a8a90'; g.textAlign = 'center'; g.fillText('Mã QR mẫu cho bản demo · quét bằng app ngân hàng / ví', W / 2, H - 30);
      cv.toBlob(function (blob) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        if (window.appToast) window.appToast.success('Đã tải mã QR về máy (' + fileName + ')');
      }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function renderVietQr() {
    /* v2.1.0 — Figma "Thanh toán VietQR — chờ thanh toán": thẻ QR (số tiền + TẢI MÃ QR), thẻ xám thông tin chuyển khoản; app tự xác nhận khi nhận được tiền. */
    panel.innerHTML = '<div class="c8-qr-card"><p>Quét bằng app ngân hàng bất kỳ</p><div class="pay-qr">' + qrSvg(order.id + order.total) + '</div><strong class="c8-qr-amount">' + fmt(order.total) + '</strong>' + qrDownloadBtn('qrDownload') + '</div>' +
      '<div class="pay-kv c8-kv"><div><span>Ngân hàng</span><strong>Vietcombank</strong></div><div><span>Số tài khoản</span><strong data-copy="0071000888888">0071 0008 8888</strong></div><div><span>Nội dung</span><strong data-copy="' + esc(order.id) + '">' + esc(order.id.replace(/-/g, '')) + '</strong></div></div>' +
      '<div class="pay-actions c8-demo-pay"><button class="btn btn-sm btn-ghost" type="button" id="qrPaid">Mô phỏng: ngân hàng báo đã nhận tiền</button><button class="btn btn-sm btn-ghost" type="button" id="qrFail">Mô phỏng: giao dịch bị từ chối</button></div>';
    var note = document.getElementById('payNote'); if (note) note.textContent = 'App tự xác nhận khi nhận được tiền. Quá 10 phút chưa thanh toán, đơn tự huỷ và trả lại voucher.';
    panel.addEventListener('click', function (e) {
      var c = e.target.closest('[data-copy]');
      if (c) { try { navigator.clipboard.writeText(c.getAttribute('data-copy')); } catch (err) {} if (window.appToast) window.appToast.info('Đã sao chép'); }
    });
    document.getElementById('qrDownload').addEventListener('click', function () {
      downloadQr(qrSvg(order.id + order.total), 'Chuyển khoản VietQR', [['Ngân hàng', 'Vietcombank'], ['Chủ tài khoản', 'CONG TY CP COSMO8'], ['Số tài khoản', '0071 0008 8888'], ['Số tiền', fmt(order.total)], ['Nội dung', order.id]], 'COSMO8-QR-' + order.id + '.png');
    });
    document.getElementById('qrPaid').addEventListener('click', function () {
      busy('Đang chờ ngân hàng xác nhận giao dịch…');
      window.setTimeout(function () { succeed({ bank: 'Vietcombank', ref: 'FT' + Date.now().toString().slice(-8) }); }, 1800);
    });
    document.getElementById('qrFail').addEventListener('click', function () { busy('Đang kiểm tra giao dịch…'); window.setTimeout(function () { fail('Thanh toán bị từ chối'); }, 1200); });
  }

  /* ── Ví điện tử (v1.2) ──
     Luồng thật: app đẩy sang ví đã chọn → khách thanh toán trong ví → ví gọi API báo kết quả (IPN)
     → COSMO8 nhận "thành công" mới chuyển sang xác nhận đơn. Trong lúc chờ: màn "Đang chờ xác nhận",
     kiểm tra trạng thái định kỳ. Khách muốn tự làm: mở mã QR của ví đó, tải về để thanh toán thủ công. */
  function renderWallet() {
    var short = { momo: 'MoMo', zalopay: 'Zalo', shopeepay: 'S' }[method.id] || '';
    var poll = null, polls = 0, qrOpen = false;
    function icon() { return '<span class="pm-icon pm-' + method.icon + '">' + short + '</span>'; }
    function stopPoll() { if (poll) { clearInterval(poll); poll = null; } }
    function waiting(note) {
      panel.innerHTML =
        '<div class="pay-waiting"><div class="pay-wait-ring">' + icon() + '</div>' +
        '<h2>Đang chờ ' + esc(method.name) + ' xác nhận</h2>' +
        '<p>Hoàn tất thanh toán <strong>' + fmt(order.total) + '</strong> trong ' + esc(method.name) + '.</p>' +
        '<div class="pay-poll"><span class="pay-spinner" aria-hidden="true"></span><span id="pollText">' + esc(note || 'Đang kiểm tra trạng thái giao dịch…') + '</span></div></div>' +
        '<div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="button" id="wReopen">Mở lại ' + esc(method.name) + '</button>' +
        '<button class="btn btn-md btn-secondary btn-block" type="button" id="wQrToggle">' + (qrOpen ? 'Ẩn mã QR' : 'Thanh toán bằng mã QR') + '</button></div>' +
        '<div id="wQrBox"' + (qrOpen ? '' : ' hidden') + '><div class="pay-or"><span>thanh toán thủ công</span></div><div class="pay-qr">' + qrSvg(method.id + order.id + order.total) +
          '' + qrDownloadBtn('wQrDownload') + '</div></div>' +
        '<details class="st-demo pay-demo"><summary>Mô phỏng phản hồi từ ví (demo)</summary><div class="pay-actions">' +
          '<button class="btn btn-md btn-primary btn-block" type="button" id="wApiOk">API ví: thanh toán thành công</button>' +
          '<button class="btn btn-md btn-neutral btn-block" type="button" id="wApiCancel">API ví: khách hủy giao dịch</button>' +
          '<button class="btn btn-md btn-neutral btn-block" type="button" id="wApiLow">API ví: số dư không đủ</button></div></details>';
      document.getElementById('wReopen').addEventListener('click', walletApp);
      document.getElementById('wQrToggle').addEventListener('click', function () { qrOpen = !qrOpen; document.getElementById('wQrBox').hidden = !qrOpen; this.textContent = qrOpen ? 'Ẩn mã QR' : 'Thanh toán bằng mã QR'; });
      document.getElementById('wQrDownload').addEventListener('click', function () {
        downloadQr(qrSvg(method.id + order.id + order.total), 'Thanh toán qua ' + method.name, [['Ví', method.name], ['Người nhận', A.merchant || 'COSMO8'], ['Số tiền', fmt(order.total)], ['Mã đơn', order.id]], 'COSMO8-' + method.id + '-' + order.id + '.png');
      });
      document.getElementById('wApiOk').addEventListener('click', function () { apiResult('ok'); });
      document.getElementById('wApiCancel').addEventListener('click', function () { apiResult('cancel'); });
      document.getElementById('wApiLow').addEventListener('click', function () { apiResult('low'); });
      stopPoll(); polls = 0;
      poll = setInterval(function () {
        polls += 1;
        var t = document.getElementById('pollText');
        if (t) t.textContent = 'Chưa nhận được kết quả từ ' + method.name + ' · kiểm tra lại lần ' + polls + '…';
      }, 3000);
    }
    function apiResult(kind) {
      stopPoll();
      if (kind === 'ok') { busy(method.name + ' đã xác nhận thanh toán thành công. Đang tạo xác nhận đơn…'); setTimeout(function () { succeed({ wallet: method.name, ref: method.id.toUpperCase() + Date.now().toString().slice(-8) }); }, 1000); return; }
      if (kind === 'cancel') { fail('Khách hủy thanh toán trên ' + method.name); return; }
      fail('Thanh toán bị từ chối — số dư ' + method.name + ' không đủ');
    }
    /* Màn mô phỏng app ví (như khi điện thoại mở MoMo/ZaloPay). Khách xác nhận trong ví → ví gửi kết quả về. */
    function walletApp() {
      stopPoll();
      panel.innerHTML = '<div class="pay-walletapp"><div class="pay-walletapp-bar">' + icon() + '<strong>' + esc(method.name) + '</strong><small>Ứng dụng ví (mô phỏng)</small></div>' +
        '<div class="pay-wallet"><p>Thanh toán cho <strong>' + esc(A.merchant) + '</strong><br>Số tiền: <strong>' + fmt(order.total) + '</strong><br>Mã đơn: ' + esc(order.id) + '</p></div>' +
        '<div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="button" id="wOk">Xác nhận thanh toán</button><button class="btn btn-md btn-neutral btn-block" type="button" id="wNo">Hủy giao dịch</button><button class="btn btn-md btn-neutral btn-block" type="button" id="wBack">Quay lại COSMO8 (chưa thanh toán)</button></div></div>';
      document.getElementById('wOk').addEventListener('click', function () {
        busy('Đã thanh toán trên ' + method.name + '. Đang quay lại COSMO8…');
        setTimeout(function () { waiting('Đã nhận yêu cầu, đang chờ ' + method.name + ' gửi kết quả…'); setTimeout(function () { apiResult('ok'); }, 2200); }, 1100);
      });
      document.getElementById('wNo').addEventListener('click', function () { busy('Đang quay lại COSMO8…'); setTimeout(function () { apiResult('cancel'); }, 900); });
      document.getElementById('wBack').addEventListener('click', function () { waiting(); });
    }
    busy('Đang chuyển sang ứng dụng ' + method.name + '…');
    setTimeout(walletApp, 1200);
  }

  /* ── Apple Pay ── */
  function renderApplePay() {
    panel.innerHTML = '<h2>Apple Pay</h2><div class="pay-wallet"><span class="pm-icon pm-applepay">Pay</span><p>Thanh toán nhanh bằng thẻ đã lưu trong Wallet trên iPhone.</p></div><div class="pay-actions"><button class="btn btn-lg btn-block" style="background:#111;color:#fff" type="button" id="apBtn">Thanh toán với Apple Pay</button></div>';
    document.getElementById('apBtn').addEventListener('click', function () {
      panel.innerHTML = '<div class="pay-applesheet"><strong>' + esc(A.merchant) + '</strong><div style="color:var(--muted);font-size:12px;margin-top:4px">Thẻ Visa •••• 4242</div><div class="pay-face"><svg viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1.5M15 9v1.5M12 9v4h-1M9.5 16a4 4 0 0 0 5 0"/></svg></div><div style="font-weight:700">Xác nhận bằng Face ID</div><div style="color:var(--muted);font-size:12px">' + fmt(order.total) + '</div></div>' +
        '<div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="button" id="apOk">Mô phỏng: Face ID thành công</button><button class="btn btn-md btn-neutral btn-block" type="button" id="apNo">Hủy</button></div>';
      document.getElementById('apOk').addEventListener('click', function () { busy('Đang xử lý…'); window.setTimeout(function () { succeed({ wallet: 'Apple Pay' }); }, 1100); });
      document.getElementById('apNo').addEventListener('click', function () { fail('Khách hủy thanh toán Apple Pay'); });
    });
  }

  /* ── Thẻ (quốc tế / ATM nội địa) ── */
  function luhn(num) {
    var sum = 0, alt = false;
    for (var i = num.length - 1; i >= 0; i--) { var d = +num[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } sum += d; alt = !alt; }
    return sum % 10 === 0;
  }
  function brandOf(num) {
    if (/^4/.test(num)) return 'VISA';
    if (/^(5[1-5]|2[2-7])/.test(num)) return 'MASTERCARD';
    if (/^35/.test(num)) return 'JCB';
    if (/^9704/.test(num)) return 'NAPAS';
    return '';
  }
  function renderCard() {
    var isAtm = method.id === 'atm';
    panel.innerHTML = '<h2>' + (isAtm ? 'Thông tin thẻ ATM nội địa' : 'Thông tin thẻ quốc tế') + '</h2><form class="pay-form" id="cardForm" novalidate>' +
      '<div class="field"><label class="field-label" for="cNum">Số thẻ <span class="pay-card-brand" id="cBrand"></span></label><input class="field-input" id="cNum" inputmode="numeric" autocomplete="cc-number" placeholder="' + (isAtm ? '9704 xxxx xxxx xxxx' : '4111 1111 1111 1111') + '" maxlength="23"><p class="pay-error" id="eNum" hidden></p></div>' +
      '<div class="field"><label class="field-label" for="cName">Tên in trên thẻ</label><input class="field-input" id="cName" autocomplete="cc-name" placeholder="NGUYEN VAN A" style="text-transform:uppercase"><p class="pay-error" id="eName" hidden></p></div>' +
      '<div class="pay-form-row"><div class="field"><label class="field-label" for="cExp">' + (isAtm ? 'Ngày phát hành' : 'Ngày hết hạn') + '</label><input class="field-input" id="cExp" inputmode="numeric" placeholder="MM/YY" maxlength="5"><p class="pay-error" id="eExp" hidden></p></div>' +
      (isAtm ? '<div></div>' : '<div class="field"><label class="field-label" for="cCvv">CVV/CVC</label><input class="field-input" id="cCvv" inputmode="numeric" type="password" placeholder="•••" maxlength="4"><p class="pay-error" id="eCvv" hidden></p></div>') + '</div>' +
      '<p class="pay-hint">' + (isAtm ? 'Thẻ demo: <strong>9704 0000 0000 0018</strong> · Ngày phát hành bất kỳ trong quá khứ.' : 'Thẻ demo thành công: <strong>4111 1111 1111 1111</strong><br>Thẻ demo bị từ chối: <strong>4000 0000 0000 0002</strong> · Hạn & CVV bất kỳ hợp lệ.') + '</p>' +
      '<div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="submit">Thanh toán ' + fmt(order.total) + '</button></div></form>';
    var num = document.getElementById('cNum'), exp = document.getElementById('cExp');
    num.addEventListener('input', function () {
      var d = num.value.replace(/\D/g, '').slice(0, 19);
      num.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
      document.getElementById('cBrand').textContent = brandOf(d);
    });
    exp.addEventListener('input', function () {
      var d = exp.value.replace(/\D/g, '').slice(0, 4);
      exp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
    });
    function setErr(id, msg) { var el = document.getElementById(id); if (!el) return; el.hidden = !msg; el.textContent = msg || ''; }
    document.getElementById('cardForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var d = num.value.replace(/\D/g, '');
      var ok = true;
      var brand = brandOf(d);
      if (d.length < 16 || !luhn(d)) { setErr('eNum', 'Số thẻ không hợp lệ.'); ok = false; }
      else if (isAtm && brand !== 'NAPAS') { setErr('eNum', 'Thẻ ATM nội địa có số bắt đầu bằng 9704.'); ok = false; }
      else if (!isAtm && ['VISA', 'MASTERCARD', 'JCB'].indexOf(brand) === -1) { setErr('eNum', 'Chỉ hỗ trợ thẻ Visa, Mastercard, JCB.'); ok = false; }
      else setErr('eNum', '');
      var name = document.getElementById('cName').value.trim();
      if (name.length < 3) { setErr('eName', 'Vui lòng nhập tên in trên thẻ.'); ok = false; } else setErr('eName', '');
      var m = /^(\d\d)\/(\d\d)$/.exec(exp.value);
      var now = new Date(), yy = now.getFullYear() % 100, mm = now.getMonth() + 1;
      if (!m || +m[1] < 1 || +m[1] > 12) { setErr('eExp', 'Định dạng MM/YY.'); ok = false; }
      else if (!isAtm && (+m[2] < yy || (+m[2] === yy && +m[1] < mm))) { setErr('eExp', 'Thẻ đã hết hạn.'); ok = false; }
      else if (isAtm && (+m[2] > yy || (+m[2] === yy && +m[1] > mm))) { setErr('eExp', 'Ngày phát hành không hợp lệ.'); ok = false; }
      else setErr('eExp', '');
      if (!isAtm) {
        var cvv = document.getElementById('cCvv').value;
        if (!/^\d{3,4}$/.test(cvv)) { setErr('eCvv', 'CVV gồm 3–4 số.'); ok = false; } else setErr('eCvv', '');
      }
      if (!ok) return;
      if (d === '4000000000000002') { busy('Đang kết nối ngân hàng…'); window.setTimeout(function () { fail('Thanh toán bị từ chối — ngân hàng phát hành không chấp nhận giao dịch'); }, 1300); return; }
      busy('Đang kết nối ngân hàng phát hành…');
      window.setTimeout(function () { renderOtp(brand, d.slice(-4)); }, 1100);
    });
  }
  function renderOtp(brand, last4) {
    panel.innerHTML = '<h2>Xác thực ' + (brand === 'NAPAS' ? 'OTP ngân hàng' : '3-D Secure') + '</h2><p style="margin:0 0 12px;color:var(--muted);font-size:12px;line-height:18px">Ngân hàng đã gửi mã OTP tới số điện thoại 0912 *** 678 để xác nhận thanh toán ' + fmt(order.total) + ' bằng thẻ ' + esc(brand) + ' •••• ' + esc(last4) + '.</p>' +
      '<form class="pay-form" id="otpForm" novalidate><input class="field-input pay-otp" id="otp" inputmode="numeric" maxlength="6" placeholder="––––––" autocomplete="one-time-code"><p class="pay-error" id="eOtp" hidden></p><p class="pay-hint">Mã OTP demo: <strong>123456</strong> · nhập sai 3 lần giao dịch sẽ bị hủy.</p><div class="pay-actions"><button class="btn btn-lg btn-primary btn-block" type="submit">Xác nhận</button><button class="btn btn-md btn-neutral btn-block" type="button" id="otpCancel">Hủy giao dịch</button></div></form>';
    var input = document.getElementById('otp');
    input.focus();
    document.getElementById('otpForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (input.value === '123456') { busy('Đang xác nhận với ngân hàng…'); window.setTimeout(function () { succeed({ card: brand + ' •••• ' + last4 }); }, 1200); return; }
      otpTries += 1;
      if (otpTries >= 3) { fail('Xác thực OTP thất bại'); return; }
      var err = document.getElementById('eOtp'); err.hidden = false; err.textContent = 'Mã OTP không đúng. Còn ' + (3 - otpTries) + ' lần thử.';
      input.value = '';
    });
    document.getElementById('otpCancel').addEventListener('click', function () { fail('Khách hủy giao dịch'); });
  }

  /* Bấm quay lại khi chưa thanh toán → hỏi "Đổi phương thức thanh toán?"; chọn phương thức khác (cùng đơn, cùng hạn) hoặc tiếp tục. Đơn vẫn "Chờ thanh toán", quá hạn tự hủy. */
  document.getElementById('payBack').addEventListener('click', function (e) {
    if (finished) return;
    e.preventDefault();
    var until = new Date(order.payment.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    ui.confirm({ title: 'Đổi phương thức thanh toán?', text: 'Đơn #' + order.id + ' vẫn được giữ đến ' + until + '. Bạn có thể chọn phương thức thanh toán khác cho đơn này.', confirmLabel: 'Đổi phương thức', cancelLabel: 'Tiếp tục thanh toán', danger: false }).then(function (yes) {
      if (!yes) return;
      showChange();
    });
  });

  /* Màn chọn phương thức khác (từ nút quay lại): đổi cùng đơn, cùng hạn thanh toán. */
  function showChange() {
    abortBox.hidden = true;
    if (finished) return;
    var until = new Date(order.payment.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    var others = ((window.COSMO8_CAFE_DATA && window.COSMO8_CAFE_DATA.paymentMethods) || []).filter(function (m) { return m.online && m.id !== method.id; });
    panel.innerHTML = '<div class="pay-result"><h2>Chọn phương thức khác</h2><p>Đơn #' + esc(order.id) + ' vẫn được giữ đến <strong>' + until + '</strong>. Hiện đang chọn: <strong>' + esc(method.name) + '</strong>.</p></div>' +
      '<div class="pay-actions"><div id="payMethodList" style="display:grid;gap:8px">' + others.map(function (m) { return '<button class="btn btn-lg btn-secondary btn-block" type="button" data-method="' + esc(m.id) + '">' + esc(m.name) + '</button>'; }).join('') + '</div>' +
      '<button class="btn btn-lg btn-primary btn-block" type="button" id="payKeep">Tiếp tục với ' + esc(method.name) + '</button></div>';
    document.getElementById('payMethodList').addEventListener('click', function (e) {
      var bt = e.target.closest('[data-method]'); if (!bt) return;
      try { A.changeMethod(order.id, bt.getAttribute('data-method')); window.location.reload(); } catch (error) { if (window.appToast) window.appToast.error(error.message); }
    });
    document.getElementById('payKeep').addEventListener('click', function () { otpTries = 0; startRenderer(); });
  }

  function startRenderer() { abortBox.hidden = false; ({ vietqr: renderVietQr, momo: renderWallet, zalopay: renderWallet, shopeepay: renderWallet, applepay: renderApplePay, card: renderCard, atm: renderCard })[method.id](); }
  startTimer();
  startRenderer();
})();
