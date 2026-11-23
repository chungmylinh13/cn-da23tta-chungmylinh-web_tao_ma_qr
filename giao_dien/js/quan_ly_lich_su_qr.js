"use strict";

export function taoKhoaNoiDungLichSuQR(banGhi) {
        return JSON.stringify({
            loai_ma_qr: banGhi.loai_ma_qr,
            noi_dung: banGhi.noi_dung,
            du_lieu_qr: banGhi.du_lieu_qr
        });
    }

export function giaiMaWifi(payload) {
        if (!/^WIFI:/i.test(payload)) {
            throw new Error("Dữ liệu Wi-Fi trong mã QR không hợp lệ.");
        }

        const fields = {};
        let key = "";
        let value = "";
        let dangDocKhoa = true;
        let escape = false;
        const content = payload.slice(5).replace(/;;$/, ";");

        const luuTruong = () => {
            if (key) fields[key.toUpperCase()] = value;
            key = "";
            value = "";
            dangDocKhoa = true;
        };

        for (const character of content) {
            if (escape) {
                if (dangDocKhoa) key += "\\" + character;
                else value += "\\" + character;
                escape = false;
            } else if (character === "\\") {
                escape = true;
            } else if (character === ":" && dangDocKhoa) {
                dangDocKhoa = false;
            } else if (character === ";") {
                luuTruong();
            } else if (dangDocKhoa) {
                key += character;
            } else {
                value += character;
            }
        }
        if (escape) value += "\\";
        luuTruong();

        const giaiEscape = text =>
            String(text || "").replace(/\\([\\;,:"])/g, "$1");
        const security = giaiEscape(fields.T || "WPA");
        const ssid = giaiEscape(fields.S || "");

        if (!ssid || !["WPA", "WEP", "nopass"].includes(security)) {
            throw new Error("Không thể đọc nội dung Wi-Fi trong mã QR.");
        }

        return {
            ssid,
            password:
                security === "nopass"
                    ? ""
                    : giaiEscape(fields.P || ""),
            security
        };
    }

import {
    GIOI_HAN_QR_TRUC_TIEP,
    taoBieuMau
} from "./bieu_mau_nhap_qr.js?v=20261121-4";
import { laySVGDaTao } from "./xuat_ma_qr.js?v=20261119-8";
import { chuanHoaSoDienThoaiVietNam } from "./xu_ly_noi_dung_qr.js?v=20261121-5";

export function createHistoryModule(state) {
    function laySVGChoLichSu() {
        if (!state.qrContainer.querySelector("svg")) return "";
        return laySVGDaTao(state);
    }




    // -------------------------------------------------
    // 12. LƯU LỊCH SỬ VÀO MONGODB
    // -------------------------------------------------

    async function kiemTraDangNhapQR() {
        if (typeof state.trangThaiDangNhap === "boolean") {
            return state.trangThaiDangNhap;
        }

        if (state.dangKiemTraDangNhap) return state.dangKiemTraDangNhap;

        state.dangKiemTraDangNhap = (async () => {
            try {
                const response = await fetch("/api/tai-khoan/me", {
                    method: "GET",
                    credentials: "same-origin",
                    cache: "no-store"
                });

                if (response.status === 401) {
                    state.trangThaiDangNhap = false;
                    return false;
                }

                if (!response.ok) return false;

                const data = await response.json();
                state.trangThaiDangNhap = Boolean(data.taiKhoan);

                return state.trangThaiDangNhap;
            } catch (error) {
                console.warn("Không kiểm tra được đăng nhập:", error);
                return false;
            } finally {
                state.dangKiemTraDangNhap = null;
            }
        })();

        return state.dangKiemTraDangNhap;
    }

    function taoBanGhiLichSuQR() {
        return {
            ten_ma_qr: state.tenMaQR?.value.trim() || "QR " + state.tabHienTai,
            loai_ma_qr: state.tabHienTai,
            noi_dung: state.noiDungGocQR,
            du_lieu_qr: state.duLieuQR,
            du_lieu_goc_qr: state.duLieuGocQR,
            ma_theo_doi: state.maTheoDoiQRHienTai ||
                (state.dangChinhSuaQR ? null : undefined),
            mau_qr: state.qrColor?.value || "#000000",
            mau_nen: state.bgColor?.value || "#ffffff",
            thiet_lap_trang_tri:
                window.cmlLayThietLapTrangTriQR?.() || undefined,
            svg_qr: laySVGChoLichSu()
        };
    }

    

    function ghiNhanYeuCauLuuLichSu(hanhDong) {
        const yeuCauMoi = state.yeuCauLuuLichSuDangChay
            .catch(() => {})
            .then(hanhDong);
        state.yeuCauLuuLichSuDangChay = yeuCauMoi;
        return yeuCauMoi;
    }

    function thongBaoLoiLuuLichSu(error) {
        console.error("CML-QR: Lỗi lưu lịch sử QR:", error);
        state.thongBao(
            "Không thể cập nhật mã QR trong lịch sử: " +
                (error.message || "Vui lòng thử lại."),
            "error"
        );
    }

    function datHenLuuLichSuQR() {
        clearTimeout(state.boHenLuuLichSu);

        const banGhi = taoBanGhiLichSuQR();
        if (!banGhi.noi_dung || !banGhi.du_lieu_qr) return;

        state.boHenLuuLichSu = setTimeout(() => {
            ghiNhanYeuCauLuuLichSu(
                () => luuBanGhiLichSuQR(banGhi)
            ).catch(thongBaoLoiLuuLichSu);
        }, 1200);
    }

    async function luuBanGhiLichSuQR(banGhi) {
        if (!banGhi.noi_dung || !banGhi.du_lieu_qr) return;

        const khoaNoiDung = taoKhoaNoiDungLichSuQR(banGhi);

        if (
            state.idLichSuQRHienTai &&
            khoaNoiDung === state.khoaLichSuQRHienTai
        ) {
            await capNhatLichSuQR(state.idLichSuQRHienTai, banGhi, true);
            return;
        }

        if (
            state.idLichSuQRHienTai &&
            (state.dangChinhSuaQR || banGhi.loai_ma_qr === "wifi")
        ) {
            await capNhatLichSuQR(state.idLichSuQRHienTai, banGhi);
            state.khoaLichSuQRHienTai = khoaNoiDung;
            return;
        }

        await luuLichSuMongoDB(banGhi, khoaNoiDung);
    }

    async function luuLichSuQRNgay() {
        clearTimeout(state.boHenLuuLichSu);

        if (!state.maQRHienTai || !state.duLieuQR || !state.noiDungGocQR) return true;

        const banGhi = taoBanGhiLichSuQR();
        try {
            await ghiNhanYeuCauLuuLichSu(
                () => luuBanGhiLichSuQR(banGhi)
            );
            return true;
        } catch (error) {
            thongBaoLoiLuuLichSu(error);
            return false;
        }
    }

    async function capNhatLichSuQR(
        id,
        banGhi,
        chiCapNhatTrangTri = false
    ) {
        const duLieuCapNhat = {
            ten_ma_qr: banGhi.ten_ma_qr,
            mau_qr: banGhi.mau_qr,
            mau_nen: banGhi.mau_nen,
            thiet_lap_trang_tri: banGhi.thiet_lap_trang_tri,
            svg_qr: banGhi.svg_qr
        };

        if (!chiCapNhatTrangTri) {
            Object.assign(duLieuCapNhat, {
                loai_ma_qr: banGhi.loai_ma_qr,
                noi_dung: banGhi.noi_dung,
                du_lieu_qr: banGhi.du_lieu_qr,
                du_lieu_goc_qr: banGhi.du_lieu_goc_qr,
                ma_theo_doi: banGhi.ma_theo_doi
            });
        }

        const response = await fetch(
            "/api/lich-su-qr/" +
                encodeURIComponent(id) +
                "/trang-tri",
            {
                method: "PATCH",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(duLieuCapNhat)
            }
        );

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            state.trangThaiDangNhap = false;
            throw new Error(
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để lưu lịch sử."
            );
        }

        if (!response.ok) {
            throw new Error(
                data.thongBao ||
                    data.message ||
                    `Máy chủ trả về lỗi HTTP ${response.status} khi cập nhật mã QR trong lịch sử.`
            );
        }
    }

   async function luuLichSuMongoDB(banGhi, khoaNoiDung) {
    if (!(await kiemTraDangNhapQR())) return;

    // Chỉ xử lý một yêu cầu lưu cho cùng một nội dung QR.
    if (
        state.cacKhoaDaLuu.has(khoaNoiDung) ||
        state.cacKhoaDangLuu.has(khoaNoiDung)
    ) {
        return;
    }

    // Đánh dấu ngay trước khi gửi yêu cầu để tránh chạy đồng thời.
    state.cacKhoaDangLuu.add(khoaNoiDung);

    let idDaLuu = "";
    try {
        const response = await fetch("/api/lich-su-qr", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(banGhi)
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            state.trangThaiDangNhap = false;
            throw new Error(
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để lưu lịch sử."
            );
        }

        if (!response.ok) {
            throw new Error(
                data.thongBao ||
                data.message ||
                "Không lưu được lịch sử QR."
            );
        }

        const daLuu =
            data.duLieu ||
            data.maQR ||
            data.data ||
            data;

        if (
            banGhi.ma_theo_doi &&
            daLuu.ma_theo_doi !== banGhi.ma_theo_doi
        ) {
            throw new Error(
                "Backend chưa hỗ trợ theo dõi lượt quét. Vui lòng khởi động lại máy chủ."
            );
        }

        if (daLuu._id || daLuu.id) {
            idDaLuu = String(daLuu._id || daLuu.id);
            const khoaNoiDungHienTai = JSON.stringify({
                loai_ma_qr: state.tabHienTai,
                noi_dung: state.noiDungGocQR,
                du_lieu_qr: state.duLieuQR
            });
            if (khoaNoiDungHienTai === khoaNoiDung) {
                state.idLichSuQRHienTai = idDaLuu;
                state.khoaLichSuQRHienTai = khoaNoiDung;
            }
        }

        // Chỉ đánh dấu đã lưu sau khi máy chủ trả về thành công.
        state.cacKhoaDaLuu.add(khoaNoiDung);

        if (state.cacKhoaDaLuu.size > 500) {
            state.cacKhoaDaLuu.delete(
                state.cacKhoaDaLuu.values().next().value
            );
        }

        console.log("CML-QR: Đã lưu lịch sử QR.", {
            id: idDaLuu,
            loai: banGhi.loai_ma_qr
        });
    } catch (error) {
        console.error("CML-QR: Lỗi lưu lịch sử:", error);
        throw error;
    } finally {
        state.cacKhoaDangLuu.delete(khoaNoiDung);
    }
}

    

    function layLogoDataTuSVG(svgText) {
        if (typeof svgText !== "string" || !svgText) return "";
        const documentSVG = new DOMParser().parseFromString(
            svgText,
            "image/svg+xml"
        );
        const image = documentSVG.querySelector("image");
        const href =
            image?.getAttribute("href") ||
            image?.getAttributeNS(
                "http://www.w3.org/1999/xlink",
                "href"
            ) ||
            "";
        return /^data:image\/(?:png|jpeg|webp|svg\+xml)(?:;[^,]*)?,/i.test(href)
            ? href
            : "";
    }

    function datMauKhoiTao(id, color) {
        if (!/^#[0-9a-f]{6}$/i.test(color || "")) return;
        const input = state.$(id);
        if (input) input.value = color;
    }

    async function dienNoiDungChinhSua(qr) {
        const payload =
            qr.du_lieu_goc_qr ||
            qr.du_lieu_qr ||
            qr.noi_dung ||
            "";

        if (state.tabHienTai === "vcard") {
            const giaiMaVCardText = (value) =>
                value.replace(/\\([\\;,n])/gi, (_, escaped) =>
                    escaped.toLowerCase() === "n" ? "\n" : escaped
                );
            const layTruongVCard = (tenTruong) => {
                const line = payload
                    .split(/\r?\n/)
                    .find((item) =>
                        new RegExp(
                            "^" + tenTruong + "(?:;[^:]*)?:",
                            "i"
                        ).test(item)
                    );
                return line
                    ? giaiMaVCardText(line.slice(line.indexOf(":") + 1))
                    : "";
            };

            const name = state.$("cml_hoTenLienHe");
            const phone = state.$("cml_soDienThoaiLienHe");
            const email = state.$("cml_emailLienHe");
            if (name) name.value = layTruongVCard("FN");
            if (phone) phone.value = layTruongVCard("TEL");
            if (email) email.value = layTruongVCard("EMAIL");
            return;
        }

        if (state.tabHienTai === "wifi") {
            const wifi = giaiMaWifi(payload);
            const ssid = state.$("cml_tenWifi");
            const password = state.$("cml_matKhauWifi");
            const security = state.$("cml_baoMatWifi");
            if (ssid) ssid.value = wifi.ssid;
            if (password) password.value = wifi.password;
            if (security) security.value = wifi.security;
            return;
        }

        if (state.tabHienTai === "zalo") {
            let phone = qr.noi_dung || payload;
            try {
                phone = new URL(payload).pathname
                    .split("/")
                    .filter(Boolean)
                    .pop() || phone;
            } catch {
                // Nội dung cũ có thể được lưu trực tiếp dưới dạng số điện thoại.
            }
            phone = chuanHoaSoDienThoaiVietNam(phone);
            if (!phone) {
                throw new Error(
                    "QR Zalo cũ không dùng số điện thoại Việt Nam hợp lệ."
                );
            }
            const input = state.$("cml_duLieu");
            if (input) input.value = phone;
            return;
        }

        if (state.tabHienTai === "image") {
            state.urlHinhAnhHienTai = payload;
            const wrapper = state.formContainer.firstElementChild;
            const label = wrapper?.querySelector("p.text-sm.text-slate-600");
            if (label) {
                label.textContent =
                    "Đang giữ bộ sưu tập hiện tại. Tải ảnh mới để thay thế.";
            }
            const link = document.createElement("a");
            link.href = payload;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.className = "text-purple-700 font-semibold";
            link.textContent = "Mở bộ sưu tập hình ảnh hiện tại";
            link.dataset.currentQrAsset = "true";
            wrapper?.appendChild(link);
            return;
        }

        if (state.tabHienTai === "pdf") {
            state.urlPDFHienTai = payload;
            const wrapper = state.formContainer.firstElementChild;
            const label = wrapper?.querySelector("p.text-sm.text-slate-600");
            if (label) {
                label.textContent =
                    "Đang giữ tài liệu hiện tại. Chọn PDF mới để thay thế.";
            }
            const link = document.createElement("a");
            link.href = payload;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.className = "text-purple-700 font-semibold";
            link.textContent = "Mở và đọc PDF hiện tại";
            link.dataset.pdfLink = "true";
            wrapper?.appendChild(link);
            return;
        }

        const input = state.$("cml_duLieu");
        if (input) input.value = qr.noi_dung || payload;

        if (
            state.tabHienTai === "text" &&
            input &&
            qr.noi_dung &&
            payload !== qr.noi_dung
        ) {
            let urlVanBan;
            try {
                urlVanBan = new URL(payload, window.location.href);
            } catch {
                urlVanBan = null;
            }

            const maVanBan = urlVanBan?.pathname.match(
                /^\/van-ban\/([a-f0-9]{32})\/?$/i
            )?.[1];
            if (urlVanBan?.origin === window.location.origin && maVanBan) {
                const response = await fetch(
                    "/api/van-ban-qr/" + encodeURIComponent(maVanBan),
                    {
                        credentials: "same-origin",
                        cache: "no-store",
                        headers: { Accept: "application/json" }
                    }
                );
                const data = await response.json().catch(() => ({}));
                if (!response.ok || !data.thanhCong) {
                    throw new Error(
                        data.thongBao ||
                            "Không tải được định dạng văn bản đã lưu."
                    );
                }

                if (
                    typeof data.noiDungHTML === "string" &&
                    data.noiDungHTML
                ) {
                    input.innerHTML = data.noiDungHTML;
                    input.dataset.hasFormatting =
                        input.querySelector("*") ? "true" : "";
                    state.noiDungVanBanDaiCuoi = input.value;
                    state.noiDungHTMLVanBanDaiCuoi = input.innerHTML;
                    state.urlVanBanDaiHienTai = urlVanBan.href;
                }
            }
        }

        if (
            state.tabHienTai === "text" &&
            new TextEncoder().encode(input?.value || "").length >
                GIOI_HAN_QR_TRUC_TIEP
        ) {
            state.noiDungVanBanDaiCuoi = input.value;
            state.urlVanBanDaiHienTai = payload;
        }
    }

    async function napQRDeChinhSua(id) {
        try {
            const response = await fetch(
                "/api/lich-su-qr/" + encodeURIComponent(id),
                {
                    credentials: "same-origin",
                    cache: "no-store",
                    headers: { Accept: "application/json" }
                }
            );
            const data = await response.json().catch(() => ({}));

            if (response.status === 401) {
                throw new Error(
                    "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
                );
            }
            if (!response.ok || !data.thanhCong || !data.duLieu) {
                throw new Error(
                    data.message ||
                        data.thongBao ||
                        "Không tải được mã QR cần chỉnh sửa."
                );
            }

            const qr = data.duLieu;
            if (!state.CAU_HINH[qr.loai_ma_qr]) {
                throw new Error("Loại mã QR này không còn được hỗ trợ.");
            }

            taoBieuMau(state, qr.loai_ma_qr);
            state.dangChinhSuaQR = true;
            state.idLichSuQRHienTai = String(qr._id || qr.id || id);
            state.maTheoDoiQRHienTai = qr.ma_theo_doi || "";
            state.khoaLichSuQRHienTai = "";
            state.khoaTheoDoiQRHienTai = "";
            if (state.tenMaQR) state.tenMaQR.value = qr.ten_ma_qr || "";

            await dienNoiDungChinhSua(qr);

            datMauKhoiTao("qrColor", qr.mau_qr || "#000000");
            datMauKhoiTao("bgColor", qr.mau_nen || "#ffffff");
            datMauKhoiTao("mauMatQR", qr.mau_qr || "#000000");
            datMauKhoiTao("mauNenMatQR", qr.mau_nen || "#ffffff");
            datMauKhoiTao("cmlPatternColor1", qr.mau_qr || "#000000");
            datMauKhoiTao(
                "cmlCornerSquareColor1",
                qr.mau_qr || "#000000"
            );
            datMauKhoiTao(
                "cmlBackgroundColor1",
                qr.mau_nen || "#ffffff"
            );

            const logoDataCu = layLogoDataTuSVG(qr.svg_qr);
            const thietLapTrangTri =
                qr.thiet_lap_trang_tri ||
                (logoDataCu
                    ? {
                          fields: [
                              {
                                  id: "radio-logo-style-custom",
                                  name: "qr-logo",
                                  type: "radio",
                                  value: "custom",
                                  checked: true
                              }
                          ]
                      }
                    : null);

            if (thietLapTrangTri) {
                window.cmlDatThietLapTrangTriQR?.(
                    thietLapTrangTri,
                    logoDataCu
                );
            }

            await state.taoQRTuBieuMau(false, false);
            if (!state.qrContainer.querySelector("svg")) {
                throw new Error("Không thể dựng lại mã QR từ dữ liệu đã lưu.");
            }
            state.khoaLichSuQRHienTai = taoKhoaNoiDungLichSuQR(
                taoBanGhiLichSuQR()
            );
            window.cmlDatBuocQR?.(1);
        } catch (error) {
            state.dangChinhSuaQR = false;
            state.idLichSuQRHienTai = "";
            state.maTheoDoiQRHienTai = "";
            state.thongBao(
                "Không thể mở mã QR để chỉnh sửa: " + error.message,
                "error"
            );
        }
    }

    // -------------------------------------------------
    // 13. SỰ KIỆN GIAO DIỆN
    // -------------------------------------------------


    return {
        laySVGChoLichSu,
        kiemTraDangNhapQR,
        taoBanGhiLichSuQR,
        datHenLuuLichSuQR,
        luuLichSuQRNgay,
        napQRDeChinhSua
    };
}
