# COSMO8 User App — Changelog
## Vercel connect
## 2.5.1 (16/12/2026)
**Sửa lỗi giao diện khi đổi màu chủ đạo + nút Đọc tất cả**
- Cài đặt · Màu chủ đạo: ô màu bị bóp 8 ô/hàng, tên màu đè lên dòng gợi ý (do kiểu ô màu sắc của trang sản phẩm 2.4.0 ghi đè). Trả về đúng Figma 53:32693: 4 ô/hàng, mỗi ô 80px, chữ gợi ý nằm dưới.
- Trang Tôi: vùng thanh trạng thái bị trắng khi đổi màu chủ đạo — nay cùng dải màu đầu trang.
- Thực đơn đặt nước / tại quán: tab đang chọn bị tô khối màu khi đổi màu chủ đạo — nay là gạch chân như Figma.
- Thông báo: bấm "Đọc tất cả" bị thoát về Trang chủ (vùng chạm nút quay lại phủ cả thanh đầu trang). Sửa cho mọi trang có nút ở góc phải đầu trang.
- Hồi quy: thêm 5 kiểm tra cố định (R13–R16), tổng 33.
## 2.5.0 (16/12/2026)
**Rà soát Figma – App – SRS: đợt 1 (Đặt món tại quán + thanh toán) và đợt 2 (Đặt nước)**
- Quy trình mới: bảng đối chiếu `docs/doi-chieu.md` (125 màn Figma, 7 đợt, trạng thái từng màn, mục Cần chốt) và bộ hồi quy cố định `test/regressions.py` (28 kiểm tra).
- Đặt món tại quán: bỏ tiền mặt (SRS BR-SIL-12, BR-PAY-02); phiên 15 phút không thao tác / tối đa 1 giờ 30 (BR-SIL-08); Xác nhận đơn theo Figma (khối Ưu đãi, 1 dòng thanh toán mở sheet, ô ghi chú 0/100); thực đơn: tab, thanh giỏ, nút GỌI NV; quầy tầng 1 ghi "Quầy T1"; trạng thái đơn bước "Đã đặt", "(VietQR)".
- Thanh toán dùng chung: VietQR tại quán, chờ MoMo xác nhận, thanh toán chưa thành công (giữ đơn), nhập thẻ, OTP 6 ô — theo Figma; sheet phương thức cao theo nội dung.
- Đặt nước: chọn cửa hàng, xin quyền vị trí, thực đơn (tab Bán chạy), sheet tuỳ chọn món dạng danh sách chọn, hẹn giờ lấy, xác nhận đổi điểm, hoá đơn VAT chuyển thành sheet, theo dõi đơn (nhãn, dòng phụ, CHỈ ĐƯỜNG / GỌI CỬA HÀNG, ghi chú quyền huỷ).
- Sửa lỗi: dòng "Voucher / Voucher đổi điểm" trống hiện ở Xác nhận đơn; vòng focus đen quanh nút đóng sheet.
- Chính tả theo Figma: huỷ, hoá, xoá, tuỳ, khoẻ.

## 2.4.4 (16/12/2026)
**Đổi/trả theo Figma + quét mã mô phỏng Đặt món tại quán**
- Lịch sử đơn hàng: 3 tab đều nhau Đang xử lý (n) · Hoàn tất · Đổi/trả theo Figma. Tab Đổi/trả liệt kê mọi hồ sơ đổi/trả (mã RT, loại, trạng thái, sản phẩm, đơn gốc, lý do) + nút CHI TIẾT mở hồ sơ. Đơn đã hủy chuyển vào tab Hoàn tất (nhãn Đã hủy). Bỏ hàng chip Cafe/Mỹ phẩm (Figma không có). Tên sản phẩm dài không tràn khỏi thẻ.
- Lý do đổi/trả đúng 9 lý do theo Figma, không còn "Lý do khác": Thiếu hàng · Người bán gửi sai hàng · Hàng bể vỡ · Hết hạn sử dụng / Hạn sử dụng gần · Khác với mô tả · Hàng đã qua sử dụng · Sản phẩm gây kích ứng · Lỗi nhà sản xuất · Đổi ý (sản phẩm còn nguyên tem, nhãn mác, bao bì). Hiển thị dạng danh sách radio.
- Hạn đổi/trả: hết 23:59 ngày thứ 15 kể từ ngày nhận hàng (giờ Việt Nam), ngày nhận hàng là ngày thứ 1. Trước đây tính tròn 15 × 24 giờ từ giờ nhận.
- Quét mã: camera mô phỏng tự "nhận ra mã" sau 1,5 giây và mở sheet Mô phỏng camera (QR sản phẩm, QR bàn → Đặt món tại quán, QR quầy…); chạm vào khung vẫn mở ngay.
- Đặt món tại quán: danh mục dạng tab gạch chân cách đều như Thực đơn.

## 2.4.3 (16/12/2026)
**Lịch sử điểm theo Figma + sửa lỗi giỏ hàng, danh mục, sheet Thêm nhanh**
- Lịch sử điểm làm lại theo Figma: số điểm khả dụng ngay dưới tiêu đề, khối Đã tích · Đã đổi · Giao dịch, chip lọc Tất cả / Tích điểm / Đổi điểm, nhóm theo tháng, mỗi dòng có icon tròn (túi mua sắm, ly café, vé voucher, huy chương lên hạng), "ngày · giờ · Tầng 1 Beauty / Tầng 2 Café / Ví ưu đãi", điểm + số tiền bên phải. Tự thêm dòng "Lên hạng …" khi điểm tích luỹ vượt mốc hạng.
- Sheet Thêm nhanh: hết khoảng trắng thừa dưới nút THÊM VÀO GIỎ (sheet cao theo nội dung); sản phẩm có màu (3CE) chọn được MÀU SẮC ngay trong sheet.
- Sản phẩm nhiều phân loại/màu: bấm + trên thẻ lúc đã có trong giỏ giờ mở lại sheet để chọn phân loại khác (trước chỉ lần thêm đầu được chọn, các lần sau cộng dồn vào phân loại cũ); bấm − bớt ở phân loại thêm gần nhất.
- Giỏ hàng: thêm sản phẩm từ "Gợi ý cho bạn" giờ hiện ngay trong danh sách giỏ.
- Trang Sản phẩm: danh mục bên trái lọc đúng (trước thẻ bị ẩn vẫn hiện do CSS).
- Icon "Đơn hàng" (lối tắt Trang chủ) và "Lịch sử đơn hàng" (trang Tôi) đổi sang icon hoá đơn mới theo Figma.
- Đặt nước · Thực đơn: món đã có trong giỏ hiện lại bộ đếm "− n +" theo Figma (bản trước chỉ có nhãn "x1" + nút +, không bớt được); danh mục dạng tab gạch chân; giá và nút +/bộ đếm cùng một hàng; mô tả món trải hết chiều ngang; icon Đơn của tôi trên header đổi sang icon hoá đơn mới.
- Màn QR: bấm Quét mã, sheet "Mô phỏng camera" và sheet xin quyền camera bị bung ra ngoài khung điện thoại (thừa 1 thẻ đóng trong HTML từ 2.4.1) — đã sửa, sheet nằm gọn trong khung.

## 2.4.2 (16/12/2026)
**Sửa lỗi giao diện vỡ sau khi cập nhật (trình duyệt dùng lại file CSS cũ)**
- Nguyên nhân: trang HTML đã là bản mới nhưng trình duyệt còn giữ premium.css của bản trước, nên các khối mới (Hạng thành viên, Các hạng thành viên…) hiện icon đen khổng lồ, mất bố cục.
- Cách sửa: mọi link CSS/JS trong 49 trang và các @import trong user-app.css gắn mã phiên bản (?v=2.4.2), nên mỗi lần lên bản trình duyệt bắt buộc tải file mới. Từ nay mỗi lần tăng phiên bản sẽ đổi mã này theo.

## 2.4.1 (15/12/2026)
**Thẻ thành viên 5 hạng theo Figma + các màn Thành viên**
- Thẻ thành viên (trang Tôi, Hạng thành viên) dùng đúng ảnh nền Figma cho từng hạng: STAR (ánh sao), MOON (trăng), VENUS (sao Kim), SUN (mặt trời), GALAXY (thiên hà); chữ, nhãn hạng, cỡ chữ và lề theo Figma. Ảnh lưu ở assets/img/tiers.
- Màn Hạng thành viên làm lại theo Figma: điểm xét hạng 12 tháng + thanh tiến độ tới hạng kế, Tích điểm · Quy đổi · Hạn điểm, quyền lợi hạng hiện tại, cách xét hạng, 3 liên kết. Khối "Xem thử hạng (demo)" chuyển xuống cuối, 6 nút chia lưới 3 cột đều.
- Màn Các hạng thành viên (thay 3 tab Bạc/Vàng/Kim cương): 5 thẻ Star → Galaxy với mốc điểm và quyền lợi theo SRS BR-LOY-13, thẻ hạng hiện tại có viền đen + nhãn HẠNG HIỆN TẠI.
- Chính sách thành viên và sheet Chính sách điểm ở màn QR viết lại theo Figma/SRS (5 hạng, xét 12 tháng, đổi điểm không tụt hạng), sheet có nút XEM CHÍNH SÁCH THÀNH VIÊN.
- Thông báo lên hạng nêu quyền lợi của hạng mới (bỏ câu thưởng thêm % điểm); số điểm ở trang Tôi có dấu chấm nghìn (1.000).

