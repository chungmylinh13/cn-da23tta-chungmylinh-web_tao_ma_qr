"use strict";

const express = require("express");
const LichSuQR = require("../cau_truc_du_lieu/LichSuQR");

const router = express.Router();

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function layURLHopLe(value) {
    try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
        return "";
    }
}

function layDuongDanPDF(payload) {
    const urlHopLe = layURLHopLe(payload);
    if (!urlHopLe) return "";

    try {
        let urlPDF = new URL(urlHopLe);
        if (urlPDF.pathname === "/xem-pdf") {
            const urlTaiLieu = urlPDF.searchParams.get("url");
            if (!urlTaiLieu) return "";
            urlPDF = new URL(urlTaiLieu);
        }

        if (
            !["http:", "https:"].includes(urlPDF.protocol) ||
            !/^\/uploads\/pdf\/[a-f0-9]{32}\.pdf$/i.test(urlPDF.pathname)
        ) {
            return "";
        }

        return urlPDF.pathname;
    } catch {
        return "";
    }
}

function layDuongDanHinhAnh(payload) {
    const urlHopLe = layURLHopLe(payload);
    if (!urlHopLe) return "";

    const urlHinhAnh = new URL(urlHopLe);
    const boSuuTap = urlHinhAnh.pathname.match(
        /^\/xem-anh\/([a-f0-9]{24})\/?$/i
    );
    if (boSuuTap) {
        return `/xem-anh/${boSuuTap[1]}`;
    }

    const tepAnh = urlHinhAnh.pathname.match(
        /^\/uploads\/qr-images\/([a-f0-9]{32}\.(?:jpg|png|webp|gif))$/i
    );
    return tepAnh ? `/uploads/qr-images/${tepAnh[1]}` : "";
}

function docThongTinWifi(payload) {
    if (!payload.startsWith("WIFI:")) return null;

    const fields = new Map();
    let index = 5;

    while (index < payload.length) {
        const separator = payload.indexOf(":", index);
        if (separator < 0) break;

        const key = payload.slice(index, separator);
        let value = "";
        let cursor = separator + 1;

        while (cursor < payload.length) {
            if (payload[cursor] === "\\" && cursor + 1 < payload.length) {
                value += payload[cursor + 1];
                cursor += 2;
            } else if (payload[cursor] === ";") {
                cursor += 1;
                break;
            } else {
                value += payload[cursor];
                cursor += 1;
            }
        }

        fields.set(key, value);
        index = cursor;
    }

    return {
        ssid: fields.get("S") || "",
        matKhau: fields.get("P") || "",
        baoMat: fields.get("T") || ""
    };
}

function taoTrangTheoDoi(maQR) {
    const loai = maQR.loai_ma_qr || "QR";
    const noiDungGoc =
        maQR.du_lieu_goc_qr || maQR.noi_dung || maQR.du_lieu_qr || "";
    const url = layURLHopLe(noiDungGoc);
    const laLoaiMoLienKet = [
        "url",
        "image",
        "pdf",
        "zalo",
        "youtube",
        "forms"
    ].includes(loai);
    const laVanBanDai =
        loai === "text" &&
        maQR.du_lieu_goc_qr &&
        maQR.du_lieu_goc_qr !== maQR.noi_dung &&
        Boolean(url);

    let noiDungHTML;
    if ((laLoaiMoLienKet || laVanBanDai) && url) {
        noiDungHTML = `
            <p class="payload">${escapeHtml(url)}</p>
            <a class="action" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
                Mở nội dung
            </a>`;
    } else {
        noiDungHTML = `<pre class="payload">${escapeHtml(
            loai === "text" ? maQR.noi_dung || noiDungGoc : noiDungGoc
        )}</pre>`;
    }

    let ghiChuWifi = "";
    if (loai === "wifi") {
        const wifi = docThongTinWifi(noiDungGoc);
        if (wifi) {
            noiDungHTML = `
                <dl class="wifi">
                    <dt>Tên mạng</dt><dd>${escapeHtml(wifi.ssid)}</dd>
                    <dt>Bảo mật</dt><dd>${escapeHtml(wifi.baoMat)}</dd>
                    <dt>Mật khẩu</dt><dd>${escapeHtml(wifi.matKhau || "Không cần mật khẩu")}</dd>
                </dl>`;
        }
        ghiChuWifi = `<p class="notice">Trang web không thể tự kết nối Wi-Fi. Hãy dùng thông tin trên để kết nối thủ công.</p>`;
    }

    return `<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(maQR.ten_ma_qr || "Mã QR CML-QR")}</title>
    <meta name="robots" content="noindex,nofollow">
    <style>
        *{box-sizing:border-box}
        body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f8fafc;color:#0f172a;font-family:Arial,sans-serif}
        main{width:min(100%,560px);padding:28px;border:1px solid #e2e8f0;border-radius:20px;background:#fff;box-shadow:0 12px 35px #0f172a12}
        .brand{color:#6d28d9;font-weight:700}
        h1{margin:20px 0 6px;font-size:1.35rem}
        .type{margin:0;color:#64748b;font-size:.9rem}
        .payload{margin:22px 0;padding:16px;border-radius:12px;background:#f8fafc;color:#334155;overflow-wrap:anywhere;white-space:pre-wrap}
        .wifi{display:grid;grid-template-columns:110px 1fr;gap:10px;margin:22px 0}
        .wifi dt{color:#64748b;font-size:.9rem}.wifi dd{margin:0;padding:10px;border-radius:10px;background:#f8fafc;overflow-wrap:anywhere}
        .action{display:inline-block;padding:12px 18px;border-radius:12px;background:#7c3aed;color:white;text-decoration:none;font-weight:700}
        .notice{color:#92400e;background:#fffbeb;padding:12px;border-radius:10px;font-size:.9rem;line-height:1.5}
    </style>
</head>
<body>
    <main>
        <div class="brand">CML-QR</div>
        <h1>${escapeHtml(maQR.ten_ma_qr || "Nội dung mã QR")}</h1>
        <p class="type">Loại mã: ${escapeHtml(loai)}</p>
        ${noiDungHTML}
        ${ghiChuWifi}
    </main>
</body>
</html>`;
}

