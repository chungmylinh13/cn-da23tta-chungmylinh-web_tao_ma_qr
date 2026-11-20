const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const router = express.Router();

const TaiKhoan = require('../cau_truc_du_lieu/TaiKhoan');
const LichSuQR = require('../cau_truc_du_lieu/LichSuQR');

function chuanHoaSoDienThoaiVietNam(value) {
    const phone = String(value || '')
        .trim()
        .replace(/[\s().-]/g, '');

    if (!phone) return '';

    let soQuocNoi = phone;
    if (phone.startsWith('+84')) {
        soQuocNoi = '0' + phone.slice(3);
    } else if (phone.startsWith('84')) {
        soQuocNoi = '0' + phone.slice(2);
    }

    return /^0[2-9]\d{8}$/.test(soQuocNoi) ? soQuocNoi : null;
}

// Kiểm tra phiên đăng nhập ở phía máy chủ
async function yeuCauDangNhap(req, res, next) {
    try {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({
                thanhCong: false,
                message: 'Vui lòng đăng nhập để tiếp tục.'
            });
        }

        const taiKhoan = await TaiKhoan.findById(req.session.userId);

        if (!taiKhoan) {
            req.session.destroy(() => {});
            return res.status(401).json({
                thanhCong: false,
                message: 'Tài khoản không còn tồn tại.'
            });
        }

        req.taiKhoan = taiKhoan;
        next();
    } catch (error) {
        next(error);
    }
}

// Đăng ký
router.post('/dang-ky', async (req, res) => {
    try {
        let { email, mat_khau, ho_ten = '', so_dien_thoai = '' } = req.body;

        email = String(email || '').trim().toLowerCase();
        mat_khau = String(mat_khau || '');
        ho_ten = String(ho_ten || '').trim();
        so_dien_thoai = String(so_dien_thoai || '').trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: 'Địa chỉ email không hợp lệ.'
            });
        }

        if (mat_khau.length < 8) {
            return res.status(400).json({
                message: 'Mật khẩu phải có ít nhất 8 ký tự.'
            });
        }

        if (mat_khau.length > 72) {
            return res.status(400).json({
                message: 'Mật khẩu quá dài.'
            });
        }

        const daTonTai = await TaiKhoan.findOne({ email });

        if (daTonTai) {
            return res.status(409).json({
                message: 'Email này đã được đăng ký!'
            });
        }

        const matKhauBam = await bcrypt.hash(mat_khau, 12);

        await TaiKhoan.create({
            email,
            ho_ten,
            so_dien_thoai,
            mat_khau: matKhauBam
        });

        return res.status(201).json({
            thanhCong: true,
            message: 'Đăng ký thành công! Hãy đăng nhập.'
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email này đã được đăng ký!'
            });
        }

        console.error('Lỗi đăng ký:', error);

        return res.status(500).json({
            message: 'Lỗi máy chủ khi đăng ký tài khoản.'
        });
    }
});

// Đăng nhập
router.post('/dang-nhap', async (req, res) => {
    try {
        const email = String(req.body.email || '')
            .trim()
            .toLowerCase();

        const matKhauNhap = String(req.body.mat_khau || '');
        const ghiNhoDangNhap = req.body.ghi_nho_dang_nhap === true;

        const taiKhoan = await TaiKhoan.findOne({ email })
            .select('+mat_khau');

        if (!taiKhoan) {
            return res.status(401).json({
                message: 'Email hoặc mật khẩu không chính xác.'
            });
        }

        const laBcrypt =
            /^\$2[aby]\$\d{2}\$/.test(taiKhoan.mat_khau);

        let hopLe = false;

        if (laBcrypt) {
            hopLe = await bcrypt.compare(
                matKhauNhap,
                taiKhoan.mat_khau
            );
        } else {
            hopLe = matKhauNhap === taiKhoan.mat_khau;

            if (hopLe) {
                taiKhoan.mat_khau = await bcrypt.hash(
                    matKhauNhap,
                    12
                );

                await taiKhoan.save();
            }
        }

        if (!hopLe) {
            return res.status(401).json({
                message: 'Email hoặc mật khẩu không chính xác.'
            });
        }

        req.session.regenerate((error) => {
            if (error) {
                console.error('Lỗi tạo phiên:', error);

                return res.status(500).json({
                    message: 'Không thể tạo phiên đăng nhập.'
                });
            }

            req.session.userId = taiKhoan._id.toString();
            req.session.cookie.maxAge = ghiNhoDangNhap
                ? 7 * 24 * 60 * 60 * 1000
                : 24 * 60 * 60 * 1000;

            req.session.save((saveError) => {
                if (saveError) {
                    console.error('Lỗi lưu phiên:', saveError);

                    return res.status(500).json({
                        message: 'Không thể lưu phiên đăng nhập.'
                    });
                }

                return res.json({
                    thanhCong: true,
                    message: 'Đăng nhập thành công.'
                });
            });
        });
    } catch (error) {
        console.error('Lỗi đăng nhập:', error);

        return res.status(500).json({
            message: 'Lỗi máy chủ khi đăng nhập.'
        });
    }
});

