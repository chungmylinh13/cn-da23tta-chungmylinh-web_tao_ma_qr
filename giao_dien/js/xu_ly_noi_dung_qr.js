"use strict";

import { GIOI_HAN_VAN_BAN } from "./bieu_mau_nhap_qr.js?v=20261121-4";

export function docGiaTri(id) { const input = document.getElementById("cml_" + id); return input ? input.value : ""; }

export function kiemTraURL(value, tenTruong = "URL") {
        let url;

        try {
            url = new URL(String(value).trim());
        } catch {
            throw new Error(tenTruong + " không hợp lệ.");
        }

        if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error(
                tenTruong + " phải bắt đầu bằng http:// hoặc https://."
            );
        }

        if (!url.hostname || !url.hostname.includes(".")) {
            throw new Error(tenTruong + " không hợp lệ.");
        }

        return url.href;
    }

export function taoURLXemPDF(value) {
        let urlPDF;

        try {
            urlPDF = new URL(kiemTraURL(value, "URL tài liệu PDF"));
        } catch (error) {
            throw new Error(error.message || "URL tài liệu PDF không hợp lệ.");
        }

        if (urlPDF.pathname === "/xem-pdf") {
            const urlTaiLieu = urlPDF.searchParams.get("url");
            if (!urlTaiLieu) {
                throw new Error("Không tìm thấy đường dẫn PDF.");
            }
            urlPDF = new URL(urlTaiLieu, urlPDF.origin);
        }

        if (!/^\/uploads\/pdf\/[a-f0-9]{32}\.pdf$/i.test(urlPDF.pathname)) {
            throw new Error("Đường dẫn PDF không hợp lệ.");
        }

        const urlXemPDF = new URL("/xem-pdf", urlPDF.origin);
        urlXemPDF.searchParams.set("url", urlPDF.pathname);
        return urlXemPDF.href;
    }

export function dungHostname(hostname, danhSach) {
        const host = hostname.toLowerCase();

        return danhSach.some(
            (domain) => host === domain || host.endsWith("." + domain)
        );
    }

    export function chuanHoaSoDienThoaiVietNam(value) {
        const phone = String(value || "")
            .trim()
            .replace(/[\s()+.-]/g, "");

        let soQuocNoi = phone;
        if (phone.startsWith("+84")) {
            soQuocNoi = "0" + phone.slice(3);
        } else if (phone.startsWith("84")) {
            soQuocNoi = "0" + phone.slice(2);
        }

        return /^0[2-9]\d{8}$/.test(soQuocNoi) ? soQuocNoi : null;
    }

