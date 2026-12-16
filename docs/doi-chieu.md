# Bảng đối chiếu Figma – App – SRS

Nguồn: Figma `vHvC9ntX4IEfKKv1YhHWX1` (Page 1, 125 màn) · SRS User App v0.6 + biên bản chốt 14/12/2026.
Trạng thái: **Chưa rà** / **Khớp** / **Lệch có lý do** / **Cần chốt**.

Ngoài phạm vi (không phải màn app): `00 · Hệ thống thiết kế` (53:33370), `Đề xuất màu chủ đạo 2027` (53:36429), 7 biến thể màu Trang chủ (53:36844…37484), 3 khung Ghi chú luồng, 5 thẻ V3/STAR…GALAXY (đã dùng làm ảnh thẻ), Frame 24.

## Đợt 1 · Đặt món tại quán + thanh toán dùng chung

Quy tắc SRS: BR-SIL-01…17, BR-PAY-01/02/04/08, BR-VOU-01

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:31390 | Đặt món tại quán — Thực đơn (sau khi quét QR Bàn 12) | `silence/silence-menu.html` | Khớp (v2.5.0) — tab, thứ tự nhóm, thanh giỏ, GỌI NV |
| 53:37801 | Đặt món tại quán — Thực đơn (sau khi quét QR quầy Tầng 1) | `silence/silence-menu.html` | Khớp (v2.5.0) — nhãn "Quầy T1", "Nhận món tại quầy tầng 1 khi được gọi tên" |
| 53:31487 | Đặt món tại quán — Xác nhận đơn (toàn trang cuộn) | `silence/silence-checkout.html` | Khớp (v2.5.0) — bỏ tiền mặt (BR-SIL-12), khối Ưu đãi, 1 dòng thanh toán, ô ghi chú 0/100 |
| 53:40659 | Đặt nước / Tại quán — Phương thức thanh toán (sheet) | `cafe/cafe-review.html` | Khớp (v2.5.0) — sheet cao theo nội dung; nhãn ví theo SRS (xem Cần chốt 4) |
| 53:31596 | Đặt món tại quán — Thanh toán VietQR (giữ đơn 10 phút) | `silence/silence-payment.html` | Khớp (v2.5.0) — tiêu đề, "Bàn 12 · #mã", ghi chú gửi quầy tầng 2 |
| 53:31643 | Đặt món tại quán — Trạng thái đơn | `silence/silence-order-status.html` | Khớp (v2.5.0) — bước "Đã đặt" (BR-SIL-17), "(VietQR)" |
| 53:35150 | Thanh toán ví — Đang chờ MoMo xác nhận (dùng chung) | `cafe/cafe-payment.html` | Khớp (v2.5.0) — thẻ chờ MoMo + Phương thức/Số tiền/Nhận tại |
| 53:35199 | Thanh toán — Chưa thanh toán được, giữ đơn 10 phút (dùng chung) | `cafe/cafe-payment.html` | Khớp (v2.5.0) — thẻ lý do, THỬ LẠI/ĐỔI/HUỶ, "Đơn vẫn được giữ tới" |
| 53:35237 | Thanh toán thẻ — Nhập thông tin thẻ (dùng chung) | `cafe/cafe-payment.html` | Khớp (v2.5.0) — form thẻ trong khung, nhãn có * |
| 53:35281 | Thanh toán thẻ — Xác thực OTP 3-D Secure (dùng chung) | `cafe/cafe-payment.html` | Khớp (v2.5.0) — 6 ô OTP, Gửi lại 00:45, sai 3 lần huỷ (BR-PAY-08) |

## Đợt 2 · Đặt nước

