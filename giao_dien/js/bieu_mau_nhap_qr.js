"use strict";

export const GIOI_HAN_VAN_BAN = 2 * 1024 * 1024;

export const GIOI_HAN_ANH = 10 * 1024 * 1024;

export const GIOI_HAN_PDF = 20 * 1024 * 1024;

export const GIOI_HAN_QR_TRUC_TIEP = 700;

export const CAU_HINH = {
        url: {
            title: "Nhập liên kết URL",
            desc: "Mã QR sẽ mở trang web khi được quét.",
            icon: "fa-solid fa-link",
            fields: [{
                id: "duLieu",
                label: "Địa chỉ website",
                type: "url",
                placeholder: "https://example.com",
                required: true
            }]
        },

        text: {
            title: "Nhập văn bản",
            desc: "Nhập văn bản tiếng Việt hoặc đoạn văn dài.",
            icon: "fa-solid fa-align-left",
            fields: [{
                id: "duLieu",
                label: "Nội dung văn bản",
                type: "textarea",
                placeholder: "Nhập nội dung bạn muốn tạo mã QR...",
                required: true
            }]
        },

        image: {
            title: "Tạo QR hình ảnh",
            desc: "Tải ảnh lên máy chủ để tạo mã QR chứa đường dẫn ảnh.",
            icon: "fa-regular fa-image",
            fields: []
        },

        pdf: {
            title: "Tạo QR tài liệu PDF",
            desc: "Tải PDF lên máy chủ để tạo mã QR mở tài liệu.",
            icon: "fa-solid fa-file-pdf",
            fields: []
        },

        zalo: {
            title: "Tạo QR Zalo",
            desc: "Tạo mã QR dẫn đến tài khoản Zalo.",
            icon: "fa-solid fa-comment-dots",
            fields: [{
                id: "duLieu",
                label: "Số điện thoại Zalo",
                type: "tel",
                placeholder: "0912345678 hoặc +84912345678",
                required: true,
                help: "Chỉ nhập số điện thoại Việt Nam đã đăng ký Zalo."
            }]
        },

        wifi: {
            title: "Tạo QR Wi-Fi",
            desc: "Quét mã để kết nối Wi-Fi trên thiết bị hỗ trợ.",
            icon: "fa-solid fa-wifi",
            fields: [
                {
                    id: "tenWifi",
                    label: "Tên mạng Wi-Fi (SSID)",
                    type: "text",
                    placeholder: "Tên mạng Wi-Fi",
                    required: true
                },
                {
                    id: "matKhauWifi",
                    label: "Mật khẩu Wi-Fi",
                    type: "password",
                    placeholder: "Nhập mật khẩu Wi-Fi"
                },
                {
                    id: "baoMatWifi",
                    label: "Kiểu bảo mật",
                    type: "select",
                    required: true,
                    options: [
                        { value: "WPA", label: "WPA / WPA2 / WPA3" },
                        { value: "WEP", label: "WEP" },
                        { value: "nopass", label: "Không có mật khẩu" }
                    ]
                },
            ]
        },

        vcard: {
            title: "Tạo QR thông tin liên hệ",
            desc: "Quét mã để lưu thông tin liên hệ vào danh bạ.",
            icon: "fa-solid fa-address-card",
            fields: [
                {
                    id: "hoTenLienHe",
                    label: "Họ và tên",
                    type: "text",
                    placeholder: "Nguyễn Văn An",
                    required: true
                },
                {
                    id: "soDienThoaiLienHe",
                    label: "Số điện thoại",
                    type: "tel",
                    placeholder: "0912345678"
                },
                {
                    id: "emailLienHe",
                    label: "Email",
                    type: "email",
                    placeholder: "email@example.com",
                    help: "Nhập ít nhất số điện thoại hoặc email."
                }
            ]
        },

        youtube: {
            title: "Tạo QR YouTube",
            desc: "Tạo mã QR dẫn đến video hoặc kênh YouTube.",
            icon: "fa-brands fa-youtube",
            fields: [{
                id: "duLieu",
                label: "URL video hoặc kênh YouTube",
                type: "url",
                placeholder: "https://www.youtube.com/watch?v=...",
                required: true
            }]
        },

        forms: {
            title: "Tạo QR Google Forms",
            desc: "Quét mã để mở biểu mẫu Google Forms.",
            icon: "fa-solid fa-clipboard-list",
            fields: [{
                id: "duLieu",
                label: "Liên kết Google Forms",
                type: "url",
                placeholder: "https://forms.gle/...",
                required: true
            }]
        }
    };