## 2.4.0 (15/12/2026)
**Làm lại giao diện theo Figma (đợt 1) + đối chiếu SRS v0.6**
- Lề trang thống nhất 16px trên mọi màn (biến --page-px), sheet dưới cũng theo lề 16. Các tab/segment chọn được căn đều 2 bên, không lệch như bản Figma.
- Trang chủ: lối tắt chuyển xuống dưới header (ô 64px), thẻ hạng 5 bậc STAR · MOON · VENUS · SUN · GALAXY, banner 358×200, thanh điều hướng trắng có bong bóng QR nổi; 7 màu chủ đạo lấy đúng mã màu Figma.
- Thành viên: 5 hạng theo SRS BR-LOY-01 (0 · 100 · 300 · 1.000 · 2.000 điểm), tích 10.000đ = 1 điểm cho mọi hạng. Bỏ voucher giảm % theo hạng Vàng/Kim cương; thay bằng Voucher sinh nhật 50K và Quà lên hạng VENUS (BR-LOY-13).
- Đăng nhập/đăng ký: nút tiếp tục chỉ bật khi nhập hợp lệ, chữ "Nhập lại mật khẩu", "Gửi lại mã sau", căn chỉnh theo Figma.
- Sản phẩm: bộ lọc dạng accordion (Sắp xếp, Loại da, Vấn đề da, Thương hiệu, Giá, Tồn kho, Thành phần), nút + tròn đen mở sheet "Thêm nhanh" chọn phân loại/màu + số lượng; bộ đếm dạng viên thuốc.
- Chi tiết sản phẩm: chọn phân loại và màu ngay trên trang, mô tả thu gọn "Xem thêm", thành phần chính + bảng thành phần đầy đủ, sản phẩm liên quan, thanh mua 2 nút.
- Giỏ hàng: tiêu đề "Sản phẩm (n)" + SỬA, khối "Gợi ý cho bạn".
- Thanh toán mỹ phẩm: địa chỉ, đơn vị vận chuyển, phương thức thanh toán dạng 1 dòng mở sheet; khối Ưu đãi gom khuyến mãi tự động, voucher, điểm; nút ĐẶT HÀNG toàn chiều ngang; thêm "Bạn tiết kiệm".
- Sheet Ưu đãi mới (dùng chung Café + Mỹ phẩm): nhập mã, Tự động áp dụng, "Voucher của bạn · chọn 1" dạng thẻ vé, Voucher vận chuyển · chọn 1, Đổi điểm lấy voucher (thẻ 10K/20K/30K + nút ĐỔI), đáy Tổng tiết kiệm + ÁP DỤNG.
- SRS BR-VOU-01: mỗi đơn chỉ 1 voucher giảm giá (voucher riêng/mã HOẶC voucher đổi điểm) + 1 voucher vận chuyển cho mỹ phẩm; chọn cái này tự bỏ cái kia.
- SRS BR-VOU-07: voucher trả lại giữ hạn cũ; chỉ khi cửa hàng hủy và voucher còn dưới 7 ngày thì gia hạn 7 ngày, 1 lần.
- SRS BR-PAY-01: chỉ VietQR, MoMo, thẻ (Visa/Mastercard/JCB, ATM NAPAS); bỏ ZaloPay, ShopeePay, Apple Pay; tiền mặt chỉ còn ở đơn mỹ phẩm (COD), đơn Café không còn tiền mặt.
- Đặt nước · Xác nhận đơn: tên gọi khi nhận món nằm trong mục Nhận tại quầy (điền sẵn tên tài khoản, tối đa 30 ký tự), "Món đã chọn (n)", bộ đếm −/+, khối Ưu đãi giống thanh toán mỹ phẩm, phương thức thanh toán 1 dòng mở sheet 3 lựa chọn, nút ĐẶT MÓN toàn chiều ngang.
- SRS BR-ORD-03: mã đơn mới dạng C8C-YYMMDD-NNNN (đặt nước), C8S-… (Silence Order), C8M-… (mỹ phẩm), số thứ tự đánh lại mỗi ngày; mã hồ sơ đổi/trả theo dạng RT-C8M-0001.
- Giờ trên thanh trạng thái thống nhất 9:41; sửa ảnh bài viết Khám phá không hiện.