Quy tắc SRS: BR-CAF-01…13, BR-PAY-11, BR-VOU-01…03, BR-LOY-07/08, BR-ORD-03/04

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:30671 | Đặt nước — Chọn chi nhánh | `cafe/cafe-stores.html` | Khớp (v2.5.0) — tên đầy đủ, km + mũi tên, "COSMO8 hiện có N cửa hàng" |
| 53:35332 | Đặt nước — Cho phép dùng vị trí (sheet, lần đầu) | `cafe/cafe-stores.html` | Khớp (v2.5.0) — chữ xin quyền, nút X, KHÔNG viền đen |
| 53:30709 | Đặt nước — Thực đơn | `cafe/order-cafe.html` | Khớp (v2.5.0) — tab Tất cả · Bán chạy · Inner Beauty · Trà · Smoothie, pill giỏ |
| 53:30814 | Đặt nước — Tuỳ chọn món (sheet, toàn sheet cuộn) | `cafe/order-cafe.html` | Khớp (v2.5.0) — danh sách radio/checkbox, giá cộng thêm, THÊM · giá (nhóm tuỳ chọn theo dữ liệu từng món) |
| 53:31016 | Đặt nước — Xác nhận đơn (toàn trang cuộn) | `cafe/cafe-review.html` | Khớp (v2.5.0) — "Chọn giờ lấy hôm nay…", "Chưa chọn voucher", ẩn dòng trống |
| 53:31142 | Đặt nước — Hẹn giờ lấy (sheet) | `cafe/cafe-review.html` | Khớp (v2.5.0) — Ngày/Giờ, quy tắc bước 15 phút, XÁC NHẬN · giờ hôm nay |
| 53:35383 | Ưu đãi — chọn voucher &amp; đổi điểm (sheet, dùng chung cho mọi checkout · toàn sheet cuộn) | `cafe/cafe-review.html` | Khớp (v2.5.0) — đặt nước ẩn voucher vận chuyển (BR-VOU-01) |
| 53:35572 | Xuất hoá đơn VAT (sheet, dùng chung cho mọi checkout) | `cafe/cafe-review.html` | Khớp (v2.5.0) — chuyển thành sheet; dấu * theo SRS (Cần chốt 7) |
| 53:39653 | Ưu đãi checkout — 1 · Xác nhận đổi 200 điểm (sheet) | `cafe/cafe-review.html` | Khớp (v2.5.0) — sheet xác nhận đổi điểm, hạn 30 ngày (BR-LOY-08) |
| 53:39814 | Ưu đãi checkout — 2 · Đổi xong: voucher mới vào ví (sheet) | `cafe/cafe-review.html` | Đã sửa chữ theo Figma — CHƯA chụp đối chiếu (v2.5.0) — "Đã thêm voucher … vào ví", "Chỉ KM tự động · chưa chọn voucher" |
| 53:39994 | Ưu đãi checkout — 3 · Chọn voucher mới, sẵn sàng áp dụng (sheet) | `cafe/cafe-review.html` | Đã sửa chữ theo Figma — CHƯA chụp đối chiếu (v2.5.0) — voucher mới có nhãn Mới, không tự chọn (BR-VOU-02) |
| 53:40171 | Ưu đãi checkout — 4 · Đặt nước đã áp dụng voucher đổi điểm (toàn trang cuộn) | `cafe/cafe-review.html` | Đã sửa chữ theo Figma — CHƯA chụp đối chiếu (v2.5.0) — dùng chung khối Ưu đãi/chi tiết thanh toán |
| 53:31310 | Đặt nước — Theo dõi đơn (Đang thực hiện món) | `cafe/cafe-order-status.html` | Khớp (v2.5.0) — CHỈ ĐƯỜNG TỚI CỬA HÀNG + GỌI CỬA HÀNG + ghi chú không huỷ |
| 53:34830 | Đặt nước — Theo dõi đơn: Đã đặt (chờ quầy xác nhận) | `cafe/cafe-order-status.html` | Khớp (v2.5.0) — HUỶ ĐƠN + GỌI CỬA HÀNG, ghi chú huỷ miễn phí (BR-CAF-11) |
| 53:34910 | Đặt nước — Theo dõi đơn: Sẵn sàng | `cafe/cafe-order-status.html` | Đã sửa chữ theo Figma — CHƯA chụp đối chiếu (v2.5.0) — "Mời bạn nhận món tại quầy · Tầng 2" |
| 53:34990 | Đặt nước — Theo dõi đơn: Hoàn thành | `cafe/cafe-order-status.html` | Đã sửa chữ theo Figma — CHƯA chụp đối chiếu (v2.5.0) — "+N điểm đã cộng vào tài khoản" |
| 53:35070 | Đặt nước — Theo dõi đơn: Đã huỷ | `cafe/cafe-order-status.html` | Khớp (v2.5.0) — nhãn trơn, mã xám, "Sẽ hoàn tiền", ĐẶT LẠI ĐƠN NÀY (thời gian hoàn: Cần chốt 8) |
| 53:35717 | Đặt nước — Huỷ đơn (sheet xác nhận) | `cafe/cafe-order-status.html` | Khớp (v2.5.0) — sheet xác nhận có thanh kéo + X |