export function taoTruongNhap(ctx, wrapper, field) {
        const label = document.createElement("label");
        label.htmlFor = "cml_" + field.id;
        label.className =
            "block text-sm font-medium text-slate-700 mb-2";
        label.textContent = field.label;

        let input;

        if (field.type === "textarea") {
            input = document.createElement("textarea");
            input.rows = 6;
            input.maxLength = GIOI_HAN_VAN_BAN;
            input.className = "input-chuan w-full resize-y";
        } else if (field.type === "select") {
            input = document.createElement("select");
            input.className = "input-chuan w-full";

            (field.options || []).forEach((option) => {
                const opt = document.createElement("option");
                opt.value = option.value;
                opt.textContent = option.label;
                input.appendChild(opt);
            });
        } else if (field.type === "checkbox") {
            input = document.createElement("input");
            input.type = "checkbox";
            input.className = "h-4 w-4 accent-purple-600";
        } else {
            input = document.createElement("input");
            input.type = field.type || "text";
            input.autocomplete = "off";
            input.className = "input-chuan w-full";
        }

        input.id = "cml_" + field.id;
        input.required = Boolean(field.required);

        if (field.placeholder) {
            input.placeholder = field.placeholder;
        }

        if (field.id === "duLieu") {
            input.setAttribute("data-qr-main-input", "true");
        }

        let truongNhap = input;

        if (field.id === "matKhauWifi") {
            wrapper.classList.add("wifi-password-field");
            const khungMatKhau = document.createElement("div");
            khungMatKhau.className = "relative";
            input.classList.add("pr-12");

            const nutHienMatKhau = document.createElement("button");
            nutHienMatKhau.type = "button";
            nutHienMatKhau.className =
                "absolute right-3 top-1/2 -translate-y-1/2 " +
                "p-2 text-slate-500 hover:text-purple-700";
            nutHienMatKhau.setAttribute(
                "aria-label",
                "Hiện mật khẩu Wi-Fi"
            );
            nutHienMatKhau.setAttribute("aria-pressed", "false");
            nutHienMatKhau.innerHTML =
                '<i class="fa-regular fa-eye" aria-hidden="true"></i>';
            nutHienMatKhau.addEventListener("click", () => {
                const hienMatKhau = input.type === "password";
                input.type = hienMatKhau ? "text" : "password";
                nutHienMatKhau.setAttribute(
                    "aria-label",
                    hienMatKhau ? "Ẩn mật khẩu Wi-Fi" : "Hiện mật khẩu Wi-Fi"
                );
                nutHienMatKhau.setAttribute(
                    "aria-pressed",
                    String(hienMatKhau)
                );
                nutHienMatKhau.innerHTML =
                    `<i class="fa-regular ${
                        hienMatKhau ? "fa-eye-slash" : "fa-eye"
                    }" aria-hidden="true"></i>`;
            });
            khungMatKhau.append(input, nutHienMatKhau);
            truongNhap = khungMatKhau;
        }

        if (field.type === "checkbox") {
            const line = document.createElement("div");
            line.className = "flex items-center gap-3";
            line.append(input, label);
            wrapper.appendChild(line);
        } else {
            wrapper.appendChild(label);
            wrapper.appendChild(truongNhap);
        }

        if (field.help) {
            const help = document.createElement("p");
            help.className = "text-xs text-slate-500 mt-2";
            help.textContent = field.help;
            wrapper.appendChild(help);
        }

        const xuLyThayDoi = () => {
            if (field.id === "baoMatWifi") {
                const password = document.getElementById("cml_matKhauWifi");
                if (password) {
                    const wrap = password.closest(".wifi-password-field");
                    const hidden = input.value === "nopass";
                    if (wrap) wrap.style.display = hidden ? "none" : "";
                    password.required = !hidden;
                    if (hidden) {
                        password.value = "";
                        password.type = "password";
                        const toggle = password.parentElement.querySelector(
                            'button[aria-label="Ẩn mật khẩu Wi-Fi"]'
                        );
                        if (toggle) {
                            toggle.setAttribute(
                                "aria-label",
                                "Hiện mật khẩu Wi-Fi"
                            );
                            toggle.setAttribute("aria-pressed", "false");
                            toggle.innerHTML =
                                '<i class="fa-regular fa-eye" aria-hidden="true"></i>';
                        }
                    }
                }
            }
            ctx.xuLyThayDoiNoiDung();
        };

        if (field.type === "select" || field.type === "checkbox") {
            input.addEventListener("change", xuLyThayDoi);
        } else {
            input.addEventListener("input", xuLyThayDoi);
        }
    }

