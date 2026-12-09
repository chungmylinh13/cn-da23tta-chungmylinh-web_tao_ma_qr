# Hướng dẫn cài đặt và chạy CML-QR
 
Tài liệu này hướng dẫn cài đặt và chạy ứng dụng trên máy cục bộ (Windows, PowerShell). Phần tổng quan dự án xem tại [README.md](../README.md).
 
## Yêu cầu
 
- [Node.js](https://nodejs.org/) bản LTS (kèm npm)
- [MongoDB](https://www.mongodb.com/try/download/community) chạy tại `mongodb://127.0.0.1:27017`; ứng dụng dùng cơ sở dữ liệu `CNWEBQR` (tự tạo khi chạy)
- Kết nối Internet, vì các thư viện giao diện (Tailwind CSS, qrcode-generator, jsPDF, pdf.js, Font Awesome) được nạp từ CDN
 
## Cài đặt
 
Mở PowerShell tại thư mục gốc repository rồi chạy:
 
```powershell
Set-Location .\scr\web_tao_ma_qr
npm install
Copy-Item .env.example .env
```
 
Tạo giá trị bí mật cho phiên đăng nhập:
 
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
 
Mở file `.env`, dán kết quả vào `SESSION_SECRET`. Thiếu `SESSION_SECRET` thì máy chủ không khởi động. File `.env` đã được bỏ qua trong `.gitignore`, không đưa lên Git.
 
## Chạy ứng dụng
 
1. Khởi động dịch vụ MongoDB.
2. Từ thư mục `scr\web_tao_ma_qr`, chạy:
 
   ```powershell
   node server.js
   ```
 
3. Khi thấy thông báo kết nối MongoDB thành công, mở [http://localhost:3000](http://localhost:3000).
 
Các lần chạy sau chỉ cần khởi động MongoDB, vào thư mục `scr\web_tao_ma_qr` rồi chạy `node server.js`.
 
## Cấu hình `.env`
 
| Biến | Ý nghĩa |
|---|---|
| `PORT` | Cổng máy chủ, mặc định `3000` |
| `SESSION_SECRET` | Khóa phiên đăng nhập (bắt buộc) |
| `QR_PUBLIC_BASE_URL` | Địa chỉ công khai dùng trong liên kết của mã QR; để trống khi chỉ chạy localhost |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Cấu hình gửi email đặt lại mật khẩu (không bắt buộc) |
 
## Chạy qua ngrok (tùy chọn)
 
Dùng khi muốn quét mã QR từ điện thoại hoặc truy cập từ thiết bị khác. ngrok không nằm trong repository.
 
1. Cài [ngrok](https://ngrok.com/download), đăng ký tài khoản và chạy một lần: `ngrok config add-authtoken <token>`.
2. Giữ máy chủ đang chạy, mở terminal khác và chạy:
 
   ```powershell
   ngrok http 3000
   ```
 
   Nếu chưa thêm ngrok vào PATH, chạy `.\ngrok.exe http 3000` trong thư mục chứa file đó.
3. Sao chép địa chỉ `https://...` do ngrok cấp, đặt vào `QR_PUBLIC_BASE_URL` trong `.env`.
4. Khởi động lại `node server.js`.
 
Địa chỉ ngrok miễn phí thường đổi mỗi lần chạy lại: cập nhật `QR_PUBLIC_BASE_URL`, khởi động lại máy chủ và tạo lại các mã QR đã tạo với địa chỉ cũ. Khi quay lại chạy localhost, xóa giá trị này.
 
## Email đặt lại mật khẩu (tùy chọn)
 
Nếu không cấu hình SMTP, chức năng gửi email đặt lại mật khẩu không hoạt động; các chức năng khác vẫn chạy bình thường. Để thử email cục bộ bằng MailHog:
 
1. Tải [MailHog](https://github.com/mailhog/MailHog/releases) và chạy file thực thi (SMTP cổng `1025`, giao diện web cổng `8025`).
2. Trong `.env`, đặt:
 
   ```env
   SMTP_HOST=127.0.0.1
   SMTP_PORT=1025
   SMTP_SECURE=false
   SMTP_USER=
   SMTP_PASS=
   SMTP_FROM="CML-QR <no-reply@cmlqr.local>"
   ```
 
3. Khởi động lại `node server.js`.
4. Trên trang đăng nhập, chọn "Quên mật khẩu" và nhập email.
5. Mở [http://localhost:8025](http://localhost:8025) để xem thư và bấm vào liên kết đặt lại mật khẩu (dùng một lần, hết hạn sau 15 phút).
 
Email chỉ hiển thị trong MailHog, không gửi đến hộp thư thật.
 
## Xử lý lỗi thường gặp
 
| Hiện tượng | Cách xử lý |
|---|---|
| `Thiếu SESSION_SECRET trong file .env` | Tạo file `.env` từ `.env.example` và điền `SESSION_SECRET` |
| `Lỗi kết nối MongoDB` | Khởi động MongoDB rồi chạy lại máy chủ |
| Cổng 3000 đã được sử dụng | Đổi `PORT` trong `.env` hoặc đóng ứng dụng đang dùng cổng đó |
| Giao diện hiển thị lỗi, mất định dạng | Kiểm tra kết nối Internet (thư viện nạp từ CDN) |
| Điện thoại không mở được liên kết trong mã QR | Dùng ngrok và đặt `QR_PUBLIC_BASE_URL` như hướng dẫn ở trên |
 
