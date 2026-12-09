
"use strict";

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const mongoose = require("mongoose");

const session = require("express-session");
const { MongoStore } = require("connect-mongo");

const authRoutes = require("./may_chu/xac_thuc");
const vanBanQRRoutes = require("./may_chu/van_ban_qr");
const hinhAnhQRRoutes = require("./may_chu/hinh_anh_qr");
console.log("BACKEND FILE:", __filename);
console.log("IMAGE ROUTE FILE:", require.resolve("./may_chu/hinh_anh_qr"));
const pdfQRRoutes = require("./may_chu/pdf_qr");
const lichSuQRRoutes = require("./may_chu/lich_su_qr");
const theoDoiQRRoutes = require("./may_chu/theo_doi_qr");

const app = express();
const PORT = process.env.PORT || 3000;

// Tin cậy proxy khi sử dụng ngrok
app.set("trust proxy", 1);

// Đọc dữ liệu gửi lên
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

// Quản lý phiên đăng nhập bằng MongoDB
if (!process.env.SESSION_SECRET) {
    throw new Error("Thiếu SESSION_SECRET trong file .env");
}

app.use(session({
    name: "cmlqr.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    store: MongoStore.create({
        mongoUrl: "mongodb://127.0.0.1:27017/CNWEBQR",
        collectionName: "phien_dang_nhap",
        ttl: 60 * 60 * 24
    }),

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use("/q", theoDoiQRRoutes);

// Phục vụ HTML, CSS, JavaScript
app.use(express.static(path.join(__dirname, "giao_dien")));

// Phục vụ ảnh đã tải lên
app.use(
    "/uploads/qr-images",
    express.static(path.join(__dirname, "uploads", "qr-images"))
);

// Phục vụ PDF trực tiếp trong trình duyệt
app.use(
    "/uploads/pdf",
    express.static(path.join(__dirname, "uploads", "pdf"), {
        setHeaders: (res) => {
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", "inline");
            res.setHeader("X-Content-Type-Options", "nosniff");
        }
    })
);

// Khai báo API
app.use("/api/lich-su-qr", lichSuQRRoutes);
app.use("/api/pdf-qr", pdfQRRoutes);
app.use("/api/van-ban-qr", vanBanQRRoutes);
app.use("/api/hinh-anh-qr", hinhAnhQRRoutes);
console.log("IMAGE ROUTES:");
console.log(
    hinhAnhQRRoutes.stack.map((route) => ({
        path: route.route?.path,
        methods: Object.keys(route.route?.methods || {})
    }))
);
app.use("/api", authRoutes);

// Trang chủ
app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "giao_dien", "trang_chu.html")
    );
});

// Trang đăng nhập
app.get("/dang_nhap.html", (req, res) => {
    res.sendFile(
        path.join(__dirname, "giao_dien", "dang_nhap.html")
    );
});

// Trang đăng ký
app.get("/dang_ky.html", (req, res) => {
    res.sendFile(
        path.join(__dirname, "giao_dien", "dang_ky.html")
    );
});

// Trang đọc văn bản
app.get("/van-ban/:maVanBan", (req, res) => {
    res.sendFile(
        path.join(__dirname, "giao_dien", "doc_van_ban.html")
    );
});

// Trang xem PDF của CML-QR
app.get("/xem-pdf", (req, res) => {
    res.sendFile(
        path.join(__dirname, "giao_dien", "doc_van_ban.html")
    );
});

app.get("/xem-anh/:maBoSuuTap", (req, res) => {
    res.sendFile(
        path.join(__dirname, "giao_dien", "xem_anh_qr.html")
    );
});

app.use((error, req, res, next) => {
    if (error?.type === "entity.too.large") {
        return res.status(413).json({
            thanhCong: false,
            message: "Dữ liệu gửi lên vượt quá giới hạn 5 MB."
        });
    }

    next(error);
});

// Khởi động máy chủ sau khi kết nối MongoDB
async function khoiDongMayChu() {
    try {
        await mongoose.connect(
            "mongodb://127.0.0.1:27017/CNWEBQR"
        );

        console.log("Kết nối thành công đến MongoDB: CNWEBQR");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server đang chạy tại http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error("Lỗi kết nối MongoDB:", err);
        process.exit(1);
    }
}

khoiDongMayChu();