## 2.3.0 (11/12/2026)
**Đổi/trả theo Chính sách đổi, trả và hoàn tiền: 15 ngày · khiếu nại chất lượng không giới hạn hạn · thêm lý do kích ứng**
- Thời hạn đổi/trả do đổi ý: 15 ngày kể từ ngày nhận hàng (trước: 72 giờ). Mốc tự xác nhận nhận hàng 72 giờ sau khi giao giữ nguyên.
- Quá 15 ngày: đơn vẫn có nút "Khiếu nại chất lượng" ở chi tiết đơn; form chỉ cho chọn lý do lỗi/chất lượng/an toàn, chặn "Đổi ý / đặt nhầm" và "Lý do khác" (kiểm tra cả ở phía xử lý). Hồ sơ ghi "Loại hồ sơ: Khiếu nại chất lượng/an toàn". Lối tắt Đổi/trả ở danh sách đơn chỉ hiện trong 15 ngày.
- Lý do: thêm "Kích ứng / phản ứng không mong muốn khi dùng"; đổi tên "Sản phẩm lỗi / hỏng, móp khi nhận", "Không đúng thông tin đã công bố", "Hết hạn tại thời điểm bán".
- Thời gian: COSMO8 xác nhận tiếp nhận trong tối đa 3 ngày làm việc; lệnh hoàn tiền gửi trong 3 ngày làm việc sau khi kiểm tra và chấp thuận, tiền về tùy đơn vị thanh toán (thay mốc 24 giờ / 1–7 ngày cũ). Khiếu nại CSKH sau khi bị từ chối: phản hồi tối đa 3 ngày làm việc.
- Điều khoản mục 3A viết lại theo chính sách: điều kiện đổi ý (nguyên tem, nhãn, niêm phong; đủ bộ và quà tặng), trường hợp không áp dụng (đã mở/thử/dùng, tester, mẫu thử, quà tặng), hàng khuyến mãi vẫn áp dụng, sản phẩm lỗi/kích ứng, hoàn theo số tiền thực trả, điều chỉnh điểm/voucher/quà.
- Demo: nút "Tua nhanh 15 ngày (hết hạn)".
## 2.2.1 (09/12/2026)
**Voucher & đổi điểm gom 1 nhóm · Đổi điểm tuần tự · Bánh xe hẹn giờ không cuộn vòng**
- Thanh toán mỹ phẩm: gộp 3 dòng Voucher COSMO8, Voucher ship, Đổi điểm thành 1 dòng "Voucher & đổi điểm", mở 1 bảng chung gồm: nhập mã · Voucher COSMO8 (chọn 1) · Voucher vận chuyển (chọn 1) · Voucher đổi điểm trong ví (dùng kèm) · Đổi điểm lấy voucher. Nhập mã nhận cả mã vận chuyển.
- Thanh toán đặt nước: gộp dòng Voucher và Đổi điểm thành 1 dòng "Voucher & đổi điểm", bảng có mục "Voucher đổi điểm trong ví" luôn hiển thị.
- Đổi điểm trong bảng voucher chạy tuần tự: chọn mức điểm → xác nhận → voucher vào ví (hiện trong mục Voucher đổi điểm, nhãn "Mới · vừa đổi điểm", không tự chọn) → khách chọn voucher → bấm Áp dụng. Trước đây đổi xong voucher tự áp vào đơn.
- Hẹn giờ lấy: bánh xe Giờ/Phút không còn cuộn vòng vô hạn, mỗi cột chỉ có đúng các mốc (phút 00 · 15 · 30 · 45; giờ = các giờ còn khung trống hôm nay), kéo tới đầu/cuối là dừng.
## 2.2.0 (09/12/2026)
**Đánh giá đơn trong 72 giờ · Ưu đãi ở chi tiết sản phẩm chỉ hiển thị · Đặt nước trong giờ mở cửa hôm nay**
- Đánh giá đơn: khách chỉ đánh giá được trong 72 giờ kể từ khi nhận đơn (đơn cafe Hoàn thành, đơn mỹ phẩm Đã nhận hàng / nhận tại cửa hàng, đơn mua tại chỗ). Quá hạn: Lịch sử đơn hàng hiện nhãn "Hết hạn đánh giá" thay cho nút Đánh giá; màn Đánh giá khóa sao, nhãn và ô nhận xét, nút đổi thành "Hết hạn đánh giá"; mục "Cần đánh giá" chỉ còn đơn trong hạn, kèm dòng "Còn N giờ để đánh giá". Màn theo dõi đơn cafe cũng ẩn nút "Đánh giá đơn" khi quá hạn.
- Ngay khi nhận đơn: hiện biểu ngữ "Đánh giá đơn #…" ở đầu màn hình trong 5 giây, chạm vào để mở màn đánh giá (thông báo cũng lưu trong mục Thông báo). Thông báo "Đơn đã hoàn thành / Đã nhận hàng" vẫn lưu trong mục Thông báo nhưng không nổi biểu ngữ để không chồng lên lời mời đánh giá.
- Chi tiết sản phẩm: thẻ ưu đãi / voucher chỉ hiển thị thông tin cơ bản (tên + mô tả ngắn). Bỏ nút "XEM" và nút (i), khách không mở xem chi tiết voucher từ đây nữa.
- Đặt nước: chỉ đặt trong ngày và trong giờ mở cửa của chi nhánh. Thời điểm đặt và giờ lấy nước (cả Lấy ngay và Hẹn giờ lấy) đều phải nằm trong giờ mở–đóng cửa hôm nay. Trước giờ mở / sau giờ đóng / không kịp pha trước giờ đóng: nút đổi thành "Ngoài giờ mở cửa" và báo lý do. Bỏ đặt trước cho ngày khác (ẩn hàng chọn ngày, bảng giờ chỉ còn khung giờ hôm nay). Thực đơn hiện cảnh báo khi đang ngoài giờ mở cửa.
## 2.1.4 (08/12/2026)
**Đăng nhập — hiện lại nút tài khoản demo**
- Hiện lại 3 nút điền nhanh dữ liệu demo (bản 2.1.0 đã ẩn khi áp Figma): "Dùng tài khoản demo" (SĐT 0912 000 133 / mật khẩu cosmo1234), "Dùng số thành viên demo" và "Dùng mã demo (123456)" ở bước OTP. Nút dạng viền nét đứt nhỏ, nằm giữa phía trên nút Đăng nhập để không lẫn với nút chính.
## 2.1.3 (08/12/2026)
**Bộ đếm số lượng trên thẻ sản phẩm theo Figma + nút + ở Trang chủ**
- Bộ đếm trên thẻ sản phẩm làm lại đúng component Stepper của Figma: 2 nút tròn 32 nền trắng viền xám, icon − / + nét mảnh, số đậm ở giữa (bỏ kiểu viên thuốc trắng có bóng).
- Trang chủ (mục sản phẩm): bấm + giờ thêm thẳng vào giỏ, không còn mở trang chi tiết; thẻ đổi sang bộ đếm − số lượng +, bớt về 0 thì bỏ khỏi giỏ. Trang chủ và trang Sản phẩm dùng chung một bộ đếm (file mới card-qty.js).
- Trang Tôi: dòng "Tôi / Xin chào, …" căn lề 20 thẳng với thẻ thành viên và các mục bên dưới.
## 2.1.2 (08/12/2026)
**Tình trạng tại cửa hàng — bỏ số lượng tồn giả lập**
- Bỏ phần số lượng tồn kho demo đã thêm ở 2.1.1. App khách chỉ hiện 3 trạng thái Có hàng / Sắp hết / Hết hàng, lấy theo mức tồn sẵn có của dữ liệu (không có số lượng).
## 2.1.1 (08/12/2026)
**Sửa lỗi sau khi áp Figma + Tồn kho "Sắp hết", Thành phần, Thường mua cùng**
- Theo dõi đơn nước: hết lỗi mỗi lần trạng thái đổi lại sinh thêm 1 ô trống; món, giảm giá và tổng tiền gộp vào thẻ thông tin đơn như Figma. Nút "Chỉ đường tới quầy" chỉ mở bản đồ, không đổi trạng thái đơn (đơn demo tự chạy 5 giây/bước).
- Sản phẩm: sau khi thêm vào giỏ, ô sản phẩm hiện bộ đếm − số lượng + (bớt về 0 thì bỏ khỏi giỏ). Với màu chủ đạo sáng, nút LỌC viền đen nền trong (hết bị bôi đen), ô tìm kiếm thẳng hàng; icon giỏ/hộp màu đen.
- Đặt món tại quán: nút gọi nhân viên không còn hiện đếm ngược thời gian.
- Thành phần: thẻ sản phẩm có ảnh, nhãn "Nổi bật" cho thành phần chính, chỉ hiện % ở thành phần có tỉ lệ cao nhất, mô tả tiếng Việt.
- Tình trạng tại cửa hàng: 3 nhãn Có hàng / Sắp hết / Hết hàng theo từng chi nhánh và phân loại; giả định tồn tại chi nhánh dưới 3 là Sắp hết (không hiện số lượng). Giao diện theo Figma.
- Thường mua cùng: xếp theo điểm liên quan — mua cùng thật trong đơn (40), bổ trợ bước routine (25, loại sản phẩm cùng bước), cùng công dụng/hoạt chất (20), cùng thương hiệu (10), cùng tầm giá ±50% (5); chỉ lấy hàng còn bán, mỗi danh mục 1 sản phẩm; son/trang điểm chỉ gợi ý trang điểm hoặc tẩy trang.
## 2.1.0 (08/12/2026)
**Áp dụng giao diện Figma mới toàn app (kể cả đổi màu chủ đạo)**
- Hệ thống thiết kế theo Figma: nút pill L/M/S, chip, công tắc, ô nhập, hàng danh sách, header tối chuyển màu, thanh điều hướng khuyết 38 + bong bóng QR; 8 màu chủ đạo (Đen, Bình minh, Cực quang, Hoàng hôn, Biển nhiệt đới, Oải hương, Đêm cực quang, Hồng) đổi cả header, thanh điều hướng, nút và thanh tiến trình. Tiền tệ hiển thị dạng "đ".
- Đã làm lại theo Figma: Trang chủ, Cài đặt, Đăng nhập/OTP/Face ID, Thông báo, Sản phẩm, Chi tiết sản phẩm, Giỏ hàng (kể cả giỏ trống + "Có thể bạn thích"), Thanh toán, VietQR, Đặt nước (cửa hàng, thực đơn, tuỳ chọn món, xác nhận, theo dõi đơn), Đặt món tại quán (thực đơn, xác nhận, trạng thái), Chi tiết đơn mỹ phẩm, Tôi, Thông tin tài khoản, Lịch sử đơn hàng, tab Ưu đãi/Ví, sheet xác nhận dùng chung.
- Mới — Quét mã bằng camera: khung quét tự nhận mã (không cần bấm chụp), đèn flash, sheet xin quyền camera lần đầu, màn "Chưa có quyền dùng camera" (Mở cài đặt), sheet "QR đã hết hạn" và "Không nhận ra mã này". Bảng mô phỏng camera giữ lại cho demo.
- Mới — Luồng đổi/trả theo Figma: form yêu cầu (sản phẩm, loại yêu cầu, lý do, mô tả, ảnh/video, cách gửi, nhận tiền hoàn, xác nhận), sheet "Thêm ảnh / video" (chụp ảnh · quay video lúc mở hộp · thư viện), sheet xác nhận gửi, trang hồ sơ có tiến trình dự kiến từng bước, kết quả kiểm tra, quyết toán, sheet huỷ yêu cầu.
- Giữ nội dung đã chốt trước đó: thứ tự nhóm menu Smoothie → Inner Beauty → Wellness Tea và mục "Dành cho bạn".
- Ghi chú: ảnh trong Figma không tải được qua hệ thống nên dùng ảnh sản phẩm thật của COSMO8; các nút điền dữ liệu demo ở màn đăng nhập được ẩn; thanh toán VietQR demo dùng nút nhỏ "Đã thanh toán / Lỗi".
## 2.0.5 (08/12/2026)
**Menu nước & Sản phẩm — "Dành cho bạn"**
- Menu nước (đặt trước và đặt món tại quán) chia 3 nhóm theo thứ tự: SMOOTHIE (Pink Crush, Green Muse, Rainbow Glow, Golden Hour) → INNER BEAUTY (Spirulina, Collagen, Hyaluronic Acid, Vitamin Inner-B) → WELLNESS TEA (các món còn lại). Thanh chọn nhóm đổi theo cùng thứ tự.
- Đầu menu có nhóm "Dành cho bạn": top 3 món khách đặt nhiều nhất (12 tháng gần nhất, không tính đơn đã hủy / chưa thanh toán; bằng số ly thì món đặt gần đây hơn lên trước). Chưa có lịch sử thì ẩn nhóm.
- Trang Sản phẩm có nhóm "Dành cho bạn" ở đầu: top 4 sản phẩm khách mua gần đây và nhiều nhất (điểm = số lượng × hệ số độ mới: trong 30 ngày ×3, 90 ngày ×2, 12 tháng ×1), ghi "Đã mua x · ngày mua gần nhất". Nhóm ẩn khi đang lọc, tìm kiếm hoặc chọn danh mục khác.

## 2.0.4 (08/12/2026)
**Đổi/trả — hủy yêu cầu**
- Khách hủy được yêu cầu khi hàng chưa vào quy trình tiếp nhận về cửa hàng: chưa giao cho shipper (gửi qua shipper), chưa mang tới / cửa hàng chưa nhận (gửi tại cửa hàng), cửa hàng chưa bắt đầu đổi (đổi hàng).
- Màn hồ sơ ghi rõ "Bạn có thể hủy yêu cầu trước khi …"; khi đã không hủy được thì nêu lý do (vd. "Hàng đã giao cho bên vận chuyển…") và hướng dẫn liên hệ CSKH. Phía xử lý cũng chặn hủy sai bước.
- Khi hủy: trả lại sản phẩm cửa hàng đang giữ để đổi, hủy lịch shipper lấy hàng, ghi thời điểm và người hủy.

## 2.0.3 (08/12/2026)
**Đổi/trả — giới hạn ảnh/video bằng chứng**
- Ảnh: bắt buộc ít nhất 1, tối đa 6, mỗi ảnh tối đa 10 MB (JPG, PNG, HEIC); ảnh JPG/PNG được nén tự động về cạnh dài 1920px trước khi gửi.
- Video: tối đa 1, tối đa 60 giây và 50 MB (MP4, MOV). Tổng mỗi yêu cầu tối đa 100 MB.
- Lý do "Thiếu hàng" và "Giao sai sản phẩm" bắt buộc có 1 video quay lúc mở hộp.
- Mỗi tệp hiện dung lượng (và thời lượng với video); bộ đếm "Ảnh x/6 · Video x/1 · dung lượng / 100 MB"; tệp không hợp lệ bị loại kèm thông báo cụ thể. Phía xử lý kiểm tra lại các giới hạn khi tạo hồ sơ.