## Đợt 3 · Mỹ phẩm: sản phẩm → giỏ → thanh toán

Quy tắc SRS: BR-SHP-01/02/03/08, BR-PAY-01/02/04/06, BR-VOU-01

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:29524 | Sản phẩm — Danh sách (Vercel) 390×844 | `products/products.html` | Chưa rà |
| 53:29574 | Sản phẩm — Bộ lọc (sheet) | `products/products.html` | Khớp (v2.5.0) — 2 nút đáy bằng nhau, XOÁ TẤT CẢ viền đen; "Da lão hóa" đúng chữ Figma |
| 53:39497 | Sản phẩm — Thêm vào giỏ nhanh (sheet, nhấn + trên thẻ) | `products/products.html` | Khớp |
| 53:39570 | Sản phẩm — Danh sách: sản phẩm đã trong giỏ (− số +) | `products/products.html` | Khớp (v2.5.0) — "Dành cho bạn" chỉ hiện khi có lịch sử mua (tính năng 2.0.5) |
| 53:29703 | Chi tiết sản phẩm — màn đầu (giữ thiết kế Figma) | `products/product-detail.html` | Lệch có lý do — Figma màn đầu dùng 1 dòng tóm tắt phân loại, bản full scroll (53:29831) dùng chip ngay trên trang; app theo 29831 (Cần chốt 10) |
| 53:29831 | Chi tiết sản phẩm (Erewhon PDP) — full scroll | `products/product-detail.html` | Khớp — PHÂN LOẠI chip + MÀU SẮC ô màu ngay trên trang |
| 53:29977 | Chi tiết sản phẩm — Chọn phân loại (sheet) | `products/product-detail.html` | Chưa rà |
| 53:39620 | Chi tiết sản phẩm — Tab Thành phần · thu gọn (thành phần nổi bật + Xem thêm) | `products/product-detail.html` | Chưa rà |
| 53:40811 | Chi tiết sản phẩm — Tab Thành phần · mở rộng tại chỗ (bảng thành phần đầy đủ + Thu gọn) | `products/product-detail.html` | Chưa rà |
| 53:30141 | Tình trạng hàng tại cửa hàng | `products/store-availability.html` | Chưa rà |
| 53:30188 | Giỏ hàng | `shop/shop-cart.html` | Chưa rà |
| 53:30275 | Giỏ hàng — Trống | `shop/shop-cart.html` | Chưa rà |
| 53:30309 | Thanh toán (mỹ phẩm) — toàn trang cuộn | `shop/shop-checkout.html` | Chưa rà |
| 53:40305 | Thanh toán — Chọn đơn vị vận chuyển (sheet) | `shop/shop-checkout.html` | Chưa rà |
| 53:40483 | Thanh toán — Phương thức thanh toán (sheet) | `shop/shop-checkout.html` | Chưa rà |
| 53:35809 | Mỹ phẩm — Địa chỉ nhận hàng (sheet) | `shop/shop-checkout.html` | Chưa rà |
| 53:30437 | Thanh toán VietQR — chờ thanh toán (giữ đơn 10 phút) | `shop/shop-payment.html` | Chưa rà |

## Đợt 4 · Đơn mỹ phẩm + đổi/trả + lịch sử đơn

