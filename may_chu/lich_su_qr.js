"use strict";

const express = require("express");
const mongoose = require("mongoose");
const LichSuQR = require("../cau_truc_du_lieu/LichSuQR");
const TaiKhoan = require("../cau_truc_du_lieu/TaiKhoan");

const router = express.Router();

// Kiểm tra đăng nhập ở phía máy chủ
async function yeuCauDangNhap(req, res, next) {
    try {
        const userId = req.session?.userId;

        if (!userId || !mongoose.isValidObjectId(userId)) {
            return res.status(401).json({
                thanhCong: false,
                message: "Vui lòng đăng nhập để sử dụng lịch sử QR."
            });
        }

        const taiKhoan = await TaiKhoan.findById(userId).select("_id");

        if (!taiKhoan) {
            return res.status(401).json({
                thanhCong: false,
                message: "Tài khoản không còn tồn tại."
            });
        }

        req.userId = taiKhoan._id;
        next();
    } catch (error) {
        next(error);
    }
}

// Lấy lịch sử QR của tài khoản đang đăng nhập
router.get("/", yeuCauDangNhap, async (req, res) => {
    try {
        const danhSach = await LichSuQR.find({
            tai_khoan_id: req.userId
        })
            .sort({ createdAt: -1 })
            .limit(500)
            .lean();

        return res.json({
            thanhCong: true,
            danhSach
        });
    } catch (error) {
        console.error("Lỗi lấy lịch sử QR:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể tải lịch sử QR."
        });
    }
});

// Lấy một mã QR thuộc lịch sử của tài khoản đang đăng nhập
router.get("/:id", yeuCauDangNhap, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                thanhCong: false,
                message: "ID lịch sử QR không hợp lệ."
            });
        }

        const maQR = await LichSuQR.findOne({
            _id: req.params.id,
            tai_khoan_id: req.userId
        }).lean();

        if (!maQR) {
            return res.status(404).json({
                thanhCong: false,
                message: "Không tìm thấy mã QR trong lịch sử của bạn."
            });
        }

        return res.json({
            thanhCong: true,
            duLieu: maQR
        });
    } catch (error) {
        console.error("Lỗi lấy mã QR trong lịch sử:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể tải mã QR cần chỉnh sửa."
        });
    }
});

// Lưu một mã QR vào lịch sử
router.post("/", yeuCauDangNhap, async (req, res) => {
    try {
        const {
            ten_ma_qr,
            loai_ma_qr,
            noi_dung,
            du_lieu_qr,
            du_lieu_goc_qr,
            ma_theo_doi,
            mau_qr,
            mau_nen,
            svg_qr,
            thiet_lap_trang_tri
        } = req.body;

        if (
            typeof loai_ma_qr !== "string" ||
            !loai_ma_qr.trim() ||
            typeof noi_dung !== "string" ||
            !noi_dung.trim()
        ) {
            return res.status(400).json({
                thanhCong: false,
                message: "Loại mã QR và nội dung không được để trống."
            });
        }

        if (
            Buffer.byteLength(noi_dung, "utf8") > 1024 * 1024 ||
            (typeof du_lieu_qr === "string" &&
                Buffer.byteLength(du_lieu_qr, "utf8") > 1024 * 1024) ||
            (typeof du_lieu_goc_qr === "string" &&
                Buffer.byteLength(du_lieu_goc_qr, "utf8") > 1024 * 1024)
        ) {
            return res.status(413).json({
                thanhCong: false,
                message: "Dữ liệu QR vượt quá giới hạn 1 MB."
            });
        }

        if (
            ma_theo_doi !== undefined &&
            (typeof ma_theo_doi !== "string" ||
                !/^[a-f0-9]{32}$/i.test(ma_theo_doi))
        ) {
            return res.status(400).json({
                thanhCong: false,
                message: "Mã theo dõi QR không hợp lệ."
            });
        }

        if (
            thiet_lap_trang_tri !== undefined &&
            (!thiet_lap_trang_tri ||
                typeof thiet_lap_trang_tri !== "object" ||
                Array.isArray(thiet_lap_trang_tri) ||
                Buffer.byteLength(
                    JSON.stringify(thiet_lap_trang_tri),
                    "utf8"
                ) > 64 * 1024)
        ) {
            return res.status(400).json({
                thanhCong: false,
                message: "Thiết lập trang trí QR không hợp lệ."
            });
        }

        const maQR = await LichSuQR.create({
            tai_khoan_id: req.userId,
            ma_theo_doi,
            du_lieu_goc_qr:
                typeof du_lieu_goc_qr === "string" ? du_lieu_goc_qr : "",
            ten_ma_qr:
                typeof ten_ma_qr === "string" && ten_ma_qr.trim()
                    ? ten_ma_qr.trim().slice(0, 200)
                    : "Mã QR chưa đặt tên",
            loai_ma_qr: loai_ma_qr.trim(),
            noi_dung,
            du_lieu_qr:
                typeof du_lieu_qr === "string" ? du_lieu_qr : "",
            mau_qr:
                typeof mau_qr === "string" ? mau_qr : "#000000",

            mau_nen:
                 typeof mau_nen === "string" ? mau_nen : "#ffffff",
            thiet_lap_trang_tri:
                thiet_lap_trang_tri || undefined,

            svg_qr:
                 typeof svg_qr === "string" &&
                    Buffer.byteLength(svg_qr, "utf8") <= 512 * 1024
                   ? svg_qr
                   : ""
        });

        console.log("SVG nhận từ frontend:", typeof svg_qr, svg_qr?.length);
        console.log("SVG lưu trong MongoDB:", typeof maQR.svg_qr, maQR.svg_qr?.length);

        return res.status(201).json({
            thanhCong: true,
            message: "Đã lưu lịch sử QR.",
            duLieu: maQR
        });
    } catch (error) {
        console.error("Lỗi lưu lịch sử QR:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể lưu lịch sử QR."
        });
    }
});