// Lấy thông tin tài khoản đang đăng nhập
router.get('/tai-khoan/me', yeuCauDangNhap, (req, res) => {
    const tk = req.taiKhoan;

    res.json({
        thanhCong: true,
        taiKhoan: {
            id: tk._id,
            ho_ten: tk.ho_ten,
            email: tk.email,
            so_dien_thoai: tk.so_dien_thoai,
            ngay_tao: tk.createdAt,
            ngay_cap_nhat: tk.updatedAt
        }
    });
});

// Cập nhật thông tin cá nhân
router.put('/tai-khoan/me', yeuCauDangNhap, async (req, res) => {
    try {
        const ho_ten = String(req.body.ho_ten || '').trim();
        const email = String(req.body.email || '')
            .trim()
            .toLowerCase();
        const so_dien_thoai = chuanHoaSoDienThoaiVietNam(
            req.body.so_dien_thoai || ''
        );

        if (!ho_ten) {
            return res.status(400).json({
                message: 'Vui lòng nhập họ tên.'
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: 'Địa chỉ email không hợp lệ.'
            });
        }

        if (so_dien_thoai === null) {
            return res.status(400).json({
                message: 'Số điện thoại phải gồm 10 chữ số Việt Nam, ví dụ 0912345678 hoặc +84912345678.'
            });
        }

        const emailTrung = await TaiKhoan.findOne({
            email,
            _id: { $ne: req.taiKhoan._id }
        });

        if (emailTrung) {
            return res.status(409).json({
                message: 'Email này đã được tài khoản khác sử dụng.'
            });
        }

        req.taiKhoan.ho_ten = ho_ten;
        req.taiKhoan.email = email;
        req.taiKhoan.so_dien_thoai = so_dien_thoai;

        await req.taiKhoan.save();

        res.json({
            thanhCong: true,
            message: 'Cập nhật thông tin thành công.',
            taiKhoan: {
                ho_ten: req.taiKhoan.ho_ten,
                email: req.taiKhoan.email,
                so_dien_thoai: req.taiKhoan.so_dien_thoai
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email này đã được sử dụng.'
            });
        }

        console.error('Lỗi cập nhật hồ sơ:', error);

        res.status(500).json({
            message: 'Không thể cập nhật thông tin.'
        });
    }
});

router.delete('/tai-khoan/me', yeuCauDangNhap, async (req, res) => {
    try {
        const matKhauHienTai = req.body?.mat_khau_hien_tai;
        if (typeof matKhauHienTai !== 'string' || !matKhauHienTai) {
            return res.status(400).json({
                message: 'Vui lòng nhập mật khẩu hiện tại.'
            });
        }

        const taiKhoan = await TaiKhoan.findById(
            req.taiKhoan._id
        ).select('+mat_khau');

        if (!taiKhoan) {
            return res.status(404).json({
                message: 'Tài khoản không còn tồn tại.'
            });
        }

        const laBcrypt = /^\$2[aby]\$\d{2}\$/.test(taiKhoan.mat_khau);
        const matKhauHopLe = laBcrypt
            ? await bcrypt.compare(matKhauHienTai, taiKhoan.mat_khau)
            : matKhauHienTai === taiKhoan.mat_khau;

        if (!matKhauHopLe) {
            return res.status(400).json({
                message: 'Mật khẩu hiện tại không chính xác.'
            });
        }

        const ketQuaLichSu = await LichSuQR.deleteMany({
            tai_khoan_id: taiKhoan._id
        });
        const ketQuaTaiKhoan = await TaiKhoan.deleteOne({
            _id: taiKhoan._id
        });

        if (ketQuaTaiKhoan.deletedCount !== 1) {
            return res.status(404).json({
                message: 'Không thể tìm thấy tài khoản để xóa.'
            });
        }

        req.session.destroy((error) => {
            if (error) {
                console.error('Lỗi kết thúc phiên sau khi xóa tài khoản:', error);
            }

            res.clearCookie('cmlqr.sid');
            return res.json({
                thanhCong: true,
                message: 'Tài khoản và lịch sử mã QR đã được xóa.',
                soMaQRDaXoa: ketQuaLichSu.deletedCount || 0
            });
        });
    } catch (error) {
        console.error('Lỗi xóa tài khoản:', error);

        return res.status(500).json({
            message: 'Không thể xóa tài khoản lúc này.'
        });
    }
});

