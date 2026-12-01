# Cài đặt và chạy ứng dụng

## Yêu cầu

- Node.js
- MongoDB chạy cục bộ tại `mongodb://127.0.0.1:27017`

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

Mở một terminal để chạy máy chủ. Trong terminal khác, chạy ngrok:

```powershell
.\ngrok.exe http 3000
```

Nếu cần đặt URL công khai tường minh, đặt `QR_PUBLIC_BASE_URL` thành URL HTTPS hiện tại do ngrok cung cấp trước khi khởi động `node server.js`. Đừng dùng URL tunnel cũ; URL ngrok miễn phí có thể thay đổi. Một giá trị `QR_PUBLIC_BASE_URL` cố định sẽ được dùng cho liên kết tạo ra dù trình duyệt đang mở bằng localhost hay ngrok.

## Email đặt lại mật khẩu

SMTP là tùy chọn. Điền `SMTP_HOST`, `SMTP_PORT` và các biến SMTP liên quan trong `.env` nếu cần kiểm thử gửi email. Nếu chưa cấu hình SMTP, chức năng gửi email đặt lại mật khẩu sẽ không hoạt động.