export function layNoiDungQR(tabHienTai, urlHinhAnhHienTai, urlPDFHienTai) {
        switch (tabHienTai) {
            case "url":
                return kiemTraURL(
                    docGiaTri("duLieu"),
                    "Địa chỉ website"
                );

            case "text": {
                const text = docGiaTri("duLieu");

                if (!text.trim()) {
                    throw new Error("Vui lòng nhập nội dung văn bản.");
                }

                if (new TextEncoder().encode(text).length > GIOI_HAN_VAN_BAN) {
                    throw new Error(
                        "Văn bản vượt quá giới hạn 2 MB."
                    );
                }

                return text.normalize("NFC");
            }

            case "image":
                if (!urlHinhAnhHienTai) {
                    throw new Error("Vui lòng tải ảnh lên trước.");
                }
                // QR trỏ đến trang trình chiếu; trang này hiển thị từng ảnh
                // và cho phép người quét chuyển qua lại giữa các ảnh.
                return kiemTraURL(urlHinhAnhHienTai, "URL bộ sưu tập hình ảnh");

            case "pdf":
                if (!urlPDFHienTai) {
                    throw new Error("Vui lòng chọn và tải PDF lên trước.");
                }
                return kiemTraURL(urlPDFHienTai, "URL tài liệu PDF");

            case "zalo": {
                const phone = chuanHoaSoDienThoaiVietNam(
                    docGiaTri("duLieu")
                );

                if (!phone) {
                    throw new Error(
                        "Vui lòng nhập số điện thoại Việt Nam hợp lệ gồm 10 chữ số."
                    );
                }

                return "https://zalo.me/84" + phone.slice(1);
            }

            case "wifi": {
                const ssid = docGiaTri("tenWifi");
                const password = docGiaTri("matKhauWifi");
                const security = docGiaTri("baoMatWifi");
                const hidden = "false";

                if (!ssid.trim()) {
                    throw new Error("Vui lòng nhập tên mạng Wi-Fi.");
                }

                if (security !== "nopass" && !password) {
                    throw new Error("Vui lòng nhập mật khẩu Wi-Fi.");
                }

                if (security === "WEP" && password.length === 0) {
                    throw new Error("Mật khẩu WEP không được để trống.");
                }

                // Định dạng WIFI chuẩn: thoát các ký tự đặc biệt.
                const escapeWifi = (value) =>
                    String(value).replace(/([\\;,:"])/g, "\\$1");

                return "WIFI:T:" + security +
                    ";S:" + escapeWifi(ssid) +
                    ";P:" + escapeWifi(security === "nopass" ? "" : password) +
                    ";H:" + hidden + ";;";
            }

            case "vcard": {
                const name = docGiaTri("hoTenLienHe").trim();
                const phone = docGiaTri("soDienThoaiLienHe").trim();
                const phoneVietNam = phone
                    ? chuanHoaSoDienThoaiVietNam(phone)
                    : null;
                const email = docGiaTri("emailLienHe").trim();
                const emailInput = document.getElementById("cml_emailLienHe");

                if (!name) {
                    throw new Error("Vui lòng nhập họ và tên.");
                }

                if (!phone && !email) {
                    throw new Error(
                        "Vui lòng nhập số điện thoại hoặc email."
                    );
                }

                if (phone && !phoneVietNam) {
                    throw new Error(
                        "Vui lòng nhập số điện thoại Việt Nam hợp lệ gồm 10 chữ số."
                    );
                }

                if (email && emailInput && !emailInput.validity.valid) {
                    throw new Error("Vui lòng nhập địa chỉ email hợp lệ.");
                }

                const escapeVCardText = (value) =>
                    String(value)
                        .replace(/\\/g, "\\\\")
                        .replace(/\r\n|\r|\n/g, "\\n")
                        .replace(/;/g, "\\;")
                        .replace(/,/g, "\\,");
                const escapedName = escapeVCardText(name);
                const lines = [
                    "BEGIN:VCARD",
                    "VERSION:3.0",
                    "N:;" + escapedName + ";;;",
                    "FN:" + escapedName
                ];

                if (phoneVietNam) {
                    lines.push(
                        "TEL;TYPE=CELL:+84" + phoneVietNam.slice(1)
                    );
                }
                if (email) {
                    lines.push("EMAIL;TYPE=INTERNET:" + escapeVCardText(email));
                }

                lines.push("END:VCARD");
                return lines.join("\r\n");
            }

            case "youtube": {
                const url = kiemTraURL(
                    docGiaTri("duLieu"),
                    "URL YouTube"
                );

                if (!dungHostname(new URL(url).hostname, [
                    "youtube.com",
                    "youtu.be",
                    "youtube-nocookie.com"
                ])) {
                    throw new Error("Vui lòng nhập liên kết YouTube hợp lệ.");
                }

                return url;
            }

            case "forms": {
                const url = kiemTraURL(
                    docGiaTri("duLieu"),
                    "URL Google Forms"
                );

                if (!dungHostname(new URL(url).hostname, [
                    "forms.gle",
                    "docs.google.com"
                ])) {
                    throw new Error("Vui lòng nhập liên kết Google Forms hợp lệ.");
                }

                return url;
            }

            default:
                throw new Error("Loại mã QR không được hỗ trợ.");
        }
    }

export function createContentModule(state) {
    async function taiVanBanDai(noiDung, noiDungHTML) {
        // API này phải được triển khai trong backend.
        const response = await fetch("/api/van-ban-qr", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ noiDung, noiDungHTML })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.thanhCong || !data.url) {
            throw new Error(
                data.thongBao ||
                "Không lưu được văn bản dài. Hãy kiểm tra API /api/van-ban-qr."
            );
        }

        return kiemTraURL(data.url, "Đường dẫn văn bản");
    }

    async function taoQRVanBanDai(
        noiDung,
        requestId,
        choLuuLichSu = true,
        noiDungHTML = ""
    ) {
        let url;

        if (
            noiDung === state.noiDungVanBanDaiCuoi &&
            noiDungHTML === state.noiDungHTMLVanBanDaiCuoi &&
            state.urlVanBanDaiHienTai
        ) {
            url = state.urlVanBanDaiHienTai;
        } else {
            url = await taiVanBanDai(noiDung, noiDungHTML);

            if (requestId !== state.yeuCauMoiNhat) return;

            state.noiDungVanBanDaiCuoi = noiDung;
            state.noiDungHTMLVanBanDaiCuoi = noiDungHTML;
            state.urlVanBanDaiHienTai = url;
        }

        if (requestId !== state.yeuCauMoiNhat) return;

        const duLieuTheoDoi = await state.taoDuLieuQRTheoDoi(url, requestId);
        if (requestId !== state.yeuCauMoiNhat || !duLieuTheoDoi) return;

        const result = await state.taoMaQR(duLieuTheoDoi);

        if (requestId !== state.yeuCauMoiNhat) return;

        state.duLieuQR = duLieuTheoDoi;
        state.duLieuGocQR = url;
        state.noiDungGocQR = noiDung;
        state.maQRHienTai = result.qr;

        state.svgModule.hienThiSVG(result.svg);
        if (choLuuLichSu) state.datHenLuuLichSuQR();
    }

    // -------------------------------------------------
    // 7. TẠO QR TỰ ĐỘNG
    // -------------------------------------------------


    //taoQRTuBieuMau()	Điều phối toàn bộ quá trình: lấy dữ liệu, kiểm tra dữ liệu,
    //xử lý văn bản dài, gọi hàm tạo QR, hiển thị và lên lịch lưu lịch sử.   
    // Hàm xử lý quá trình tạo mã QR từ biểu mẫu trên giao diện.

    function xuLyThayDoiNoiDung() {
        clearTimeout(state.boHenVanBanDai);

        // Đổi nội dung mới thì bỏ liên kết văn bản dài cũ.
        if (state.tabHienTai === "text") {
            const text = state.docGiaTri("duLieu");
            const html =
                document.getElementById("cml_duLieu")
                    ?.dataset.hasFormatting
                    ? document.getElementById("cml_duLieu").innerHTML
                    : "";

            if (
                text !== state.noiDungVanBanDaiCuoi ||
                html !== state.noiDungHTMLVanBanDaiCuoi
            ) {
                state.urlVanBanDaiHienTai = "";
            }
        }

        state.taoQRTuBieuMau(false);
    }


    return {
        taoQRVanBanDai,
        xuLyThayDoiNoiDung
    };
}
