
"use strict";

const express = require("express");
const crypto = require("crypto");
const VanBanQR = require("../cau_truc_du_lieu/VanBanQR");

const router = express.Router();

// Lưu văn bản vào MongoDB
router.post("/", async (req, res) => {
    try {
        const { noiDung } = req.body;

        if (typeof noiDung !== "string" || !noiDung.trim()) {
            return res.status(400).json({
                thanhCong: false,
                thongBao: "Vui lòng nhập nội dung văn bản."
            });
        }

        // Giới hạn văn bản tối đa 1 MB
        if (Buffer.byteLength(noiDung, "utf8") > 1024 * 1024) {
            return res.status(413).json({
                thanhCong: false,
                thongBao: "Văn bản vượt quá giới hạn 1 MB."
            });
        }

        // Tạo mã định danh ngẫu nhiên cho văn bản
        const maVanBan = crypto.randomBytes(16).toString("hex");

        await VanBanQR.create({
            maVanBan,
            noiDung
        });

        // Ưu tiên URL công khai được cấu hình sẵn.
        // Nếu không có, lấy URL từ yêu cầu hiện tại.
        const baseUrl = (
            process.env.QR_PUBLIC_BASE_URL ||
            `${req.protocol}://${req.get("host")}`
        ).replace(/\/+$/, "");

        return res.status(201).json({
            thanhCong: true,
            maVanBan,
            url: `${baseUrl}/van-ban/${maVanBan}`
        });
    } catch (err) {
        console.error("Lỗi lưu văn bản:", err);

        return res.status(500).json({
            thanhCong: false,
            thongBao: "Không thể lưu văn bản vào cơ sở dữ liệu."
        });
    }
});

// Lấy nội dung văn bản theo mã
router.get("/:maVanBan", async (req, res) => {
    try {
        const vanBan = await VanBanQR.findOne({
            maVanBan: req.params.maVanBan
        }).lean();

        if (!vanBan) {
            return res.status(404).json({
                thanhCong: false,
                thongBao: "Không tìm thấy văn bản."
            });
        }

        return res.json({
            thanhCong: true,
            noiDung: vanBan.noiDung,
            ngayTao: vanBan.ngayTao
        });
    } catch (err) {
        console.error("Lỗi lấy văn bản:", err);

        return res.status(500).json({
            thanhCong: false,
            thongBao: "Không thể lấy nội dung văn bản."
        });
    }
});

module.exports = router;