## 2.0.2 (08/12/2026)
**Sửa lỗi**
- Cài đặt: nút quay lại về đúng trang trước — mở từ lối tắt Trang chủ thì về Trang chủ, mở từ trang Tôi thì về Tôi (trước đây luôn về Tôi).
- Ưu đãi: thêm nút quay lại (trang này giờ mở từ lối tắt Trang chủ, không còn là tab).

## 2.0.1 (08/12/2026)
- Trang chủ: chạm vào lời chào "Chào … · Hành trình rạng rỡ của bạn bắt đầu từ đây" mở trang Tôi (giao diện giữ nguyên).

## 2.0.0 (07/12/2026)
**Điều hướng**
- Thanh điều hướng: Trang chủ · Sản phẩm · QR (giữa) · Đặt nước · Tôi — "Tôi" thế chỗ "Ưu đãi".
- Lối tắt Trang chủ: Ưu đãi · Yêu thích · Đơn hàng · Cài đặt.
**Đơn nước tự chạy trạng thái (bản demo)**
- Bỏ bảng mô phỏng phía cửa hàng ở màn theo dõi đơn và lối vào "Demo nhân viên". Đơn tự chuyển trạng thái, mỗi bước cách 5 giây: Đã đặt → Thực hiện món → Sẵn sàng → Hoàn thành (đơn online bắt đầu đếm sau khi thanh toán thành công; đơn tiền mặt tại quán tự ghi nhận "Đã thu tiền mặt" sau 5 giây rồi mới chạy tiếp). Mỗi bước có thông báo; hoàn thành thì tự tích điểm.
**Dọn dữ liệu cũ**
- Xóa đơn cafe mẫu của thực đơn cũ (Oat Latte, Matcha Latte, Americano…), đơn đặt trên máy chứa món của thực đơn cũ, khách/đơn/yêu cầu gọi nhân viên mẫu tại quán, và thông báo trỏ tới các đơn đó (chạy 1 lần khi mở app).

## 1.9.9 (07/12/2026)
**Sửa giao diện — Demo nhân viên**
- Khoảng cách thống nhất: header → tab 16px, tab → hàng lọc trạng thái 12px, hàng lọc → đường kẻ 12px, đường kẻ → nội dung 16px; lề trái/phải 20px. Tab Gọi NV và Mô phỏng cùng nhịp với tab Đơn (trước đây dính sát / lệch nhau).

## 1.9.8 (07/12/2026)
**Sửa lỗi**
- Demo nhân viên: hàng lọc trạng thái đơn (Đã đặt / Thực hiện món / Sẵn sàng / Hoàn thành) bị che chữ dưới thanh tab. Nay ghim ngay dưới tab Đơn · Gọi NV · Mô phỏng, luôn hiện đủ; đổi tab tự cuộn về đầu.

## 1.9.7 (07/12/2026)
- Trang chủ: thanh giỏ "Đặt tại quán" chỉ hiện khi giỏ còn món chưa đặt. Khách đặt xong (giỏ trống) thì chỉ còn dòng theo dõi đơn; nút Gọi NV trở về dạng bubble nổi nếu còn hạn.

## 1.9.6 (07/12/2026)
**Sửa lỗi**
- Demo nhân viên: màn không còn tự tải lại mỗi giây. Đồng hồ (thời gian chờ của đơn / yêu cầu gọi, mã QR đổi sau…) cập nhật tại chỗ; danh sách chỉ vẽ lại khi dữ liệu đổi.

## 1.9.5 (07/12/2026)
- Đặt món tại quán: phiên đóng khi không có thao tác nào trong app 30 phút (chạm, cuộn, gõ, mở trang — tính trên toàn app); có thao tác thì giữ tối đa 2 giờ kể từ lần quét QR gần nhất. Phiên đóng chỉ mất quyền đặt món: đơn đã đặt vẫn theo dõi được, giỏ hàng vẫn giữ — quét lại QR là tiếp tục.

## 1.9.4 (07/12/2026)
**Sửa giao diện — Đặt món tại quán**
- Nhãn "Demo nhân viên" nằm gọn trong header, canh giữa với tiêu đề và căn lề phải 20px (trước đây nổi đè lên header).
- Thanh vị trí cách header 12px, mô tả không còn bị cắt chữ (tên chi nhánh rút gọn "Flagship Nguyễn Huệ", cho xuống dòng).
**Sửa lỗi**
- Vừa quét QR bàn đã thấy "Đã gọi": do yêu cầu gọi nhân viên cũ (từ phiên trước, chưa được xử lý) bị chuyển sang lần quét mới. Nay chỉ chuyển khi khách đổi bàn trong lúc phiên gọi 3 phút còn hiệu lực; yêu cầu cũ hơn tự đóng với trạng thái "Hết phiên".

## 1.9.3 (07/12/2026)
**Sửa lỗi**
- Theo dõi đơn: mục "Món đã đặt" bị trống với đơn đặt trước khi đổi thực đơn (mã món cũ không còn). Đơn mới lưu kèm tên và đơn giá món lúc đặt; đơn cũ hiện "Món không còn trong thực đơn" kèm tùy chọn, số lượng, giá. Áp dụng cả lịch sử đơn, đơn tại quán và màn demo nhân viên.

## 1.9.2 (07/12/2026)
- Thanh điều hướng: bỏ hiệu ứng bong bóng tròn trượt theo tab. QR luôn là bong bóng tròn ở giữa; tab đang chọn sáng trắng, chữ đậm, có vạch chỉ báo nhỏ phía trên icon.
- Lối tắt Trang chủ: "Hẹn lấy" đổi thành "Sản phẩm"; "Cửa hàng yêu thích" đổi tên thành "Yêu thích", vào trong chọn Cửa hàng yêu thích / Sản phẩm yêu thích.
- Trang chủ có thanh trạng thái ngay trên thanh điều hướng: (1) đang trong phiên Đặt món tại quán → hiện vị trí + giỏ (số món, tạm tính), chạm để quay lại giỏ/menu không cần quét lại; (2) có đơn nước đang xử lý (đặt qua app hoặc tại quán) → hiện đơn gần nhất hoặc số đơn, chạm để theo dõi.
- Có giỏ tại quán và bubble Gọi nhân viên cùng lúc → gộp thành 1 thanh (nút Gọi NV nằm trong thanh giỏ ở menu tại quán và trong thanh trạng thái Trang chủ), không còn bubble nổi riêng.
- Đặt món tại quán: nút quay lại / chuyển tab không kết thúc phiên; phiên giữ tối đa 2 giờ kể từ lần quét gần nhất (giả định).

## 1.9.1 (07/12/2026)
- Đặt món tại quán: dùng được voucher đổi điểm trong Ví (dùng kèm 1 voucher/mã khác, giống đặt nước thường); hủy đơn thì voucher được hoàn lại ví.

## 1.9.0 (07/12/2026)
**Tính năng mới — Đặt món tại quán (Silence Order)**
- Chỉ mở bằng quét QR động tại cửa hàng (QR quầy tầng 1 khu mỹ phẩm, QR từng bàn tầng 2). Không có lối vào từ trang chủ / thanh điều hướng; mở URL trực tiếp, QR hết hạn (quá 3 phút), QR giả, bàn tạm đóng/đang dọn → bị chặn kèm hướng dẫn quét lại. Chưa đăng nhập → đăng nhập rồi xác minh lại QR (quá hạn thì không tự gắn vị trí cũ).
- Sau khi quét vào thẳng menu nước của chi nhánh (khóa theo QR), đầu trang luôn có thanh vị trí "Tầng 2 · Bàn 08" / "Tầng 1 · Nhận tại quầy". Giỏ riêng theo tài khoản, không hẹn giờ.
- Chỉ áp dụng ưu đãi kênh "Tại cửa hàng": giảm 10% đặt trước qua app, mã COSMO8NEW, voucher cuối tuần không áp; thêm ưu đãi tại quán giảm 8% (giả định).
- Thanh toán: online dùng lại màn thanh toán hiện có (giữ đơn 10 phút); tiền mặt tại bàn/quầy → đơn "Đã đặt · Chờ thu tiền", nhân viên xác nhận đã thu tiền thì quầy mới được xác nhận đơn. Hủy sau khi đã trả tiền mặt → nhân viên hoàn tiền và ghi nhận. Đơn 0 ₫ gửi thẳng.
- Quét QR mới cùng tài khoản → cập nhật ngay vị trí mọi đơn đang mở và yêu cầu gọi nhân viên; đơn của tài khoản khác cùng bàn không đổi.
- Bubble "Gọi nhân viên" nổi toàn app sau khi quét QR bàn tầng 2, tự ẩn sau 3 phút; chạm là gửi (không hỏi lý do), không tạo trùng; ngoài phạm vi cửa hàng → từ chối.
- Theo dõi đơn: vị trí hiện tại, trạng thái đơn và trạng thái thanh toán là 2 nhãn riêng; vòng đời cafe giữ nguyên (không có bước giao món). Lịch sử đơn hiện "Đặt tại quán · Bàn 08".
- Màn QR: trình quét có thêm mẫu QR bàn 08, bàn 12, quầy tầng 1, ảnh QR cũ.
- Chế độ demo nhân viên: hàng đợi đơn theo trạng thái (nhóm theo bàn), hàng đợi gọi nhân viên, mô phỏng tài khoản / hiện diện / đóng quán / trạng thái bàn / tua thời gian / món hết / khôi phục dữ liệu demo.