// Xóa một mã QR khỏi lịch sử
router.delete("/:id", yeuCauDangNhap, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                thanhCong: false,
                message: "ID lịch sử QR không hợp lệ."
            });
        }

        const ketQua = await LichSuQR.findOneAndDelete({
            _id: req.params.id,
            tai_khoan_id: req.userId
        });

        if (!ketQua) {
            return res.status(404).json({
                thanhCong: false,
                message: "Không tìm thấy mã QR trong lịch sử của bạn."
            });
        }

        return res.json({
            thanhCong: true,
            message: "Đã xóa mã QR khỏi lịch sử."
        });
    } catch (error) {
        console.error("Lỗi xóa lịch sử QR:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể xóa mã QR."
        });
    }
});



/* SỬA TÊN MÃ QR TRONG LỊCH SỬ */
router.patch("/:id/ten", yeuCauDangNhap, async (req, res) => {
    try {
        const { id } = req.params;
        const tenMoi = String(req.body.ten_ma_qr || "").trim();

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                thanhCong: false,
                message: "Mã QR không hợp lệ."
            });
        }

        if (!tenMoi) {
            return res.status(400).json({
                thanhCong: false,
                message: "Vui lòng nhập tên mã QR."
            });
        }

        if (tenMoi.length > 200) {
            return res.status(400).json({
                thanhCong: false,
                message: "Tên mã QR không được vượt quá 200 ký tự."
            });
        }

        const maQR = await LichSuQR.findOneAndUpdate(
            {
                _id: id,
                tai_khoan_id: req.userId
            },
            {
                $set: { ten_ma_qr: tenMoi }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!maQR) {
            return res.status(404).json({
                thanhCong: false,
                message: "Không tìm thấy mã QR trong lịch sử của bạn."
            });
        }

        return res.json({
            thanhCong: true,
            message: "Đã cập nhật tên mã QR.",
            duLieu: maQR
        });
    } catch (error) {
        console.error("Lỗi sửa tên mã QR:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể sửa tên mã QR lúc này."
        });
    }
});

