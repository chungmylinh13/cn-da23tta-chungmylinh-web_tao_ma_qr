
"use strict";

const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const router = express.Router();

// Thư mục lưu ảnh
const thuMucAnh = path.join(
    __dirname,
    "..",
    "uploads",
    "qr-images"
);

fs.mkdirSync(thuMucAnh, { recursive: true });

// Các định dạng ảnh được chấp nhận
const cacLoaiAnh = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif"
};

// Model lưu thông tin ảnh vào MongoDB
const HinhAnhQR = mongoose.models.HinhAnhQR ||
    mongoose.model(
        "HinhAnhQR",
        new mongoose.Schema(
            {
                tenFile: {
                    type: String,
                    required: true
                },
                url: {
                    type: String,
                    required: true
                },
                ngayTao: {
                    type: Date,
                    default: Date.now
                }
            },
            {
                collection: "qr_hinh_anh"
            }
        )
    );

// Model lưu bộ sưu tập ảnh để QR có một đường dẫn cố định.
const BoSuuTapHinhAnhQR = mongoose.models.BoSuuTapHinhAnhQR ||
    mongoose.model(
        "BoSuuTapHinhAnhQR",
        new mongoose.Schema(
            {
                danhSachURL: {
                    type: [String],
                    required: true,
                    validate: {
                        validator: (value) =>
                            Array.isArray(value) && value.length >= 1 && value.length <= 30,
                        message: "Bộ sưu tập phải có từ 1 đến 30 ảnh."
                    }
                },
                ngayTao: {
                    type: Date,
                    default: Date.now
                }
            },
            {
                collection: "qr_bo_suu_tap_anh"
            }
        )
    );