// Đổi mật khẩu
router.put('/tai-khoan/doi-mat-khau', yeuCauDangNhap, async (req, res) => {
    try {
        const {
            mat_khau_hien_tai,
            mat_khau_moi,
            xac_nhan_mat_khau
        } = req.body;

        if (
            typeof mat_khau_hien_tai !== 'string' ||
            typeof mat_khau_moi !== 'string' ||
            typeof xac_nhan_mat_khau !== 'string'
        ) {
            return res.status(400).json({
                message: 'Vui lòng nhập đầy đủ thông tin mật khẩu.'
            });
        }

        if (
            mat_khau_moi.length < 8 ||
            mat_khau_moi.length > 72
        ) {
            return res.status(400).json({
                message: 'Mật khẩu mới phải có từ 8 đến 72 ký tự.'
            });
        }

        if (mat_khau_moi !== xac_nhan_mat_khau) {
            return res.status(400).json({
                message: 'Xác nhận mật khẩu mới không khớp.'
            });
        }

        const taiKhoan = await TaiKhoan.findById(
            req.taiKhoan._id
        ).select('+mat_khau');

        const laBcrypt =
            /^\$2[aby]\$\d{2}\$/.test(taiKhoan.mat_khau);

        const hopLe = laBcrypt
            ? await bcrypt.compare(
                mat_khau_hien_tai,
                taiKhoan.mat_khau
            )
            : mat_khau_hien_tai === taiKhoan.mat_khau;

        if (!hopLe) {
            return res.status(400).json({
                message: 'Mật khẩu hiện tại không chính xác.'
            });
        }

        taiKhoan.mat_khau = await bcrypt.hash(mat_khau_moi, 12);
        await taiKhoan.save();

        req.session.destroy((error) => {
            if (error) {
                console.error('Lỗi kết thúc phiên:', error);
            }

            res.clearCookie('cmlqr.sid');

            return res.json({
                thanhCong: true,
                yeuCauDangNhapLai: true,
                message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.'
            });
        });
    } catch (error) {
        console.error('Lỗi đổi mật khẩu:', error);

        res.status(500).json({
            message: 'Không thể đổi mật khẩu.'
        });
    }
});