import { taoKhuVucTaiTep } from "./tai_tep_qr.js?v=20261120-6";

    export function giaiPhongPreview(wrapper) {
        if (!wrapper?.dataset.previewUrl) return;

        URL.revokeObjectURL(wrapper.dataset.previewUrl);
        delete wrapper.dataset.previewUrl;
    }

    export function taoBieuMau(ctx, tab) {
        const $ = ctx.$;

        if (!ctx.CAU_HINH[tab]) return;

        clearTimeout(ctx.boHenVanBanDai);
        clearTimeout(ctx.boHenLuuLichSu);

        // Hủy kết quả tạo QR đang chờ.
        ctx.yeuCauMoiNhat++;

        // Giải phóng URL xem trước của các tệp cũ.
        ctx.formContainer.querySelectorAll("[data-preview-url]").forEach(
            (element) => giaiPhongPreview(element)
        );

        const doiLoaiQR = ctx.tabHienTai !== tab;
        if (doiLoaiQR && ctx.tenMaQR) {
            ctx.tenMaQR.value = "";
        }

        if (doiLoaiQR) {
            ctx.urlHinhAnhHienTai = "";
            ctx.danhSachURLHinhAnh = [];
            ctx.urlPDFHienTai = "";
            ctx.urlVanBanDaiHienTai = "";
            ctx.noiDungVanBanDaiCuoi = "";
        }

        ctx.tabHienTai = tab;
        ctx.duLieuQR = "";
        ctx.duLieuGocQR = "";
        ctx.noiDungGocQR = "";
        if (!ctx.dangChinhSuaQR) {
            ctx.maTheoDoiQRHienTai = "";
            ctx.khoaTheoDoiQRHienTai = "";
            ctx.idLichSuQRHienTai = "";
            ctx.khoaLichSuQRHienTai = "";
        } else {
            ctx.khoaTheoDoiQRHienTai = "";
            ctx.khoaLichSuQRHienTai = "";
        }

        ctx.xoaQRPreview();
        ctx.formContainer.replaceChildren();

        const config = ctx.CAU_HINH[tab];

        if ($("formIcon")) {
            $("formIcon").innerHTML = `<i class="${config.icon}"></i>`;
        }

        if ($("formTitle")) $("formTitle").textContent = config.title;
        if ($("formDesc")) $("formDesc").textContent = config.desc;

        config.fields.forEach((field) => {
            const wrapper = document.createElement("div");
            taoTruongNhap({ xuLyThayDoiNoiDung: ctx.xuLyThayDoiNoiDung }, wrapper, field);
            ctx.formContainer.appendChild(wrapper);
        });

        if (tab === "image" || tab === "pdf") {
            taoKhuVucTaiTep(ctx, tab);
        }

        ctx.tabsContainer.querySelectorAll("[data-tab]").forEach((button) => {
            const active = button.dataset.tab === tab;

            button.classList.toggle("active", active);

            if (active) {
                button.setAttribute("aria-current", "page");
            } else {
                button.removeAttribute("aria-current");
            }
        });

        ctx.taoQRTuBieuMau(false);
    }

    // -------------------------------------------------
    // 10. TẢI SVG VÀ PNG
    // -------------------------------------------------

    

    
