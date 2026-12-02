# COSMO8 User App — Changelog
## Vercel connect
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