## 1.8.9 (07/12/2026)
- Lối tắt Trang chủ: Đặt ngay · Hẹn lấy · Cửa hàng yêu thích · Đơn hàng (thay Sản phẩm bằng Cửa hàng yêu thích).
- Thanh điều hướng: Trang chủ · Sản phẩm · QR (giữa) · Đặt nước · Ưu đãi.
- Thẻ thành viên 3 hạng theo thiết kế: Bạc (bạc ánh kim), Vàng (vàng ánh kim), Kim cương (đen, nhãn hạng nền trắng); COSMO8 + nhãn hạng ở trên, "Thành viên" + tên bên trái, "Điểm khả dụng" + số điểm lớn bên phải, chữ COSMO chìm. Hiển thị ở Hội viên và trang Tôi, dưới thẻ có dòng hạng · khoảng điểm · hệ số tích điểm.
- Màn Hội viên có khối "Xem thử hạng thẻ (demo)": Thật / Bạc / Vàng / Kim cương — chỉ đổi giao diện thẻ và điểm mẫu (120 / 550 / 860), không đổi điểm thật; áp cả cho thẻ ở trang Tôi.

## 1.8.8 (07/12/2026)
**Cài đặt — Xóa tài khoản**
- Nút "Xóa tài khoản" (viền đỏ) ở cuối Cài đặt. Mở sheet liệt kê những gì sẽ mất (điểm, hạng, voucher, lịch sử đơn, yêu thích, địa chỉ); phải tích "Tôi hiểu…" mới bấm Xóa được; có nút Giữ tài khoản.
- Xác nhận → gửi yêu cầu, xóa dữ liệu trên máy và về màn đăng nhập kèm thông báo. Thời hạn xử lý 30 ngày và việc đăng nhập lại để hủy yêu cầu là GIẢ ĐỊNH — chờ PM/pháp chế chốt.

## 1.8.7 (07/12/2026)
**Sửa lỗi**
- Ưu đãi / Đổi điểm / Ví ưu đãi / màn chi tiết: cuộn trang được (trước đó bị khóa cuộn).
- Chi tiết sản phẩm: nội dung trong Cách dùng, Tình trạng hàng (box từng phiên bản), tab Mô tả / Thành phần và dải Thường mua cùng căn đều 2 bên như các khối khác, không còn thụt vào như mục con.
- Cài đặt: các hàng thẳng cột — nhãn "Chế độ", "Màu chủ đạo", "Ngôn ngữ" không xuống dòng, nút chọn và công tắc dồn phải, dòng "Đang dùng" thẳng với nhãn.
- Đổi Tối → Sáng có lúc mất chữ: khi đổi chế độ, app gắn lại màu chủ đạo và tính lại giao diện ngay; trang mở lại bằng nút Back cũng áp lại chế độ/màu đã lưu.
**Thay đổi**
- Lịch sử đơn hàng chuyển từ Cài đặt sang trang Tôi.

## 1.8.6 (07/12/2026)
**Cấu trúc điều hướng**
- Thanh điều hướng: Trang chủ · QR · Đặt nước · Sản phẩm · Ưu đãi. "Tôi" rời thanh điều hướng, vào bằng avatar bên phải chuông thông báo trên header Trang chủ.
- Lối tắt Trang chủ: Đặt ngay (lấy ngay) · Hẹn lấy (hẹn giờ) · Sản phẩm · Đơn hàng.
- Bỏ màn chọn "Lấy ngay / Hẹn giờ": lối tắt thay thế, khách vẫn chọn hẹn giờ ở bước xác nhận đơn. Link cũ tới màn này tự chuyển sang thực đơn.
**Thanh toán**
- Thêm nút "Ngừng thanh toán & hủy đơn" ngay dưới khu vực thanh toán (QR, thông tin thẻ, ví…) cho đơn cafe và mỹ phẩm; hỏi xác nhận, hủy đơn và hoàn voucher/điểm.
**Mã QR tích điểm**
- Tab Mỹ phẩm / Café (mỗi loại một mã), bỏ dòng đọc mã thành viên, nút Quét mã chuyển xuống dưới thẻ; header hiện tên và hạng.
**Ưu đãi (dựng lại theo thiết kế)**
- Tab Ưu đãi: khuyến mãi đang chạy chia nhóm Mỹ phẩm / Café / Dịch vụ; bấm vào xem Chi tiết ưu đãi.
- Voucher riêng của khách nằm trong Ví (icon góc phải header, có số lượng): tab Đang có / Đã dùng, bấm vào xem Chi tiết voucher.
- Đổi điểm: thẻ điểm khả dụng, voucher đổi được hiện bình thường, chưa đủ điểm thì xám mờ; sheet chọn số điểm (bội số 100, tối đa 5.000) và màn đổi thành công có nút Xem ví.
**Chi tiết sản phẩm (theo thiết kế)**
- Header chỉ có quay lại + giỏ; chia sẻ/yêu thích trên ảnh; thương hiệu ›, tên, dung tích, giá, dòng tích điểm theo hạng; thẻ Trọn bộ chu trình (Xem) và Miễn phí giao hàng (i); Cách dùng / Tình trạng hàng thu gọn; tab Mô tả / Thành phần; Thường mua cùng (nút + thêm vào giỏ); ghi chú; thanh Thêm vào giỏ / Mua ngay, ẩn thanh điều hướng.
**Cài đặt**
- Thêm Lịch sử đơn hàng. Chế độ Sáng / Tối / Tự động và Màu chủ đạo (Đen, Xanh navy, Tím, Xanh rêu, Hồng Cosmo) đổi màu header, thanh điều hướng, nút chính, tab đang chọn; bổ sung màu chế độ Tối cho các màn mới.
**Chưa làm**
- Silence order (đặt món tại quán sau khi quét QR) — chờ đặc tả.

## 1.8.5 (04/12/2026)
**Sửa tỉ lệ và chồng lấn**
- Sản phẩm: nội dung cách header tối 12px; thẻ sản phẩm cột hẹp gọn lại — tên 2 dòng, giá 1 dòng, giá gốc bên dưới, bỏ nhãn −15% trùng lặp, nút giỏ không còn đè lên giá; bỏ bóng hồng của nhãn giảm giá; số lượng giỏ trên header nằm gọn trong nút.
- Thanh điều hướng: khuyết của thanh vẽ đồng tâm với bong bóng tab đang chọn, tạo viền trắng mảnh 4px đều quanh bong bóng.
- Mã QR: sửa header bị phình to ở chế độ Quét mã; nút chuyển "Mã của tôi / Quét mã" chuyển lên trên khung mã/camera.
- Đặt nước: thẻ cửa hàng không còn dính vào header, cách 12px.

## 1.8.4 (04/12/2026)
**Hướng chuyển trang**
- Chỉ khi BACK (nút ‹, nút Back của trình duyệt, vuốt back) trang mới trượt từ trái sang. Mọi thao tác VÀO trang, kể cả đổi tab ở thanh điều hướng, đều trượt từ phải sang.

## 1.8.3 (04/12/2026)
**Thực đơn đặt nước — nút + đứng yên**
- Bấm + để thêm món: nút + giữ nguyên vị trí góc phải dưới thẻ, cùng kiểu nút (trước đó cả cụm nhảy vào giữa đáy ảnh). Nút bớt/xóa và số lượng mở ra ngay bên trái nút +, cùng hàng giá; chữ "Từ" tạm ẩn khi món đã có trong giỏ để giá vẫn vừa hàng. Hàng giá giữa các thẻ vẫn thẳng nhau.

## 1.8.2 (04/12/2026)
**Chuyển trang kiểu iOS — hết cảm giác "reload"**
- Dùng View Transitions giữa các trang: đi tới thì trang mới trượt vào từ phải, trang cũ lùi sang trái và tối nhẹ; quay lại (nút ‹, nút Back của trình duyệt/vuốt back) thì ngược lại. Thời gian 0,42 giây, đường cong giống iOS.
- Thanh trạng thái và Dynamic Island đứng yên. Đổi tab: thanh tab đứng yên, bong bóng chạy sang tab mới, nội dung trượt theo hướng tab (tab bên trái → trượt về, bên phải → trượt tới). Bỏ khoảng chờ bong bóng trước khi mở tab.
- Trên desktop chỉ khung điện thoại trượt, bị cắt gọn trong khung bo góc.
- Thanh tab vẽ ngay khi trang mở (không đợi ảnh tải xong) nên lúc trượt vào đã đúng giao diện.
**Tải trước trang**
- Chrome/Edge/Android: tải trước trang khi chạm hoặc rê chuột vào link (Speculation Rules). Trình duyệt khác: chạm/rê vào link thì tải trước vào bộ nhớ đệm. Bỏ qua link có màn chờ giả lập.
**Ảnh đồ uống hiện trọn ly**
- Thực đơn đặt nước đổi sang lưới 2 cột: ô ảnh dọc lớn (4:5), ảnh ly cosmo8.co hiện trọn (không cắt), tên IN HOA, mô tả 2 dòng, giá và nút + cùng hàng ở đáy thẻ. Món đã có trong giỏ: số lượng ở góc ảnh, bộ đếm nổi ở đáy ảnh.
- Sheet chọn món: ảnh ly lớn phía trên, tên và giá bên dưới; nút "Thêm vào giỏ · giá" không còn tràn chữ.
- Màn xem lại đơn: ảnh nhỏ nhưng hiện trọn ly.
**Hỗ trợ trình duyệt**
- Hiệu ứng trượt hai trang: Chrome/Edge 126+, Android Chrome, Safari iOS 18.2+. Trình duyệt cũ hơn vẫn chạy bình thường với hiệu ứng trượt vào như trước. Người dùng bật "Giảm chuyển động" thì không trượt.

