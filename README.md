# CML-QR – Ứng dụng web tạo mã QR
 
**Đồ án chuyên ngành:** Xây dựng ứng dụng Web tạo mã QR  
**Sinh viên:** Chung Mỹ Linh – MSSV 110123023 – Lớp DA23TTA  
**GVHD:** ThS. Lê Minh Tự  
**Đơn vị:** Khoa Công nghệ Thông tin, Trường Kỹ thuật và Công nghệ, Đại học Trà Vinh – Năm 2026
 
CML-QR là ứng dụng web cho phép tạo, tùy chỉnh, tải xuống và quản lý mã QR từ nhiều loại nội dung. Ứng dụng dùng Node.js, Express và MongoDB; giao diện viết bằng HTML, CSS (Tailwind CSS) và JavaScript thuần.
 
## Mục lục
 
- [Chức năng chính](#chức-năng-chính)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Cấu trúc repository](#cấu-trúc-repository)
- [Cài đặt và chạy](#cài-đặt-và-chạy)
- [Cấu hình `.env`](#cấu-hình-env)
- [Dùng ngrok và MailHog (tùy chọn)](#dùng-ngrok-và-mailhog-tùy-chọn)
- [Tác giả và liên hệ](#tác-giả-và-liên-hệ)
 
## Chức năng chính
 
**Tạo mã QR (không cần đăng nhập)**
 
- 9 loại mã QR: URL, văn bản, hình ảnh, PDF, Zalo, Wi-Fi, thông tin liên hệ (vCard), YouTube và Google Forms.
- Kiểm tra và chuẩn hóa dữ liệu đầu vào theo từng loại.
- Văn bản dài được lưu trên máy chủ, mã QR chứa đường dẫn đến nội dung.
- Tải ảnh (tối đa 10 MB/ảnh) hoặc PDF (tối đa 20 MB) lên máy chủ; mã QR chứa đường dẫn xem bộ sưu tập ảnh hoặc tài liệu PDF.
- Tùy chỉnh màu đơn hoặc gradient, hình dạng điểm và mắt QR, logo, khung và chữ trên khung.
- Xem trước trực tiếp và tải mã QR dưới dạng PNG, JPG, SVG hoặc PDF.
 
**Dành cho người dùng đã đăng nhập**
 
- Đăng ký, đăng nhập, đăng xuất; mật khẩu được băm bằng bcryptjs.
- Quản lý hồ sơ, đổi mật khẩu, xóa tài khoản, đặt lại mật khẩu qua email (liên kết dùng một lần, hết hạn sau 15 phút).
- Lưu và quản lý lịch sử mã QR: xem chi tiết, đổi tên, chỉnh sửa trang trí, tải xuống, xóa.
- Theo dõi lượt quét: ghi nhận số lượt truy cập và lần quét gần nhất của mỗi mã QR.
 
**Xem nội dung qua mã QR**
 
- Trang đọc văn bản dài, trang xem/tải PDF và trang xem bộ sưu tập hình ảnh.
 
## Công nghệ sử dụng
 
| Thành phần | Công nghệ |
|---|---|
| Giao diện | HTML5, CSS, Tailwind CSS, JavaScript (ES Modules) |
| Tạo và xuất mã QR | qrcode-generator, SVG, jsPDF, pdf.js |
| Máy chủ | Node.js, Express, Multer, express-session, connect-mongo |
| Cơ sở dữ liệu | MongoDB, Mongoose (cơ sở dữ liệu `CNWEBQR`) |
| Bảo mật và tiện ích | bcryptjs, sanitize-html, Nodemailer, dotenv |
 
> Các thư viện giao diện (Tailwind CSS, qrcode-generator, jsPDF, pdf.js, Font Awesome) được nạp từ CDN, nên máy chạy ứng dụng cần có kết nối Internet.
 
## Cấu trúc repository
 
```text
.
|-- setup/             # Hướng dẫn cài đặt, chạy ứng dụng
|-- scr/               # Mã nguồn
|   `-- web_tao_ma_qr/
|       |-- giao_dien/         # Giao diện: HTML, CSS, JavaScript
|       |-- may_chu/           # API Express
|       |-- cau_truc_du_lieu/  # Mongoose model
|       |-- uploads/           # PDF, ảnh tải lên (tự tạo, không commit)
|       `-- server.js
|-- progress-report/   # [bắt buộc] Báo cáo tiến độ hằng tuần
|-- thesis/            # [bắt buộc] Tài liệu đồ án (doc, pdf, html, abs, refs)
|-- README.md
`-- .gitignore
```
 
## Cài đặt và chạy
 
### Yêu cầu
 
- [Node.js](https://nodejs.org/) bản LTS (kèm npm)
- [MongoDB](https://www.mongodb.com/try/download/community) chạy tại `mongodb://127.0.0.1:27017` (ứng dụng dùng cơ sở dữ liệu `CNWEBQR`)
- Kết nối Internet (để nạp các thư viện giao diện từ CDN)
 
### Các bước
 
1. Vào thư mục ứng dụng và cài thư viện:
 
   ```powershell
   Set-Location .\scr\web_tao_ma_qr
   npm install
   ```
 
2. Tạo file `.env` trong thư mục này theo mẫu ở mục [Cấu hình `.env`](#cấu-hình-env).
 
3. Tạo một giá trị bí mật ngẫu nhiên cho phiên đăng nhập:
 
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
 
   Dán kết quả vào `SESSION_SECRET` trong `.env`.
 
4. Khởi động MongoDB, sau đó chạy máy chủ:
 
   ```powershell
   node server.js
   ```
 
5. Mở trình duyệt và truy cập [http://localhost:3000](http://localhost:3000).
 
Hướng dẫn chi tiết hơn có trong [setup/README.md](./setup/README.md).
 
## Cấu hình `.env`
 
```env
# Cổng và phiên đăng nhập (SESSION_SECRET là bắt buộc)
PORT=3000
SESSION_SECRET=THAY_BANG_CHUOI_BI_MAT_NGAU_NHIEN
 
# Gửi email đặt lại mật khẩu (ví dụ MailHog chạy local)
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_FROM="CML-QR <no-reply@cmlqr.local>"
 
# Tùy chọn: địa chỉ công khai dùng để tạo đường dẫn trong mã QR
# (cần khi quét QR từ điện thoại hoặc thiết bị khác, ví dụ URL của ngrok)
# QR_PUBLIC_BASE_URL=https://ten-mien-cua-ban.example
```
 
## Dùng ngrok và MailHog (tùy chọn)
 
Hai công cụ này không nằm trong repository; cài riêng khi cần.
 
### MailHog – thử email đặt lại mật khẩu
 
1. Tải [MailHog](https://github.com/mailhog/MailHog/releases) và chạy file thực thi (cổng SMTP 1025, giao diện web 8025).
2. Giữ cấu hình `SMTP_*` như mẫu `.env` ở trên, rồi khởi động lại `node server.js`.
3. Trên trang đăng nhập, chọn "Quên mật khẩu" và nhập email.
4. Mở [http://localhost:8025](http://localhost:8025) để xem thư và bấm vào liên kết đặt lại mật khẩu.
 
Email chỉ hiển thị trong MailHog, không gửi đến hộp thư thật. Nếu không cấu hình SMTP, chức năng đặt lại mật khẩu không hoạt động, các chức năng khác vẫn dùng bình thường.
 
### ngrok – quét mã QR từ điện thoại
 
1. Cài [ngrok](https://ngrok.com/download), đăng ký tài khoản và chạy một lần: `ngrok config add-authtoken <token>`.
2. Giữ máy chủ chạy ở cổng 3000, mở terminal khác và chạy:
 
   ```powershell
   ngrok http 3000
   ```
 
3. Sao chép địa chỉ `https://...` do ngrok cấp, đặt vào `QR_PUBLIC_BASE_URL` trong `.env`.
4. Khởi động lại `node server.js`.
 
Từ lúc này, mã QR của ảnh, PDF, văn bản dài và liên kết theo dõi chứa địa chỉ ngrok nên điện thoại quét được.
 
> Với gói ngrok miễn phí, địa chỉ thường đổi mỗi lần chạy lại. Khi đổi địa chỉ, cần cập nhật `QR_PUBLIC_BASE_URL`, khởi động lại máy chủ và tạo lại các mã QR đã tạo với địa chỉ cũ.
 
## Tác giả và liên hệ
 
- **Tác giả:** Chung Mỹ Linh (MSSV 110123023, lớp DA23TTA)
- **Giảng viên hướng dẫn:** ThS. Lê Minh Tự
- **Email:** [110123023@st.tvu.edu.vn](mailto:110123023@st.tvu.edu.vn)
- **Điện thoại:** 0394680950
 
