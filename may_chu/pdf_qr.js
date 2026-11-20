
"use strict";

const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const router = express.Router();

const thuMucPDF = path.join(
    __dirname,
    "..",
    "uploads",
    "pdf"
);

fs.mkdirSync(thuMucPDF, { recursive: true });

// Model lưu thông tin PDF vào MongoDB
const PDFQR = mongoose.models.PDFQR ||
    mongoose.model(
        "PDFQR",
        new mongoose.Schema(
            {
                tenFile: {
                    type: String,
                    required: true
                },
                tenGoc: {
                    type: String,
                    required: true
                },
                url: {
                    type: String,
                    required: true
                },
                dungLuong: Number,
                ngayTao: {
                    type: Date,
                    default: Date.now
                }
            },
            {
                collection: "qr_pdf"
            }
        )
    );

// Lưu file với phần mở rộng .pdf
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, thuMucPDF);
    },

    filename: (req, file, cb) => {
        cb(
            null,
            crypto.randomBytes(16).toString("hex") + ".pdf"
        );
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 20 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype !== "application/pdf") {
            return cb(
                new Error("Vui lòng chọn file PDF hợp lệ.")
            );
        }

        cb(null, true);
    }
});

// Kiểm tra chữ ký PDF, không chỉ dựa vào phần mở rộng
function kiemTraPDF(filePath) {
    const fd = fs.openSync(filePath, "r");

    try {
        const buffer = Buffer.alloc(1024);
        const bytesRead = fs.readSync(fd, buffer, 0, 1024, 0);
        const noiDung = buffer.subarray(0, bytesRead).toString("latin1");

        return noiDung.startsWith("%PDF-");
    } finally {
        fs.closeSync(fd);
    }
}

// Tải xuống PDF bằng tên gốc đã lưu khi người dùng tải tệp lên.
router.get("/:tenFile/thong-tin", async (req, res) => {
    const tenFile = req.params.tenFile;
    if (!/^[a-f0-9]{32}\.pdf$/i.test(tenFile)) {
        return res.status(404).json({
            thanhCong: false,
            thongBao: "Không tìm thấy tài liệu PDF."
        });
    }

    try {
        const pdf = await PDFQR.findOne({ tenFile })
            .select("tenGoc")
            .lean();
        if (!pdf) {
            return res.status(404).json({
                thanhCong: false,
                thongBao: "Không tìm thấy thông tin tài liệu PDF."
            });
        }

        return res.json({
            thanhCong: true,
            tenGoc: pdf.tenGoc
        });
    } catch (error) {
        console.error("Lỗi lấy tên PDF:", error);
        return res.status(500).json({
            thanhCong: false,
            thongBao: "Không thể lấy tên tài liệu PDF."
        });
    }
});

router.get("/:tenFile/tai-ve", async (req, res) => {
    const tenFile = req.params.tenFile;
    if (!/^[a-f0-9]{32}\.pdf$/i.test(tenFile)) {
        return res.status(404).json({
            thanhCong: false,
            thongBao: "Không tìm thấy tài liệu PDF."
        });
    }

    try {
        const pdf = await PDFQR.findOne({ tenFile }).lean();
        if (!pdf) {
            return res.status(404).json({
                thanhCong: false,
                thongBao: "Không tìm thấy thông tin tài liệu PDF."
            });
        }

        const filePath = path.join(thuMucPDF, tenFile);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                thanhCong: false,
                thongBao: "Tệp PDF không còn trên máy chủ."
            });
        }

        return res.download(filePath, pdf.tenGoc, (error) => {
            if (!error) return;

            console.error("Lỗi gửi PDF để tải xuống:", error);
            if (!res.headersSent) {
                res.status(error.statusCode || 500).json({
                    thanhCong: false,
                    thongBao: "Không thể tải PDF xuống."
                });
            }
        });
    } catch (error) {
        console.error("Lỗi tìm PDF để tải xuống:", error);
        return res.status(500).json({
            thanhCong: false,
            thongBao: "Không thể tải PDF xuống."
        });
    }
});

// API tải PDF
router.post("/", (req, res) => {
    upload.single("pdfFile")(req, res, async (err) => {
        if (err) {
            const quaDungLuong =
                err instanceof multer.MulterError &&
                err.code === "LIMIT_FILE_SIZE";

            return res.status(quaDungLuong ? 413 : 400).json({
                thanhCong: false,
                thongBao: quaDungLuong
                    ? "File PDF không được vượt quá 20 MB."
                    : err.message || "Không thể tải PDF."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                thanhCong: false,
                thongBao: "Vui lòng chọn file PDF."
            });
        }

        try {
            // Xác minh nội dung file
            if (!kiemTraPDF(req.file.path)) {
                fs.unlink(req.file.path, () => {});

                return res.status(400).json({
                    thanhCong: false,
                    thongBao: "File không có cấu trúc PDF hợp lệ."
                });
            }

            if (mongoose.connection.readyState !== 1) {
                fs.unlink(req.file.path, () => {});

                return res.status(503).json({
                    thanhCong: false,
                    thongBao: "MongoDB chưa kết nối."
                });
            }

            const baseUrl = (
                 process.env.QR_PUBLIC_BASE_URL ||
                `${req.protocol}://${req.get("host")}`
                ).replace(/\/+$/, "");

            const url =
                `${baseUrl}/uploads/pdf/` +
                encodeURIComponent(req.file.filename);

            const tenGoc = path.basename(
                req.file.originalname
            );

            const duLieu = await PDFQR.create({
                tenFile: req.file.filename,
                tenGoc,
                url,
                dungLuong: req.file.size
            });

            console.log("Đã tải PDF:", tenGoc);
            console.log("URL PDF:", url);
            console.log("Đã lưu MongoDB:", duLieu._id);

            return res.status(201).json({
                thanhCong: true,
                thongBao: "Tải PDF thành công.",
                id: duLieu._id,
                tenFile: duLieu.tenFile,
                tenGoc: duLieu.tenGoc,
                url: duLieu.url,
                dungLuong: duLieu.dungLuong,
                ngayTao: duLieu.ngayTao
            });
        } catch (error) {
            console.error("Lỗi xử lý PDF:", error);

            fs.unlink(req.file.path, () => {});

            return res.status(500).json({
                thanhCong: false,
                thongBao: "Không thể lưu thông tin PDF."
            });
        }
    });
});

module.exports = router;