router.get("/:token", async (req, res) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");

    if (!/^[a-f0-9]{32}$/i.test(req.params.token)) {
        return res.status(404).send("Không tìm thấy mã QR.");
    }

    try {
        const maQR = await LichSuQR.findOneAndUpdate(
            { ma_theo_doi: req.params.token },
            {
                $inc: { luot_quet: 1 },
                $set: { lan_quet_cuoi: new Date() }
            },
            {
                new: true,
                projection: {
                    ten_ma_qr: 1,
                    loai_ma_qr: 1,
                    noi_dung: 1,
                    du_lieu_qr: 1,
                    du_lieu_goc_qr: 1
                }
            }
        ).lean();

        if (!maQR) {
            return res.status(404).send("Mã QR không tồn tại hoặc chưa được lưu.");
        }

        if (maQR.loai_ma_qr === "text") {
            const noiDungGoc = maQR.du_lieu_goc_qr || "";
            const urlTrangNoiDung = layURLHopLe(noiDungGoc);
            if (urlTrangNoiDung && noiDungGoc !== maQR.noi_dung) {
                return res.redirect(302, urlTrangNoiDung);
            }

            return res.type("text/plain").send(
                maQR.noi_dung || maQR.du_lieu_goc_qr || ""
            );
        }

        if (maQR.loai_ma_qr === "pdf") {
            const duongDanPDF = layDuongDanPDF(
                maQR.du_lieu_goc_qr || maQR.noi_dung || maQR.du_lieu_qr || ""
            );
            if (!duongDanPDF) {
                return res.status(404).send("Không tìm thấy tài liệu PDF.");
            }
            return res.redirect(
                302,
                "/xem-pdf?url=" + encodeURIComponent(duongDanPDF)
            );
        }

        if (maQR.loai_ma_qr === "image") {
            const duongDanHinhAnh = layDuongDanHinhAnh(
                maQR.du_lieu_goc_qr || maQR.noi_dung || maQR.du_lieu_qr || ""
            );
            if (!duongDanHinhAnh) {
                return res.status(404).send("Không tìm thấy hình ảnh.");
            }
            return res.redirect(302, duongDanHinhAnh);
        }

        if (["url", "zalo", "youtube", "forms"].includes(maQR.loai_ma_qr)) {
            const url = layURLHopLe(
                maQR.du_lieu_goc_qr || maQR.noi_dung || maQR.du_lieu_qr || ""
            );
            if (!url) {
                return res.status(404).send("Địa chỉ website của mã QR không hợp lệ.");
            }
            return res.redirect(302, url);
        }

        res.set(
            "Content-Security-Policy",
            "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
        );
        return res.type("html").send(taoTrangTheoDoi(maQR));
    } catch (error) {
        console.error("Lỗi ghi nhận lượt quét QR:", error);
        return res.status(500).send("Không thể mở mã QR lúc này.");
    }
});

module.exports = router;