## 1.8.1 (04/12/2026)
**Sửa lệch khung**
- Header tối thống nhất cho mọi màn (đúng frame Figma): nút quay lại và tiêu đề IN HOA canh trái cùng một hàng, không còn chữ đè lên nút quay lại (Lịch sử đơn hàng, Cài đặt, Yêu thích, Cửa hàng, Thông báo, Chi tiết sản phẩm, Giỏ hàng…); thanh trạng thái tối trên mọi màn.
- Segmented (Đang xử lý / Hoàn thành / Đã hủy, Ưu đãi / Đổi điểm, Cửa hàng / Sản phẩm, Mã của tôi / Quét mã): chia đều, không còn tràn mép phải; nút chuyển ở màn QR canh giữa.
- Voucher: khía vé nằm đúng đường nối cuống/thân. Lịch sử đơn hàng: thẻ nền xám như Figma. Yêu thích / Cửa hàng: tim là nút tròn nhỏ, thẻ bo 8 giữ nguyên ảnh cửa hàng.
- Cài đặt: các nút chọn Giao diện / Ngôn ngữ gọn trong hàng; ẩn hàng "Màu giao diện" (thiết kế chỉ đen/trắng/xám).
- Chống tràn ngang cho danh sách (Đánh giá đơn hàng bị tràn do font Montserrat rộng hơn).
- Màn Sản phẩm: tiêu đề hiện lại trên header tối, nút **Lọc** dạng Secondary có icon, nút thêm nhanh vào giỏ dạng nút icon tròn nét 1.5 (component Figma).

**Thanh điều hướng**
- Vào màn con (đơn hàng, cửa hàng, yêu thích, cài đặt…) thì giữ nguyên tab đang đứng, không còn nhảy về "Tôi"; chạm lại tab đó sẽ về màn gốc của tab.

**Thực đơn cafe theo cosmo8.co/fnb**
- 12 món thật: Inner Beauty (Spirulina, Collagen, Hyaluronic Acid, Vitamin Inner-B · 89.000đ), Wellness Tea (Calamansi 39.000đ; Oolong Jeju, Cherry Rooibos, Chamomile Lavender 55.000đ · nóng/đá), Smoothie (Pink Crush 92.000đ, Green Muse 109.000đ, Rainbow Glow, Golden Hour 99.000đ); mô tả lấy nguyên văn từ website, ảnh hiển thị trực tiếp từ cosmo8.co. Nhóm lọc: Inner Beauty · Wellness Tea · Smoothie. Bỏ cà phê/bánh ngọt demo.

**Lưu ý**
- Ảnh đồ uống đang tải trực tiếp từ cosmo8.co (máy chủ của mình chặn tải về repo). Nếu website đổi đường dẫn ảnh thì app mất ảnh; nên chép ảnh vào repo khi có thể.

## 1.8.0 (04/12/2026)
**Ảnh từ Figma**
- Thêm ảnh sản phẩm thật (30 ảnh, assets/img/products), banner Nổi bật (Your Lens, 3CE, cửa hàng — assets/img/banners) và wordmark COSMO8 (assets/img/brand) xuất từ file Figma.
- Catalog demo đổi sang sản phẩm cosmo8.co như trong Figma (Anua PDRN, JUMISO Niacinamide, Anua 77% Toner, La Roche-Posay Anthelios/Hyalu B5/Cicaplast B5, mixsoon, CeraVe, Cocoon, USOLAB, 3CE…). Giữ nguyên mã sản phẩm nên tồn kho, yêu thích, đơn cũ, link không đổi; tên cũ vẫn tìm được. Giá theo Figma khi màn có hiện giá, còn lại giữ giá demo cũ (chờ đối chiếu POS8).
- Ảnh sản phẩm hiện ở: Trang chủ (Khám phá mỹ phẩm), danh mục Sản phẩm, Chi tiết sản phẩm, sheet chọn phân loại, giỏ hàng, thanh toán, đơn mua, chi tiết đơn và hồ sơ đổi/trả. Bộ lọc thương hiệu dựng lại theo catalog mới.
- Banner Nổi bật chỉ là ảnh (đúng ghi chú PM), wordmark COSMO8 dạng ảnh ở Trang chủ và thẻ thành viên.

**Bố cục theo từng frame Figma**
- Header tối (tiêu đề IN HOA) cho QR tích điểm, Ưu đãi, Ví ưu đãi, Tôi, Thành viên, Lịch sử điểm, Lịch sử đơn.
- Tôi: hàng menu kiểu app/ListRow (không khung, kẻ dưới), nút Đăng xuất chuyển xuống cuối dạng Secondary full chiều ngang.
- Ưu đãi: segmented Ưu đãi / Đổi điểm nền xám, mục chọn là viên đen; voucher kiểu promo/CouponCard (cuống đen, thân xám).
- QR tích điểm: thẻ vé nền xám, QR trên nền trắng; segmented Mã của tôi / Quét mã cùng kiểu.
- Chi tiết sản phẩm: ô ưu đãi viền xám, thanh dưới 2 nút pill Thêm vào giỏ / Mua ngay.
- Danh mục Sản phẩm: thẻ sản phẩm kiểu home/ProductCard, cột danh mục nền xám.

**Còn lại**
- Luồng duyệt sản phẩm mới trong Figma (trang hub danh mục Chăm sóc da / Trang điểm, trang danh mục dạng rail, thanh "Giao đến Quận 1") chưa làm vì đổi cấu trúc điều hướng; màn Sản phẩm hiện vẫn là lưới + cột danh mục với style mới.
- Các màn con còn lại (Đổi điểm · sheet / thành công, Chi tiết ưu đãi, Chi tiết voucher, Quyền lợi các hạng, Chính sách, Thông tin & chỉnh sửa hồ sơ, Yêu thích, Đánh giá đơn, Cài đặt, Cửa hàng, Về chúng tôi, Trợ giúp, Phản hồi, Điều khoản) mới nhận style chung + header tối ở một số màn, chưa chỉnh bố cục từng frame.