Quy tắc SRS: BR-SHP-04…07, BR-RET-01…20, BR-ORD-01/02/05, BR-LOY-09

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:30484 | Chi tiết đơn mỹ phẩm — Đang giao (toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:37903 | Chi tiết đơn mỹ phẩm — Đã nhận hàng (mở đổi/trả 15 ngày) | `shop/shop-order.html` | Chưa rà |
| 53:38013 | Yêu cầu đổi/trả — Trả hàng / Hoàn tiền (toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:38231 | Yêu cầu đổi/trả — Đổi hàng tại cửa hàng (toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:38392 | Hồ sơ đổi/trả — Chờ cửa hàng duyệt (vừa gửi, toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:38530 | Hồ sơ đổi/trả — Đổi hàng: đã duyệt, chờ bạn đến cửa hàng (toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:38623 | Hồ sơ đổi/trả — Hoàn tiền (toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:38767 | Hồ sơ đổi/trả — Từ chối hoàn tiền (toàn trang cuộn) | `shop/shop-order.html` | Chưa rà |
| 53:38866 | Yêu cầu đổi/trả — Thêm ảnh / video (sheet) | `shop/shop-order.html` | Chưa rà |
| 53:39106 | Yêu cầu đổi/trả — Xác nhận gửi yêu cầu (sheet) | `shop/shop-order.html` | Chưa rà |
| 53:39338 | Hồ sơ đổi/trả — Huỷ yêu cầu (sheet xác nhận) | `shop/shop-order.html` | Chưa rà |
| 53:40915 | Yêu cầu đổi/trả — Chọn lịch hẹn đổi hàng (sheet lịch + khung giờ) | `shop/shop-order.html` | Chưa rà |
| 53:32277 | Tôi — Lịch sử đơn hàng | `orders/order-history.html` | Chưa rà |
| 53:40847 | Tôi — Lịch sử đơn hàng (tab Đổi/trả) | `orders/order-history.html` | Chưa rà |
| 53:32332 | Tôi — Đánh giá đơn hàng (full scroll) | `orders/order-rating.html` | Chưa rà |
| 53:36145 | Tôi — Cảm ơn đánh giá (sheet) | `orders/order-rating.html` | Chưa rà |

## Đợt 5 · QR + thành viên + điểm

Quy tắc SRS: BR-LOY-01…14, BR-SIL-02/04/05

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:30589 | QR tích điểm — Mỹ phẩm — 390×844 | `qr/member-card.html` | Chưa rà |
| 53:30630 | QR tích điểm — Café — 390×844 | `qr/member-card.html` | Chưa rà |
| 53:35957 | QR — Chính sách điểm (sheet) | `qr/member-card.html` | Chưa rà |
| 53:37591 | QR — Quét mã (camera đang quét) | `qr/member-card.html` | Chưa rà |
| 53:37624 | QR — Quét mã: Cho phép dùng camera (sheet, lần đầu) | `qr/member-card.html` | Chưa rà |
| 53:37679 | QR — Quét mã: chưa có quyền camera | `qr/member-card.html` | Chưa rà |
| 53:37709 | QR — Quét mã: QR bàn đã hết hạn (sheet) | `qr/member-card.html` | Chưa rà |
| 53:37755 | QR — Quét mã: không nhận ra mã (sheet) | `qr/member-card.html` | Chưa rà |
| 53:32384 | Tôi — Hạng thành viên (full scroll) | `loyalty/membership.html` | Chưa rà |
| 53:32455 | Tôi — Các hạng thành viên (full scroll) | `loyalty/membership-benefits.html` | Chưa rà |
| 53:32544 | Tôi — Lịch sử điểm (full scroll) | `loyalty/points.html` | Chưa rà |
| 53:32645 | Tôi — Chính sách thành viên (full scroll) | `loyalty/membership-policy.html` | Chưa rà |

## Đợt 6 · Tôi

Quy tắc SRS: BR-ACC-01/03/04/06/07

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:32073 | Tôi (Vercel 2.0) — full scroll | `personal/personal.html` | Chưa rà |
| 53:33131 | Tôi — Đăng xuất (sheet, giữ thiết kế cũ) | `personal/personal.html` | Chưa rà |
| 53:32118 | Tôi — Thông tin tài khoản (Vercel 2.0) | `personal/account-info.html` | Chưa rà |
| 53:32150 | Tôi — Chỉnh sửa hồ sơ (Vercel 2.0) — full scroll | `personal/edit-profile.html` | Chưa rà |
| 53:32184 | Tôi — Xác minh email (sheet) | `personal/edit-profile.html` | Chưa rà |
| 53:36032 | Tôi — Chọn ngày sinh (sheet) | `personal/edit-profile.html` | Chưa rà |
| 53:36098 | Tôi — Rời trang khi chưa lưu (sheet xác nhận) | `personal/edit-profile.html` | Chưa rà |
| 53:32243 | Tôi — Danh sách yêu thích | `personal/favorites.html` | Chưa rà |
| 53:32693 | Tôi — Cài đặt (Vercel 2.0, có màu chủ đạo) — full scroll | `personal/settings.html` | Chưa rà |
| 53:32768 | Tôi — Xem trước màu chủ đạo Navy (màu tạm) | `personal/settings.html` | Chưa rà |
| 53:32937 | Tôi — Bật Face ID: nhập mật khẩu (sheet) | `personal/settings.html` | Chưa rà |
| 53:33024 | Tôi — Xoá tài khoản (sheet) | `personal/settings.html` | Chưa rà |
| 53:32816 | Tôi — Đổi mật khẩu | `personal/change-password.html` | Chưa rà |
| 53:32856 | Tôi — Xác thực 2 lớp (chỉ OTP qua SMS) | `personal/two-factor.html` | Chưa rà |
| 53:32892 | Tôi — Tài khoản liên kết | `personal/linked-accounts.html` | Chưa rà |
| 53:36209 | Tôi — Huỷ liên kết Google (sheet xác nhận) | `personal/linked-accounts.html` | Chưa rà |

## Đợt 7 · Đăng nhập, Trang chủ, Thông báo, Khám phá, Ưu đãi/Ví, Cửa hàng, Hỗ trợ

Quy tắc SRS: BR-ACC-01…05, BR-LOY-07/08, BR-VOU-02…05, F12

| Frame | Tên màn Figma | Màn app | Trạng thái |
|---|---|---|---|
| 53:28861 | Đăng nhập | `auth/login.html` | Chưa rà |
| 53:28905 | Đăng nhập — sai mật khẩu | `auth/login.html` | Chưa rà |
| 53:28948 | Đăng ký 1 — Nhập số điện thoại | `auth/login.html` | Chưa rà |
| 53:28978 | Đăng ký 2 — Nhận mã qua (sheet) | `auth/login.html` | Chưa rà |
| 53:29034 | Đăng ký 3 — Xác minh OTP | `auth/login.html` | Chưa rà |
| 53:29075 | Đăng ký 4 — Hoàn tất hồ sơ | `auth/login.html` | Chưa rà |
| 53:29128 | Quên mật khẩu 1 — Nhập SĐT / email | `auth/login.html` | Chưa rà |
| 53:29157 | Quên mật khẩu 2 — Nhập mã | `auth/login.html` | Chưa rà |
| 53:29198 | Quên mật khẩu 3 — Đặt mật khẩu mới | `auth/login.html` | Chưa rà |
| 53:41188 | Tôi — Đã xoá tài khoản (giữ 30 ngày, sheet trên màn Đăng nhập) | `auth/login.html` | Chưa rà |
| 53:41244 | Đăng nhập lại trong 30 ngày: tài khoản đã được khôi phục (sheet) | `auth/login.html` | Chưa rà |
| 53:29241 | Trang chủ (Erewhon style) — màn đầu 390×844 | `home/home.html` | Chưa rà |
| 53:29346 | Trang chủ (Erewhon style) — full scroll | `home/home.html` | Chưa rà |
| 53:29451 | Thông báo | `home/notifications.html` | Chưa rà |
| 53:36342 | Khám phá — Tin tức, sự kiện, ưu đãi | `content/blog.html` | Chưa rà |
| 53:36399 | Khám phá — Bài viết | `content/article.html` | Chưa rà |
| 53:31713 | Ưu đãi — Offer (full scroll) | `promotions/promotions.html` | Chưa rà |
| 53:31751 | Ưu đãi — Đổi điểm (full scroll) | `promotions/promotions.html` | Chưa rà |
| 53:31793 | Ưu đãi — Đổi điểm · sheet chọn số điểm | `promotions/promotions.html` | Chưa rà |
| 53:31865 | Ưu đãi — Đổi điểm · thành công | `promotions/promotions.html` | Chưa rà |
| 53:31920 | Ưu đãi — Chi tiết ưu đãi | `promotions/promotions.html` | Chưa rà |
| 53:31968 | Ví ưu đãi — Đang có | `promotions/wallet.html` | Chưa rà |
| 53:31996 | Ví ưu đãi — Đã dùng | `promotions/wallet.html` | Chưa rà |
| 53:32025 | Ví ưu đãi — Chi tiết voucher | `promotions/wallet.html` | Chưa rà |
| 53:33174 | Tôi — Cửa hàng | `stores/stores.html` | Chưa rà |
| 53:33226 | Tôi — Về chúng tôi (full scroll) | `support/about-us.html` | Chưa rà |
| 53:33271 | Tôi — Trợ giúp &amp; liên hệ (full scroll) | `support/help-contact.html` | Chưa rà |
| 53:33310 | Tôi — Gửi phản hồi (full scroll) | `support/feedback.html` | Chưa rà |
| 53:36268 | Tôi — Gửi phản hồi: chọn loại vấn đề (sheet) | `support/feedback.html` | Chưa rà |
| 53:33344 | Tôi — Điều khoản &amp; chính sách | `support/terms.html` | Chưa rà |

## Cần chốt (Figma ↔ SRS mâu thuẫn — app chưa tự chọn)

1. **Số chi nhánh:** Figma ghi "COSMO8 hiện có 1 cửa hàng" (COSMO8 Ba Tháng Hai); SRS F12 ghi 10 chi nhánh. App đang giữ dữ liệu nhiều chi nhánh.
2. **Tab Lịch sử đơn hàng:** Figma 3 tab Đang xử lý · Hoàn tất · Đổi/trả; SRS BR-ORD-01 (chốt 14/12): lọc theo loại đơn, Café 3 tab Đang xử lý · Hoàn thành · Đã hủy, Mỹ phẩm 4 tab (thêm Đổi/trả). App đang theo Figma.
3. **Mã đơn trên Lịch sử đơn (Figma 53:32277):** Figma dùng mẫu cũ `#CF0312-0421`; SRS BR-ORD-03 dùng `C8C-YYMMDD-NNNN`. App theo SRS.
4. **Ví điện tử:** Figma 53:40659/31487 ghi "Ví điện tử (MoMo, ZaloPay…)"; SRS BR-PAY-01 chỉ có MoMo (không ZaloPay). App ghi "Ví điện tử MoMo".
5. **Dữ liệu mẫu:** Figma dùng chi nhánh "COSMO8 Ba Tháng Hai", app dùng dữ liệu chi nhánh hiện có (Nguyễn Huệ…) — theo mục 1.
6. **Tab "Bán chạy" (Figma 53:30709):** SRS chưa định nghĩa tiêu chí món bán chạy. App tạm gắn cờ cho Collagen Inner-B, Oolong Jeju, Pink Crush (GIẢ ĐỊNH).
7. **Hoá đơn VAT (Figma 53:35572):** Figma đánh dấu * cả 4 ô; SRS BR-PAY-11 chỉ bắt buộc Mã số thuế và Email. App theo SRS (Tên, Địa chỉ không bắt buộc).
8. **Thời gian hoàn tiền (Figma 53:35070):** Figma ghi "hoàn trong 1–3 ngày làm việc"; SRS BR-PAY-12 không cam kết ngày tiền về. App ghi "sẽ được hoàn về phương thức đã thanh toán".
9. **Màn chọn cửa hàng (Figma 53:30671):** Figma có lại 2 nút Đặt & lấy ngay / Hẹn giờ lấy; app giữ theo Figma.
10. **Chi tiết sản phẩm:** Figma 53:29703 (1 dòng tóm tắt phân loại mở sheet) khác 53:29831 (chip phân loại + ô màu ngay trên trang). App theo 29831.