// Tạo đường dẫn xem bộ sưu tập ảnh. Giữ nguyên API tải từng ảnh cũ.
router.post("/bo-suu-tap", async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                thanhCong: false,
                maLoi: "MONGODB_DISCONNECTED",
                thongBao: "MongoDB chưa kết nối. Hãy kiểm tra máy chủ MongoDB rồi thử lại."
            });
        }

        const danhSachURL = req.body?.danhSachURL;
        if (!Array.isArray(danhSachURL) || danhSachURL.length < 1 || danhSachURL.length > 30) {
            return res.status(400).json({
                thanhCong: false,
                maLoi: "INVALID_IMAGE_LIST",
                thongBao: "Dữ liệu bộ sưu tập không hợp lệ. Vui lòng chọn từ 1 đến 30 ảnh."
            });
        }

        const baseUrl = (
            process.env.QR_PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`
        ).replace(/\/+$/, "");

        const cacURLHopLe = danhSachURL.map((giaTri, index) => {
            if (typeof giaTri !== "string" || !giaTri.trim()) {
                throw new Error(`Đường dẫn ảnh thứ ${index + 1} không hợp lệ.`);
            }

            let diaChi;
            try {
                // Chấp nhận cả URL đầy đủ và đường dẫn tương đối do cùng máy chủ tạo ra.
                diaChi = new URL(giaTri.trim(), baseUrl);
            } catch {
                throw new Error(`Đường dẫn ảnh thứ ${index + 1} không hợp lệ.`);
            }

            if (
                !["http:", "https:"].includes(diaChi.protocol) ||
                diaChi.username || diaChi.password ||
                !diaChi.pathname.startsWith("/uploads/qr-images/") ||
                diaChi.pathname.includes("..")
            ) {
                throw new Error(`Ảnh thứ ${index + 1} không phải tệp đã tải lên CML-QR.`);
            }

            return diaChi.href;
        });

        // Loại bỏ URL trùng lặp nhưng vẫn giữ nguyên thứ tự trình chiếu.
        const danhSachKhongTrung = [...new Set(cacURLHopLe)];
        if (!danhSachKhongTrung.length) {
            return res.status(400).json({
                thanhCong: false,
                maLoi: "EMPTY_IMAGE_LIST",
                thongBao: "Bộ sưu tập chưa có ảnh hợp lệ."
            });
        }

        const boSuuTap = await BoSuuTapHinhAnhQR.create({
            danhSachURL: danhSachKhongTrung
        });

        return res.status(201).json({
            thanhCong: true,
            thongBao: "Đã tạo bộ sưu tập ảnh.",
            id: boSuuTap._id,
            url: `${baseUrl}/xem-anh/${boSuuTap._id}`,
            soLuongAnh: danhSachKhongTrung.length
        });
    } catch (error) {
        console.error("Lỗi tạo bộ sưu tập ảnh:", error);
        return res.status(500).json({
            thanhCong: false,
            maLoi: "CREATE_IMAGE_COLLECTION_FAILED",
            thongBao: error.message || "Không thể tạo bộ sưu tập ảnh."
        });
    }
});

// Lấy danh sách ảnh của bộ sưu tập để trang trình chiếu hiển thị.
router.get("/bo-suu-tap/:maBoSuuTap", async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                thanhCong: false,
                thongBao: "Máy chủ dữ liệu hiện không khả dụng."
            });
        }

        if (!mongoose.isValidObjectId(req.params.maBoSuuTap)) {
            return res.status(400).json({
                thanhCong: false,
                thongBao: "Mã bộ sưu tập không hợp lệ."
            });
        }

        const boSuuTap = await BoSuuTapHinhAnhQR.findById(
            req.params.maBoSuuTap
        ).lean();

        if (!boSuuTap) {
            return res.status(404).json({
                thanhCong: false,
                thongBao: "Không tìm thấy bộ sưu tập ảnh."
            });
        }

        return res.json({
            thanhCong: true,
            danhSachURL: boSuuTap.danhSachURL,
            ngayTao: boSuuTap.ngayTao
        });
    } catch (error) {
        console.error("Lỗi lấy bộ sưu tập ảnh:", error);
        return res.status(500).json({
            thanhCong: false,
            thongBao: "Không thể tải bộ sưu tập ảnh."
        });
    }
});

// Cấu hình lưu file
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, thuMucAnh);
    },

    filename: (req, file, cb) => {
        const phanMoRong = cacLoaiAnh[file.mimetype];

        if (!phanMoRong) {
            return cb(
                new Error("Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.")
            );
        }

        const tenFile =
            crypto.randomBytes(16).toString("hex") + phanMoRong;

        cb(null, tenFile);
    }
});

// Giới hạn dung lượng 10 MB
const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (!cacLoaiAnh[file.mimetype]) {
            return cb(
                new Error("Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.")
            );
        }

        cb(null, true);
    }
});

// API tải ảnh và lưu thông tin vào MongoDB
router.post("/", (req, res) => {
    upload.single("hinhAnh")(req, res, async (err) => {
        if (err) {
            console.error("Lỗi tải ảnh:", err.message);

            const quaDungLuong =
                err instanceof multer.MulterError &&
                err.code === "LIMIT_FILE_SIZE";

            return res.status(quaDungLuong ? 413 : 400).json({
                thanhCong: false,
                thongBao: quaDungLuong
                    ? "Ảnh không được vượt quá 10 MB."
                    : err.message || "Không thể tải ảnh lên."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                thanhCong: false,
                thongBao: "Vui lòng chọn một ảnh."
            });
        }

        try {
            // Kiểm tra kết nối MongoDB
            if (mongoose.connection.readyState !== 1) {
                fs.unlink(req.file.path, () => {});

                return res.status(503).json({
                    thanhCong: false,
                    thongBao: "MongoDB chưa kết nối. Vui lòng thử lại."
                });
            }

            // Tạo URL ảnh công khai
            const baseUrl = (
                process.env.QR_PUBLIC_BASE_URL ||
                `${req.protocol}://${req.get("host")}`
            ).replace(/\/+$/, "");

            const url =
                `${baseUrl}/uploads/qr-images/` +
                encodeURIComponent(req.file.filename);

            // Lưu thông tin ảnh vào MongoDB
            const anhMoi = await HinhAnhQR.create({
                tenFile: req.file.filename,
                url: url
            });

            console.log("Đã tải ảnh:", req.file.filename);
            console.log("URL ảnh:", url);
            console.log("Đã lưu MongoDB, ID:", anhMoi._id);

            return res.status(201).json({
                thanhCong: true,
                thongBao: "Tải ảnh và lưu dữ liệu thành công.",
                id: anhMoi._id,
                url: anhMoi.url,
                tenFile: anhMoi.tenFile,
                ngayTao: anhMoi.ngayTao
            });
        } catch (error) {
            console.error("Lỗi lưu thông tin ảnh vào MongoDB:", error);

            // Xóa file nếu lưu dữ liệu thất bại
            fs.unlink(req.file.path, () => {});

            return res.status(500).json({
                thanhCong: false,
                thongBao: "Không thể lưu thông tin ảnh vào MongoDB."
            });
        }
    });
});

module.exports = router;
