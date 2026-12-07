
"use strict";

const express = require("express");
const crypto = require("crypto");
const sanitizeHtml = require("sanitize-html");
const VanBanQR = require("../cau_truc_du_lieu/VanBanQR");

const router = express.Router();
const cauHinhLamSachHTML = {
    allowedTags: [
        "a", "b", "blockquote", "br", "code", "del", "div", "em",
        "h1", "h2", "h3", "h4", "h5", "h6", "i", "li", "ol",
        "p", "pre", "s", "span", "strong", "u", "ul"
    ],
    allowedAttributes: {
        a: ["href", "rel", "target"],
        "*": ["style"]
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedStyles: {
        "*": {
            color: [/^(#[\da-f]{3,8}|[a-z]{1,20}|rgba?\([\d\s.,%]+\))$/i],
            "background-color": [
                /^(#[\da-f]{3,8}|[a-z]{1,20}|rgba?\([\d\s.,%]+\))$/i
            ],
            "font-size": [/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i],
            "font-weight": [/^(?:normal|bold|[1-9]00)$/i],
            "font-style": [/^(?:normal|italic|oblique)$/i],
            "text-decoration": [
                /^(?:none|underline|line-through|underline line-through)$/i
            ],
            "font-family": [/^[\w\s,"'-]{1,80}$/],
            "line-height": [/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)?$/i],
            "list-style-type": [
                /^(?:disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman)$/i
            ],
            "text-align": [/^(?:left|right|center|justify)$/i]
        }
    },
    transformTags: {
        a: sanitizeHtml.simpleTransform("a", {
            rel: "noopener noreferrer",
            target: "_blank"
        })
    }
};

// Lưu văn bản vào MongoDB
router.post("/", async (req, res) => {
    try {
        const { noiDung, noiDungHTML = "" } = req.body;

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

        if (typeof noiDungHTML !== "string") {
            return res.status(400).json({
                thanhCong: false,
                thongBao: "Định dạng văn bản không hợp lệ."
            });
        }
        if (Buffer.byteLength(noiDungHTML, "utf8") > 1024 * 1024) {
            return res.status(413).json({
                thanhCong: false,
                thongBao: "Định dạng văn bản vượt quá giới hạn 1 MB."
            });
        }

        const htmlDaLamSach = sanitizeHtml(noiDungHTML, cauHinhLamSachHTML);
        // Tạo mã định danh ngẫu nhiên cho văn bản
        const maVanBan = crypto.randomBytes(16).toString("hex");

        await VanBanQR.create({
            maVanBan,
            noiDung,
            noiDungHTML: htmlDaLamSach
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
            noiDungHTML: vanBan.noiDungHTML || "",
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
