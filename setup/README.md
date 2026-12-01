# Cài đặt và chạy ứng dụng

## Yêu cầu

- Node.js
- MongoDB chạy cục bộ tại `mongodb://127.0.0.1:27017`

Không cần cài ngrok hoặc MailHog để chạy ứng dụng trên localhost. Đây là các công cụ tùy chọn cho truy cập công khai và kiểm thử email.

## Thiết lập

Từ thư mục gốc của repository, cài dependency và tạo cấu hình môi trường:

```powershell
npm install
Copy-Item .env.example .env
```

Tạo secret cho phiên đăng nhập bằng Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Đặt kết quả vào `SESSION_SECRET` trong `.env`. Không commit `.env`; repository đã bỏ qua file này bằng `.gitignore`.

Máy chủ cần MongoDB để lưu phiên đăng nhập, tài khoản, lịch sử QR và nội dung tải lên. Địa chỉ database hiện được khai báo trong `server.js` và các model.

## Chạy localhost

Khởi động dịch vụ MongoDB, sau đó chạy:

```powershell
node server.js
```

Mở `http://localhost:3000`. Để các liên kết tuyệt đối được tạo theo localhost, hãy để `QR_PUBLIC_BASE_URL` trống hoặc xóa biến này trước khi chạy máy chủ.

## Chạy qua ngrok

Ngrok không được lưu trong repository. Cài ngrok riêng theo [trang tải chính thức](https://ngrok.com/download) và hoàn thành các bước thiết lập tài khoản nếu được yêu cầu.

Mở một terminal để chạy máy chủ. Trong terminal khác, chạy ngrok nếu đã thêm vào PATH:

```powershell
ngrok http 3000
```

Nếu chạy từ thư mục vừa tải ngrok về thay vì thêm vào PATH, dùng `.\ngrok.exe http 3000` tại thư mục chứa file đó.

Đặt `QR_PUBLIC_BASE_URL` trong `.env` thành URL HTTPS hiện tại do ngrok cung cấp, rồi khởi động lại máy chủ. Đừng dùng URL tunnel cũ; URL ngrok miễn phí có thể thay đổi. Một giá trị cố định sẽ được dùng cho liên kết tạo ra dù trình duyệt đang mở bằng localhost hay ngrok. Khi quay lại dùng localhost, xóa giá trị này và khởi động lại máy chủ.

## Email đặt lại mật khẩu

SMTP là tùy chọn. Nếu không cấu hình SMTP, chức năng gửi email đặt lại mật khẩu sẽ không hoạt động; các chức năng khác vẫn chạy.

Để kiểm thử email cục bộ, cài MailHog riêng theo [trang dự án](https://github.com/mailhog/MailHog) và khởi động MailHog. Thiết lập trong `.env`:

```env
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

MailHog nhận email thử nghiệm qua SMTP cục bộ, thường tại cổng `1025`; mở giao diện hộp thư tại `http://localhost:8025`. Email được giữ trong hộp thư thử nghiệm, không gửi tới người nhận thật.
