# Sổ Địa Điểm

Gom các địa điểm đã lưu trên Google Maps vào một cuốn sổ trên điện thoại, xếp theo **Vùng › Quận › Khu**, chia theo **loại** (Việt / Hàn / Nhật, cà phê, kem, vui chơi…) và **mức giá tính từ thực đơn**. Mỗi quán có **ảnh món, không gian, thực đơn** và có thể xem **ảnh & đánh giá Google Maps**. Chỉ cần **đăng nhập Gmail** là đồng bộ giữa iPhone, máy tính, iPad…

Trang web tĩnh (`index.html` + `app.js`), không cần máy chủ: chạy được trên GitHub Pages.

## Tệp

| Tệp | Vai trò |
|---|---|
| `index.html` | Giao diện, theme pastel (Lemon Sorbet, Bunny Tail, Seafair Green, Changeling, Dried Lilac) |
| `app.js` | Toàn bộ logic: nhập Takeout, tách địa chỉ, thực đơn & mức giá, ảnh, đồng bộ Google |
| `config.js` | Client ID Google và khóa Places (tùy chọn) |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Cài lên màn hình chính iPhone, dùng được khi không có mạng |
| `dia-diem/index.html` | Chuyển link cũ `…/dia-diem/` về trang chính |

## Bật đăng nhập Gmail & đồng bộ (làm một lần)

1. Vào <https://console.cloud.google.com> → tạo dự án → **APIs & Services → Library** → bật **Google Drive API**.
2. **OAuth consent screen**: chọn *External*, điền tên ứng dụng, thêm Gmail của bạn vào **Test users**. Phạm vi quyền chỉ cần `drive.appdata` (thư mục ẩn riêng của ứng dụng, không đọc được tệp khác trong Drive).
3. **Credentials → Create credentials → OAuth client ID → Web application**:
   - *Authorized JavaScript origins*: `https://<tên-github>.github.io`
   - *Authorized redirect URIs*: địa chỉ đầy đủ của trang, ví dụ `https://<tên-github>.github.io/uyendayy/`
4. Chép Client ID (đuôi `.apps.googleusercontent.com`) vào `config.js`:
   ```js
   window.SDD_CONFIG = { googleClientId: "123-abc.apps.googleusercontent.com", placesApiKey: "" };
   ```
   Hoặc dán vào **Cài đặt → Nâng cao** trên từng máy.

Cách đồng bộ: sổ được lưu thành `sodiadiem.json`, mỗi ảnh là `pic-<id>.jpg` trong thư mục ẩn của ứng dụng trên Google Drive. Ứng dụng tự đồng bộ vài giây sau mỗi thay đổi, khi mở ứng dụng, khi có mạng lại, hoặc khi bạn kéo trang xuống. Nếu sửa trên hai máy cùng lúc, bản sửa sau cùng của từng quán được giữ lại, và quán đã xóa sẽ bị xóa trên mọi máy.

Phiên đăng nhập Google hết hạn sau khoảng 1 giờ. Khi mở lại, ứng dụng tự gia hạn: màn hình chớp qua trang Google trong giây lát rồi quay về.

## Ảnh & đánh giá Google Maps (tùy chọn)

Nếu không có khóa, mỗi quán có nút **“Xem ảnh món, không gian & đánh giá”** để mở quán đó trong Google Maps.

Muốn xem ngay trong sổ: bật **Places API (New)** trong cùng dự án → tạo **API key** → giới hạn *HTTP referrers* về `https://<tên-github>.github.io/*` và chỉ cho phép Places API → điền vào `placesApiKey`. Google tính phí theo lượt gọi, nhưng có hạn mức miễn phí mỗi tháng. Ứng dụng chỉ lưu mã quán (place ID); ảnh và đánh giá được tải trực tiếp mỗi lần xem, đúng điều khoản của Google.

## Cài lên iPhone

Mở trang bằng **Safari** → **Chia sẻ** → **Thêm vào MH chính**. Mở ứng dụng rồi đăng nhập Google một lần là có lại toàn bộ sổ.

Thao tác một tay:
- Thanh dưới: Quay ra · Tìm · **＋** · Chọn · Cài đặt.
- Vuốt từ mép trái để quay ra (ngoài Safari).
- Giữ lâu một quán để chọn nhiều quán.
- Vuốt tấm chi tiết xuống để đóng.
- Ở màn xem ảnh: vuốt trái/phải để chuyển ảnh, vuốt xuống để đóng.
- Kéo danh sách xuống từ đầu trang để đồng bộ.

## Nhập dữ liệu từ Google Maps

<https://takeout.google.com> → chỉ chọn **Saved / Maps (your places)** → tải tệp `.zip` → bấm **＋ → Nhập từ Google Takeout** và chọn tệp. Trang tự tách vùng / quận / khu, đoán loại quán từ tên, lấy món kèm giá từ ghi chú.
