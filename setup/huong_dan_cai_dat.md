# Hướng dẫn cài đặt

## Yêu cầu

- Node.js và npm
- MongoDB chạy cục bộ tại `mongodb://127.0.0.1:27017`

## Cài đặt

Mở PowerShell tại thư mục gốc repository rồi chạy:

```powershell
Set-Location .\scr\web_tao_ma_qr
npm install
Copy-Item .env.example .env
```

Tạo secret cho phiên đăng nhập:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Thay giá trị `SESSION_SECRET` trong file `.env` bằng chuỗi vừa tạo. Không đưa `.env` lên Git; file này đã được bỏ qua trong `.gitignore`.

Máy chủ cần MongoDB để lưu phiên đăng nhập, tài khoản, lịch sử QR và nội dung tải lên. Địa chỉ MongoDB hiện được cấu hình trong mã nguồn.

## Chạy ứng dụng

Từ thư mục `scr\web_tao_ma_qr`, chạy:

```powershell
node server.js
```

Mở `http://localhost:3000`.

## Cấu hình tùy chọn

- `PORT`: cổng chạy máy chủ; mặc định là `3000`.
- `QR_PUBLIC_BASE_URL`: địa chỉ công khai dùng trong liên kết QR; để trống khi chỉ chạy localhost.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: cấu hình gửi email đặt lại mật khẩu. SMTP không bắt buộc cho các chức năng khác.

## Chạy qua ngrok

Ngrok là công cụ tùy chọn, không nằm trong repository. Cài ngrok riêng theo [trang tải chính thức](https://ngrok.com/download), rồi mở terminal khác và chạy:

```powershell
ngrok http 3000
```

Đặt `QR_PUBLIC_BASE_URL` trong `.env` thành URL HTTPS hiện tại do ngrok cung cấp và khởi động lại máy chủ. URL ngrok miễn phí có thể thay đổi; khi quay lại chạy localhost, xóa giá trị này.

## Email đặt lại mật khẩu

SMTP là tùy chọn. Nếu không cấu hình SMTP, chức năng gửi email đặt lại mật khẩu sẽ không hoạt động; các chức năng khác vẫn chạy. Để thử email cục bộ, có thể cài MailHog riêng theo [trang dự án](https://github.com/mailhog/MailHog) và dùng cấu hình mẫu trong `.env.example`.
