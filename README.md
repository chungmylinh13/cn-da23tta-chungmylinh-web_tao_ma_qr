# Trình tạo mã QR

Ứng dụng web tạo và tùy chỉnh mã QR theo nhiều loại nội dung. Dự án sử dụng Node.js, Express và MongoDB.

## Chức năng chính

- Tạo mã QR cho URL, văn bản, ảnh, PDF, Zalo, Wi-Fi, danh bạ, YouTube và Google Forms.
- Tùy chỉnh màu sắc, kiểu điểm, logo và khung; xuất mã QR theo các định dạng giao diện hỗ trợ.
- Tải ảnh/PDF lên máy chủ và tạo liên kết để quét mã QR xem nội dung.
- Lưu và quản lý lịch sử mã QR, đăng ký và đăng nhập tài khoản.
- Hỗ trợ liên kết theo dõi và lưu văn bản dài.

## Công nghệ sử dụng

- Node.js, Express
- MongoDB, Mongoose
- HTML, CSS, JavaScript

## Cấu trúc repository

```text
.
|-- cau_truc_du_lieu/    # Các model MongoDB
|-- giao_dien/           # Giao diện web, CSS và JavaScript phía trình duyệt
|-- may_chu/             # API và logic phía máy chủ
|-- setup/               # Hướng dẫn cài đặt và chạy
|-- progress-report/     # Báo cáo tiến độ hàng tuần
|-- thesis/              # Tài liệu đồ án
|   |-- abs/
|   |-- doc/
|   |-- html/
|   |-- pdf/
|   `-- refs/
|-- .env.example         # Mẫu biến môi trường; không chứa thông tin xác thực
|-- package.json
`-- server.js
```

## Cài đặt và chạy

Để chạy ứng dụng trên máy, cần Node.js và MongoDB đang chạy tại `mongodb://127.0.0.1:27017/CNWEBQR`. **Không cần ngrok hoặc MailHog để dùng các chức năng cơ bản trên localhost.**

1. Cài các dependency:

   ```powershell
   npm install
   ```

2. Tạo file cấu hình cục bộ từ mẫu:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Tạo một giá trị bí mật cho phiên đăng nhập:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Sao chép kết quả vào `SESSION_SECRET` trong `.env`. Không chia sẻ hoặc commit file `.env`.

4. Khởi động MongoDB, rồi chạy máy chủ:

   ```powershell
   node server.js
   ```

5. Mở [http://localhost:3000](http://localhost:3000).

Hướng dẫn cấu hình chi tiết có trong [setup/README.md](./setup/README.md). File [Cach chạy server.txt](<./Cach chạy server.txt>) và [huong_dan_chay_moi.docx](./huong_dan_chay_moi.docx) là tài liệu bổ sung.

## Công cụ tùy chọn

- **ngrok:** chỉ cần khi muốn đưa localhost ra Internet hoặc quét QR từ thiết bị khác. Cài ngrok riêng theo [hướng dẫn chính thức](https://ngrok.com/download); binary không nằm trong repository. Xem [setup/README.md](./setup/README.md) để cấu hình URL tunnel.
- **MailHog:** chỉ cần khi muốn kiểm thử email đặt lại mật khẩu cục bộ. Cài riêng; nếu không cấu hình SMTP thì chức năng gửi email đặt lại mật khẩu không hoạt động, các chức năng QR khác vẫn dùng được.

## Báo cáo và tài liệu đồ án

Thêm báo cáo hàng tuần vào `progress-report/` và tài liệu đồ án vào các thư mục tương ứng trong `thesis/`. Hiện repository chưa có file báo cáo tiến độ hoặc tài liệu thesis để đưa vào.

## Tác giả và liên hệ

- Tác giả: Chung Mỹ Linh
- Email: [110123023@st.tvu.edu.vn](mailto:110123023@st.tvu.edu.vn)
- Điện thoại: 0394680950