## 1.7.0 (04/12/2026)
**Giao diện theo Figma "COSMO8 User App (Erewhon style)"**
- Hệ thiết kế dùng chung cho mọi màn (kể cả luồng đổi/trả): chỉ đen · trắng · xám (ink #111111, tile #F3F2F0, viền #E6E6E1, chữ phụ #8A8A8A), font Montserrat, tiêu đề IN HOA; bỏ hồng, gradient, bóng đổ. Bộ màu nhấn cũ trong Cài đặt không còn đổi màu; chế độ tối đảo đen/trắng.
- Nút theo "00 · Quy tắc nút": bo pill, IN HOA giãn chữ 8%, 3 cỡ L 52 / M 40 / S 32; Primary đen, Secondary viền đen (kể cả nút hủy/nguy hiểm), Disabled nền #E6E6E1 chữ #A8A6A3. Chip nền #F3F2F0, chọn thì đen. Ô nhập nền #F3F2F0, nhãn IN HOA; thẻ/tile bo 8.
- Trang chủ dựng lại theo frame Figma: header tối (COSMO8, chuông, lời chào, 4 lối tắt Đặt nước · Cửa hàng · Yêu thích · Đơn hàng), thẻ hạng nền xám (hạng, điểm khả dụng, thanh Bạc · Vàng · Kim cương, "Còn X điểm lên…" + nút Quyền lợi), Nổi bật, rail mới **Khám phá mỹ phẩm** (home/ProductCard), Bài viết.
- Thẻ thành viên (member/Card) kiểu thẻ kim loại đen ở Tôi / Thành viên; nhãn giảm giá, khối trạng thái đơn, tab, badge chuyển sang đen/xám.
- **Thanh điều hướng mới (app/TabBar)**: nền đen, tab đang mở nằm trong bong bóng đen nổi trên khuyết của thanh; chạm tab khác thì khuyết + bong bóng trượt tới (ease-out 350ms) rồi mới chuyển trang, sang trang mới bong bóng trượt tiếp từ vị trí cũ. **Vuốt kiểu iOS**: kéo ngón tay dọc thanh, bong bóng chạy theo, thả ra dừng ở tab gần nhất và mở tab đó. Icon Lucide nét 1.5.

**Giới hạn còn lại**
- Ảnh từ Figma (wordmark COSMO8, banner, ảnh sản phẩm cosmo8.co) chưa tải được vào repo do mạng chặn máy chủ ảnh của Figma: tạm dùng chữ COSMO8 Montserrat 800 và hình minh họa sẵn có.
- Các màn Sản phẩm (danh mục/chăm sóc da), Chi tiết sản phẩm, QR tích điểm, Ưu đãi, các màn con của Tôi mới nhận hệ thiết kế chung; bố cục riêng từng frame làm ở lượt sau.

## 1.6.1 (03/12/2026)
**Sửa lỗi: không thấy lối vào đổi/trả ngoài thông báo**
- Lịch sử đơn: đơn mỹ phẩm còn hạn có nút **Đổi/trả** cạnh Đánh giá (mở thẳng form yêu cầu); đơn đã có hồ sơ có nút **Xem đổi/trả**; đơn Đã giao có nút **Xác nhận nhận hàng**.
- Sheet chi tiết trong Lịch sử đơn: thêm **Đổi/trả hàng** (khi còn hạn) và **Xem thông tin đơn hàng** để vào trang chi tiết đơn (trước đây sheet không có lối vào trang này).
- Đơn mua (Sản phẩm): dưới mỗi thẻ đơn có thanh hành động nhanh: "Đổi/trả trước HH:MM ngày dd/mm/yyyy" + nút Đổi/trả, đơn Đã giao hiện giờ tự xác nhận + nút xác nhận, đơn có hồ sơ có nút Xem đổi/trả.

## 1.6.0 (03/12/2026)
**Mỹ phẩm — xác nhận nhận hàng**
- Đơn giao tận nơi: Đã đặt → Chờ lấy hàng → Đang giao → Đã giao → **Đã nhận hàng** (thay "Hoàn thành"). App lưu mốc Đã giao; khách bấm "Đã nhận được hàng" hoặc app **tự xác nhận sau 72 giờ** kể từ Đã giao. Điểm cộng khi đơn sang Đã nhận hàng.
- Nút **"Chưa nhận được hàng"** (trước mốc tự xác nhận): tạm dừng tự xác nhận, tạo mã sự cố, CSKH xác minh xong mới chuyển Đã nhận hàng và mở đổi/trả.
- Banner trong chi tiết đơn hiện giờ tự xác nhận / hạn đổi/trả theo giờ Asia/Ho_Chi_Minh ("Gửi yêu cầu trước 15:30 ngày 06/12/2026").

**Mỹ phẩm — đổi / trả hàng** (theo "COSMO8 E-commerce — Quy trình đổi trả")
- Hồ sơ riêng gắn đơn gốc (mã RT-MP0312-0001), đơn gốc giữ "Đã nhận hàng" + badge Đang đổi/trả / Đã hoàn tiền / Đã đổi hàng. Chỉ mở trong 72 giờ sau Đã nhận hàng; hết hạn thì chuyển nút Khiếu nại CSKH.
- Form: chọn sản phẩm & số lượng, Trả hàng / Hoàn tiền hoặc Đổi hàng, 7 lý do, **ảnh/video bắt buộc** (tối đa 6), xác nhận điều kiện khi đổi ý (còn seal, chưa dùng, đủ phụ kiện/quà); hàng sai/thiếu/hỏng được mở để kiểm tra.
- Trả hàng: shipper lấy tận nơi (ngày + khung giờ, phí 25.000 ₫ báo trước khi đổi ý; lỗi COSMO8 thì COSMO8 chịu) hoặc mang tới chi nhánh (mã QR, không phí). Nhận tiền: phương thức gốc (ví/thẻ), chuyển khoản đã xác minh (COD, VietQR), Ví COSMO8 tự nguyện.
- Đổi hàng: chỉ tại cửa hàng, 1 sản phẩm/hồ sơ, chọn phân loại, chi nhánh còn hàng, ngày giờ hẹn; giữ hàng sau khi duyệt; hết hàng thì gợi ý chuyển sang trả hàng; chênh lệch giá trả/hoàn tại quầy.
- Quyết toán theo giá thực trả: khuyến mãi tự động mất điều kiện, voucher mất điều kiện (trừ khỏi tiền hoàn + trả voucher về ví), phần voucher đổi điểm / điểm đã dùng (theo tỷ lệ), hoàn phí giao ban đầu khi lỗi COSMO8 và trả cả đơn, phí ship hoàn. Không tạo khoản hoàn âm, chuyển CSKH kiểm tra.
- Điểm: trừ theo tiền hàng thực hoàn (không tính ship), tỷ lệ tích của đơn gốc; khách đã tiêu điểm thì ghi **điểm âm**, cấn trừ vào lần tích sau, Lịch sử điểm giải thích số dư khả dụng.
- Trạng thái hồ sơ: Đã gửi → Chờ cửa hàng duyệt → (trả) Chờ gửi hàng → Đang vận chuyển hoàn → Cửa hàng đã nhận → Đang kiểm tra → Đang hoàn tiền → Đã hoàn tiền; (đổi) Chờ khách đến → Đang kiểm tra → Đang đổi hàng → Đã đổi hàng; Bị từ chối (luôn có lý do), Khách đã hủy (trước khi shop nhận hàng), Hoàn tiền lỗi (CSKH xử lý). Chỉ "Đã hoàn tiền" khi cổng báo thành công.
- Đơn mua có tab **Đổi/trả**; lịch sử đơn thêm bước Đã giao / Đã nhận hàng và badge; thông báo cho từng bước (gửi, duyệt/từ chối, cửa hàng nhận, kết quả kiểm tra, đang hoàn, hoàn thành công, hàng đổi sẵn sàng).
- Điều khoản thêm mục **3A. Đổi / trả hàng** (thời hạn, các bước, điều kiện, kênh khiếu nại).
- Demo: panel mô phỏng có "Tua nhanh 72 giờ", "CSKH xác minh đã giao" và các thao tác cửa hàng/kho/cổng thanh toán (chỉ hiện khi đã có hồ sơ).

**Việc chờ chốt**
- SLA cửa hàng ghi ở Điều khoản (duyệt 24 giờ, kiểm tra 48 giờ, gửi lệnh hoàn 24 giờ) và phí ship hoàn 25.000 ₫ là giá trị tạm.
- Cách xử lý khi khoản trừ voucher lớn hơn tiền hoàn (hiện chuyển CSKH, không thu thêm); tích/trừ điểm khi đổi sang hàng giá thấp hơn.

## 1.5.0 (03/12/2026)
**Thông báo**
- Thông báo dạng biểu ngữ tạm thời trên mọi màn khi: nhận điểm thưởng, thăng hạng, đơn đổi trạng thái (cafe + mỹ phẩm). Cùng nội dung được lưu trong mục Thông báo (nhóm "Hôm nay" / "Trước đó").
- Chuông ở Trang chủ có số thông báo chưa đọc (quá 99 hiện "99+"); có "Đánh dấu đã đọc tất cả".

**Đặt nước**
- Thanh toán online lỗi hoặc khách bấm "Hủy giao dịch": đơn **không bị hủy ngay** mà giữ ở "Chờ thanh toán" 10 phút (mỹ phẩm trước là 15 phút, nay cũng 10). Khách chọn Thử lại / Đổi phương thức (cùng đơn, cùng hạn) / Hủy đơn. Quá 10 phút chưa thanh toán mới tự hủy và trả voucher.
- Đơn tiền mặt và đơn 0 ₫ không có bước "Chờ thanh toán"; bước này chỉ hiện trên thanh tiến trình với đơn trả online.
- Đơn hẹn giờ giữ trạng thái "Đã đặt"; thông báo rõ "Cửa hàng sẽ xác nhận đơn khi gần tới giờ hẹn, tới lúc đó bạn vẫn hủy được miễn phí".
- Không còn tự động xác nhận đơn: chỉ cửa hàng xác nhận mới đổi trạng thái.
- Cửa hàng chỉ hủy được đơn khi chưa xác nhận (Đã đặt / Chờ thanh toán); đơn Sẵn sàng không còn hủy được.
- Đặt trước tối đa **3 ngày** (trước là 7 ngày); hàng chọn ngày còn 4 ngày (hôm nay + 3).
- Giờ nhận đơn và giờ hẹn nằm đúng trong giờ mở–đóng cửa của chi nhánh, bỏ ràng buộc cách giờ mở cửa 30 phút / giờ đóng cửa 30 phút.
- "Lấy sớm nhất" đặt được cả khi chưa tới giờ mở cửa (ví dụ 5h sáng): hiện "Giờ nhận sớm nhất tại chi nhánh này là HH:MM" (giờ mở cửa + thời gian pha) và đặt đúng giờ đó.
- Màn xác nhận đơn có ô **Tên gọi khi nhận món** (không bắt buộc, tối đa 30 ký tự); để trống thì quầy gọi theo tên tài khoản của khách. Tên hiện ở màn theo dõi đơn.

**Mỹ phẩm**
- Bỏ "Nhận tại cửa hàng", chỉ còn giao hàng tận nơi (đơn đang lưu kiểu nhận tại cửa hàng tự chuyển sang giao hàng). Màn "Tình trạng hàng tại cửa hàng" giữ nguyên.

**Voucher & điểm**
- Đổi điểm tối đa 5.000 điểm mỗi lần (trước là 1.000), áp dụng cả đổi voucher và dùng điểm khi thanh toán mỹ phẩm (vẫn không quá 50% giá trị hàng).
- Voucher đổi điểm được trả về do hủy đơn nay cộng thật thêm 7 ngày vào hạn cũ (trước đây câu chữ ghi gia hạn nhưng hạn không đổi).
- Voucher đặc quyền hạng chỉ hiện đúng hạng của khách (khách Kim cương không còn thấy voucher Hạng Vàng). Thêm voucher Kim cương **giá trị tạm, chờ PM chốt**: cafe giảm 40.000 ₫ (đơn từ 99.000 ₫), mỹ phẩm giảm 12% tối đa 100.000 ₫ (đơn từ 250.000 ₫).
- Hệ số điểm hiển thị dạng % (Vàng +20%, Kim cương +50%); điểm không hết hạn; đồng bộ lại các màn Quyền lợi, Chính sách, Thẻ thành viên, Trang chủ, Điều khoản.

**Việc chờ chốt**
- Giá trị voucher Kim cương (tạm).
- Mốc cửa hàng được xác nhận đơn hẹn giờ và việc POS nhận trường "Tên gọi".

## 1.4.0 (02/12/2026)
**Đặt nước**
- Đơn thanh toán online mới tạo ở trạng thái **Chờ thanh toán** (chưa gửi quầy). Rời trang thanh toán → đơn giữ nguyên, có nút "Thanh toán tiếp" ở màn đơn & lịch sử; quá hạn (10 phút) tự hủy, trả voucher.
- Giờ nhận đơn / hẹn giờ theo giờ mở–đóng cửa của từng chi nhánh (VD Landmark 81: 10:30–21:30, Thảo Điền: 09:30–21:00).
- Đơn 0 ₫: ẩn phương thức thanh toán, ghi nhận "Không cần thanh toán (0 ₫)", không bao giờ hiện QR.

**Mỹ phẩm**
- VietQR/ví/thẻ: đơn ở "Chờ thanh toán" tới khi thanh toán xong; không còn tự đánh dấu đã thanh toán. Sửa lỗi đơn 0 ₫ vẫn vào trang QR.
- Mã vận đơn chỉ có khi cửa hàng đặt đơn vị vận chuyển (bước Chờ lấy hàng); trước đó hiện "Cập nhật khi cửa hàng đặt đơn vị vận chuyển".
- Thông báo hủy đơn theo trạng thái thanh toán: chưa trả → "không bị trừ tiền"; đã trả → hoàn 1–3 ngày; COD → không nhắc tiền.
- Giá giảm theo danh mục (serum −15%, sữa rửa mặt −25%) hiển thị giá gốc gạch ngang + giá bán, thống nhất ở danh sách, chi tiết, sheet phân loại, giỏ hàng, thanh toán, bộ lọc giá. Bỏ trần 100.000 ₫ của serum.
- "Mua ngay" thanh toán riêng đúng số lượng vừa chọn — không cộng dồn vào giỏ, không bỏ chọn món khác.
- Sheet chọn phân loại: bộ tăng/giảm số lượng luôn hiện ở chân sheet, nút hiện tổng tiền.
- Miễn phí giao Tiêu chuẩn/Tiết kiệm/Nhanh cho đơn từ 500.000 ₫ (sau giảm giá sản phẩm); gợi ý "Mua thêm X để được miễn phí vận chuyển". Hỏa tốc vẫn tính phí.

**Voucher & điểm**
- Đổi điểm tại thanh toán chỉ gợi ý mức ≤ số tiền còn phải trả; nếu voucher lớn hơn đơn → cảnh báo phần dư không được hoàn.
- Hộp xác nhận đổi điểm: "Điểm đã đổi không hoàn lại. Nếu hủy đơn, voucher được trả về ví (gia hạn thêm 7 ngày)".
- Voucher trả về do hủy đơn được gia hạn thêm 7 ngày (PM chốt). Nhắc voucher đổi điểm sắp hết hạn (≤ 3 ngày) ở Trang chủ, Ưu đãi; hiện "Còn N ngày" trên từng voucher.
- Nhãn phạm vi trên voucher: Cafe & mỹ phẩm / Chỉ cafe / Chỉ mỹ phẩm, và dùng kèm được hay không.
- Voucher không còn đủ điều kiện (VD bớt món, đơn dưới mức tối thiểu) được tự gỡ kèm thông báo lý do.
- Banner cafe sửa nội dung (chỉ áp 1 ưu đãi tự động tốt nhất, không ghi "đi đôi giảm thêm"); bài viết serum sửa "up to 40%" → 15%.
- Một số dư điểm cho mọi màn (Trang chủ, Thành viên, Tôi, Thẻ QR, Ưu đãi, Quyền lợi, Lịch sử điểm). Lịch sử điểm ghi từng lần tích/đổi/trả voucher, kèm đơn đang chờ cộng điểm.
- Chính sách: 100 điểm = 10.000 ₫ · điểm không hết hạn · Bạc 0–299 (×1), Vàng từ 300 (×1,2), Kim cương từ 600 (×1,5) theo điểm tích lũy.

## 1.3.2 (01/12/2026)
- Đơn 0 ₫ (voucher trừ hết): bỏ qua trang thanh toán, vào thẳng xác nhận đơn (cafe + mỹ phẩm).
- Đổi điểm thống nhất: cả cafe và mỹ phẩm đổi điểm lấy voucher ngay trong mục chọn voucher; bỏ công tắc "Dùng điểm" ở thanh toán mỹ phẩm.
- Chọn voucher có nút "Áp dụng" (kèm số tiền giảm); chạm chỉ là chọn nháp, đóng sheet mà không áp dụng thì giữ nguyên như cũ.
- Sửa icon nút "Tải mã QR" bị hiện thành ô trắng.

## 1.3.1 (01/12/2026)
- Hẹn giờ: hàng chọn ngày hiển thị đủ 8 ngày (hôm nay + 7 ngày) trên một hàng, không còn bị khuất.
- Bộ cuộn Giờ–Phút cuộn vòng như iPhone: phút 45 → 00, giờ cuối → giờ đầu và ngược lại; giờ/phút ngoài khung vẫn tự bật về mốc hợp lệ gần nhất.

## 1.3.0 (01/12/2026)
- Hẹn giờ lấy nước: chọn ngày (hôm nay → tối đa 7 ngày sau) + giờ; chặn giờ trong quá khứ và ngoài khung 07:30–21:30; ngoài giờ hôm nay vẫn hẹn được cho ngày khác.
- Bộ cuộn giờ: kéo chuột để xoay (mô phỏng vuốt), tự canh vào mốc gần nhất.
- Sửa lỗi: nhấn dòng địa chỉ ở thanh toán mỹ phẩm làm dòng bị thu nhỏ, mất thông tin và không mở được form.
- Gọn UI: bỏ các dòng ghi chú không cần thiết (voucher, lịch sử voucher, đặt nước, VAT, bộ lọc, thanh toán, đơn hủy), bỏ đếm "đổi được / chưa đủ điểm"; chỉ hiện cảnh báo khi thao tác vượt giới hạn.
- Phong cách premium: icon nét thay emoji, viền mảnh, bề mặt trung tính, nhãn "Lựa chọn tốt nhất" tông tối.

## 1.2.0 (01/12/2026)
- Đặt nước: màn mở đầu chọn "Đặt & lấy ngay" hoặc "Hẹn giờ lấy" (không có giao hàng); chọn hẹn giờ thì bộ chọn giờ tự mở ở bước xác nhận.
- Voucher & khuyến mãi: nhãn "★ Lựa chọn tốt nhất" cho mức giảm cao nhất (cafe + mỹ phẩm).
- Voucher đổi điểm dùng kèm được với 1 voucher/mã khác (cafe + mỹ phẩm).
- Ví điện tử: chuyển sang ví → màn "Đang chờ ví xác nhận", chỉ xác nhận đơn khi API ví báo thành công; có nút nhận/tải mã QR để thanh toán thủ công.
- Thẻ Visa/Mastercard/JCB: đã kiểm tra, có bước xác thực 3-D Secure (OTP) — giữ nguyên.
- Lịch sử đơn hàng: lọc Cafe / Mỹ phẩm; hiện hình thức mua (tại quầy, lấy ngay, hẹn giờ, mua tại cửa hàng, nhận tại cửa hàng, giao tận nơi); đơn mua tại chỗ không có tiến trình; đơn mỹ phẩm dùng "sản phẩm / hàng" thay cho "món".

## 1.1.1 (01/12/2026)
- Thanh toán chuyển khoản (VietQR) và ví điện tử: nút "Tải mã QR" (ảnh PNG kèm thông tin chuyển khoản); ví điện tử có thêm mã QR để quét.
- Bộ lọc sản phẩm: bỏ bộ lọc "Đang giảm giá".
- Thanh toán đặt nước & mỹ phẩm: tùy chọn xuất hóa đơn VAT (bắt buộc Mã số thuế + Email), thông tin hiện trong chi tiết đơn.

## 1.1.0 (01/12/2026)
- Đặt nước: thông báo đổi chi nhánh dùng chữ "chi nhánh" ("Một số món không có ở chi nhánh này").
- Hẹn giờ lấy: bộ cuộn Giờ–Phút kiểu iOS, bước 15 phút, chặn giờ sớm nhất/muộn nhất; bỏ ô nhập giờ khác.
- Sản phẩm: nút "Xóa tất cả" bộ lọc chỉ sáng khi có bộ lọc và xóa được ngay.
- Trang chủ: banner Nổi bật có ảnh + thông tin khuyến mãi; ảnh minh họa cho Bài viết.
- Cửa hàng: avatar minh họa cho từng chi nhánh.
- Lịch sử đơn hàng: tab riêng "Đã hủy".
- Khuyến mãi (v5): sửa thu gọn, Đổi điểm phân biệt đổi được / chưa đủ điểm, Lịch sử dùng voucher, bộ lọc sản phẩm mở rộng.