router.patch("/:id/trang-tri", yeuCauDangNhap, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            ten_ma_qr,
            loai_ma_qr,
            noi_dung,
            du_lieu_qr,
            du_lieu_goc_qr,
            ma_theo_doi,
            mau_qr,
            mau_nen,
            svg_qr,
            thiet_lap_trang_tri
        } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                thanhCong: false,
                message: "Mã QR không hợp lệ."
            });
        }

        if (typeof svg_qr !== "string" || !svg_qr.trim()) {
            return res.status(400).json({
                thanhCong: false,
                message: "Dữ liệu hình QR không hợp lệ."
            });
        }

        if (Buffer.byteLength(svg_qr, "utf8") > 512 * 1024) {
            return res.status(413).json({
                thanhCong: false,
                message: "Dữ liệu hình QR vượt quá giới hạn 512 KB."
            });
        }

        const capNhat = { svg_qr };

        if (typeof ten_ma_qr === "string" && ten_ma_qr.trim()) {
            if (ten_ma_qr.trim().length > 200) {
                return res.status(400).json({
                    thanhCong: false,
                    message: "Tên mã QR không được vượt quá 200 ký tự."
                });
            }
            capNhat.ten_ma_qr = ten_ma_qr.trim();
        }

        if (typeof mau_qr === "string") capNhat.mau_qr = mau_qr;
        if (typeof mau_nen === "string") capNhat.mau_nen = mau_nen;

        if (loai_ma_qr !== undefined) {
            if (
                typeof loai_ma_qr !== "string" ||
                !loai_ma_qr.trim() ||
                loai_ma_qr.trim().length > 50
            ) {
                return res.status(400).json({
                    thanhCong: false,
                    message: "Loại mã QR không hợp lệ."
                });
            }
            capNhat.loai_ma_qr = loai_ma_qr.trim();
        }

        if (noi_dung !== undefined) {
            if (typeof noi_dung !== "string" || !noi_dung.trim()) {
                return res.status(400).json({
                    thanhCong: false,
                    message: "Nội dung mã QR không được để trống."
                });
            }
            if (Buffer.byteLength(noi_dung, "utf8") > 1024 * 1024) {
                return res.status(413).json({
                    thanhCong: false,
                    message: "Nội dung QR vượt quá giới hạn 1 MB."
                });
            }
            capNhat.noi_dung = noi_dung;
        }

        for (const [field, value] of [
            ["du_lieu_qr", du_lieu_qr],
            ["du_lieu_goc_qr", du_lieu_goc_qr]
        ]) {
            if (value === undefined) continue;
            if (
                typeof value !== "string" ||
                Buffer.byteLength(value, "utf8") > 1024 * 1024
            ) {
                return res.status(400).json({
                    thanhCong: false,
                    message: "Dữ liệu QR không hợp lệ hoặc vượt quá 1 MB."
                });
            }
            capNhat[field] = value;
        }

        let xoaMaTheoDoi = false;
        if (ma_theo_doi === null) {
            xoaMaTheoDoi = true;
        } else if (ma_theo_doi !== undefined) {
            if (
                typeof ma_theo_doi !== "string" ||
                !/^[a-f0-9]{32}$/i.test(ma_theo_doi)
            ) {
                return res.status(400).json({
                    thanhCong: false,
                    message: "Mã theo dõi QR không hợp lệ."
                });
            }
            capNhat.ma_theo_doi = ma_theo_doi;
        }

        if (thiet_lap_trang_tri !== undefined) {
            if (
                !thiet_lap_trang_tri ||
                typeof thiet_lap_trang_tri !== "object" ||
                Array.isArray(thiet_lap_trang_tri) ||
                Buffer.byteLength(
                    JSON.stringify(thiet_lap_trang_tri),
                    "utf8"
                ) > 64 * 1024
            ) {
                return res.status(400).json({
                    thanhCong: false,
                    message: "Thiết lập trang trí QR không hợp lệ."
                });
            }
            capNhat.thiet_lap_trang_tri = thiet_lap_trang_tri;
        }

        const capNhatThaoTac = { $set: capNhat };
        if (xoaMaTheoDoi) {
            capNhatThaoTac.$unset = { ma_theo_doi: "" };
        }

        const maQR = await LichSuQR.findOneAndUpdate(
            {
                _id: id,
                tai_khoan_id: req.userId
            },
            capNhatThaoTac,
            {
                new: true,
                runValidators: true
            }
        );

        if (!maQR) {
            return res.status(404).json({
                thanhCong: false,
                message: "Không tìm thấy mã QR trong lịch sử của bạn."
            });
        }

        return res.json({
            thanhCong: true,
            message: "Đã cập nhật mã QR trong lịch sử.",
            duLieu: maQR
        });
    } catch (error) {
        console.error("Lỗi cập nhật mã QR trong lịch sử:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể cập nhật mã QR trong lịch sử."
        });
    }
});



// Xóa nhiều mã QR đã chọn
router.delete("/", yeuCauDangNhap, async (req, res) => {
    try {
        const { ids } = req.body;

        if (
            !Array.isArray(ids) ||
            ids.length === 0 ||
            ids.length > 500 ||
            !ids.every(id => mongoose.isValidObjectId(id))
        ) {
            return res.status(400).json({
                thanhCong: false,
                message: "Danh sách ID cần xóa không hợp lệ."
            });
        }

        const ketQua = await LichSuQR.deleteMany({
            _id: { $in: ids },
            tai_khoan_id: req.userId
        });

        return res.json({
            thanhCong: true,
            message: `Đã xóa ${ketQua.deletedCount} mã QR.`,
            soLuongDaXoa: ketQua.deletedCount
        });
    } catch (error) {
        console.error("Lỗi xóa nhiều mã QR:", error);

        return res.status(500).json({
            thanhCong: false,
            message: "Không thể xóa các mã QR đã chọn."
        });
    }
});

module.exports = router;