// ==================== QUÊN / ĐẶT LẠI MẬT KHẨU ====================
router.post("/quen-mat-khau", async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: "Vui lòng nhập email hợp lệ." });
        }

        const taiKhoan = await TaiKhoan.findOne({ email });
        if (!taiKhoan) {
            return res.json({ thanhCong: true, message: "Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn." });
        }

        if (!process.env.SMTP_HOST) {
            return res.status(503).json({ message: "Chức năng gửi email chưa được cấu hình. Vui lòng liên hệ quản trị viên." });
        }

        const token = crypto.randomBytes(32).toString("hex");
        taiKhoan.maDatLaiMatKhau = crypto.createHash("sha256").update(token).digest("hex");
        taiKhoan.hetHanDatLaiMatKhau = new Date(Date.now() + 15 * 60 * 1000);
        await taiKhoan.save();

        const baseUrl = (process.env.QR_PUBLIC_BASE_URL || process.env.APP_BASE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
        const link = `${baseUrl}/dat_lai_mat_khau.html?token=${encodeURIComponent(token)}`;

        const transporterConfig = {
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 1025),
            secure: String(process.env.SMTP_SECURE || "false") === "true"
        };

        if (process.env.SMTP_USER && process.env.SMTP_PASS) {
            transporterConfig.auth = { 
                user: process.env.SMTP_USER, 
                pass: process.env.SMTP_PASS 
            };
        }

        const transporter = nodemailer.createTransport(transporterConfig);

        await transporter.sendMail({
            from: process.env.SMTP_FROM || `"CML-QR" <no-reply@cmlqr.local>`,
            to: email,
            subject: "Đặt lại mật khẩu tài khoản CML-QR",
            text: `Xin chào${taiKhoan.ho_ten ? " " + taiKhoan.ho_ten : ""},\n\nChúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản CML-QR của bạn. Nhấn vào liên kết sau để tạo mật khẩu mới. Liên kết có hiệu lực trong 15 phút và chỉ sử dụng được một lần:\n${link}\n\nNếu bạn không thực hiện yêu cầu này, hãy bỏ qua email. Mật khẩu hiện tại của bạn vẫn an toàn.\n\nCML-QR`,
            html: `<div style="margin:0;background:#f5f3ff;padding:32px 12px;font-family:Arial,sans-serif;color:#1f2937"><div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:32px;border:1px solid #e9d5ff"><div style="font-size:24px;font-weight:700;color:#7e22ce">CML-QR</div><h2 style="margin:24px 0 12px">Đặt lại mật khẩu</h2><p>Xin chào ${String(taiKhoan.ho_ten || "bạn").replace(/[<>]/g,"")},</p><p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản CML-QR của bạn.</p><p style="margin:28px 0"><a href="${link}" style="background:#9333ea;color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:600">Đặt lại mật khẩu</a></p><p>Liên kết có hiệu lực trong <b>15 phút</b> và chỉ sử dụng được một lần.</p><p style="font-size:13px;color:#64748b">Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này. Mật khẩu hiện tại của bạn vẫn an toàn.</p></div></div>`
        });

        return res.json({ thanhCong: true, message: "Hướng dẫn đặt lại mật khẩu đã được gửi nếu email tồn tại." });
    } catch (error) {
        console.error("Lỗi gửi email đặt lại mật khẩu:", error);
        return res.status(500).json({ message: "Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau." });
    }
});

router.get("/dat-lai-mat-khau/:token", async (req, res) => {
    try {
        const hash = crypto.createHash("sha256").update(String(req.params.token || "")).digest("hex");
        const account = await TaiKhoan.findOne({ maDatLaiMatKhau: hash, hetHanDatLaiMatKhau: { $gt: new Date() } });
        if (!account) return res.status(400).json({ thanhCong: false, message: "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn." });
        res.json({ thanhCong: true, email: account.email });
    } catch { res.status(500).json({ message: "Không thể xác minh liên kết." }); }
});

router.post("/dat-lai-mat-khau/:token", async (req, res) => {
    try {
        const matKhau = String(req.body.mat_khau || "");
        const xacNhan = String(req.body.xac_nhan_mat_khau || "");
        if (matKhau.length < 8 || matKhau.length > 72) return res.status(400).json({ message: "Mật khẩu phải từ 8 đến 72 ký tự." });
        if (matKhau !== xacNhan) return res.status(400).json({ message: "Hai mật khẩu không khớp." });
        const hash = crypto.createHash("sha256").update(String(req.params.token || "")).digest("hex");
        const account = await TaiKhoan.findOne({ maDatLaiMatKhau: hash, hetHanDatLaiMatKhau: { $gt: new Date() } }).select("+mat_khau +maDatLaiMatKhau +hetHanDatLaiMatKhau");
        if (!account) return res.status(400).json({ message: "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn." });
        account.mat_khau = await bcrypt.hash(matKhau, 12);
        account.maDatLaiMatKhau = undefined;
        account.hetHanDatLaiMatKhau = undefined;
        await account.save();
        res.json({ thanhCong: true, message: "Mật khẩu đã được thay đổi thành công." });
    } catch (error) {
        console.error("Lỗi đặt lại mật khẩu:", error);
        res.status(500).json({ message: "Không thể đặt lại mật khẩu." });
    }
});

// Đăng xuất
router.post('/dang-xuat', (req, res) => {
    if (!req.session) {
        return res.json({ thanhCong: true });
    }

    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: 'Không thể đăng xuất.'
            });
        }

        res.clearCookie('cmlqr.sid');

        res.json({
            thanhCong: true,
            message: 'Đã đăng xuất.'
        });
    });
});

module.exports = router;