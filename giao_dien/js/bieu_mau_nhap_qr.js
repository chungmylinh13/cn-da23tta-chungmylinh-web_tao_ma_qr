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
                placeholder: "Nhập hoặc dán nội dung văn bản...",
                help: "Khi dán văn bản có định dạng, mã QR sẽ mở trang hiển thị nội dung đó.",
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

const THE_DINH_DANG_CHO_PHEP = new Set([
    "A", "B", "BLOCKQUOTE", "BR", "CODE", "DEL", "DIV", "EM",
    "H1", "H2", "H3", "H4", "H5", "H6", "I", "LI", "OL",
    "P", "PRE", "S", "SPAN", "STRONG", "U", "UL"
]);
const THE_LOAI_BO_NOI_DUNG = new Set([
    "SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH",
    "FORM", "INPUT", "BUTTON", "TEMPLATE"
]);

function lamSachHTMLDan(node) {
    if (node.nodeType === Node.TEXT_NODE) {
        return document.createTextNode(node.textContent || "");
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    if (THE_LOAI_BO_NOI_DUNG.has(node.tagName)) return null;

    if (!THE_DINH_DANG_CHO_PHEP.has(node.tagName)) {
        const fragment = document.createDocumentFragment();
        node.childNodes.forEach((child) => {
            const cleanChild = lamSachHTMLDan(child);
            if (cleanChild) fragment.appendChild(cleanChild);
        });
        return fragment;
    }

    const element = document.createElement(node.tagName.toLowerCase());
    if (node.tagName === "A") {
        try {
            const url = new URL(node.getAttribute("href") || "");
            if (
                ["http:", "https:", "mailto:"].includes(url.protocol)
            ) {
                element.href = url.href;
                element.rel = "noopener noreferrer";
                element.target = "_blank";
            }
        } catch {
            // Bỏ liên kết không hợp lệ nhưng vẫn giữ lại nội dung chữ.
        }
    }

    const style = node.getAttribute("style");
    if (style) {
        const safeStyles = [];
        for (const [property, value] of style.split(";").map((rule) => {
            const separator = rule.indexOf(":");
            return separator < 0
                ? ["", ""]
                : [
                    rule.slice(0, separator).trim().toLowerCase(),
                    rule.slice(separator + 1).trim()
                ];
        })) {
            const safeValue =
                /^(#[\da-f]{3,8}|[a-z]+|rgba?\([\d.,%\s]+\))$/i.test(value) ||
                /^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i.test(value) ||
                /^[\w\s,"'-]{1,80}$/.test(value);
            if (
                safeValue &&
                ["color", "background-color", "font-size", "font-weight",
                    "font-style", "text-decoration", "font-family"].includes(property)
            ) {
                safeStyles.push(`${property}:${value}`);
            } else if (
                property === "line-height" &&
                /^\d+(?:\.\d+)?(?:px|pt|em|rem|%)?$/.test(value)
            ) {
                safeStyles.push(`${property}:${value}`);
            } else if (
                property === "list-style-type" &&
                ["disc", "circle", "square", "decimal", "lower-alpha",
                    "upper-alpha", "lower-roman", "upper-roman"].includes(value)
            ) {
                safeStyles.push(`${property}:${value}`);
            } else if (
                property === "text-align" &&
                ["left", "right", "center", "justify"].includes(value)
            ) {
                safeStyles.push(`${property}:${value}`);
            }
        }
        if (safeStyles.length) element.setAttribute("style", safeStyles.join(";"));
    }

    node.childNodes.forEach((child) => {
        const cleanChild = lamSachHTMLDan(child);
        if (cleanChild) element.appendChild(cleanChild);
    });
    return element;
}


export function taoTruongNhap(ctx, wrapper, field) {
        const label = document.createElement("label");
        label.htmlFor = "cml_" + field.id;
        label.className =
            "block text-sm font-medium text-slate-700 mb-2";
        label.textContent = field.label;

        let input;

        if (field.type === "textarea") {
            input = field.id === "duLieu"
                ? document.createElement("div")
                : document.createElement("textarea");
            if (input.tagName === "TEXTAREA") {
                input.rows = 6;
                input.maxLength = GIOI_HAN_VAN_BAN;
            } else {
                input.contentEditable = "true";
                input.setAttribute("role", "textbox");
                input.setAttribute("aria-multiline", "true");
                input.setAttribute("aria-label", field.label);
                input.dataset.qrRequired = String(Boolean(field.required));
                label.addEventListener("click", () => input.focus());
                Object.defineProperty(input, "value", {
                    configurable: true,
                    get() {
                        return this.innerText.replace(/\r\n/g, "\n");
                    },
                    set(value) {
                        this.textContent = String(value || "");
                        delete this.dataset.hasFormatting;
                    }
                });
                input.addEventListener("paste", (event) => {
                    event.preventDefault();
                    const clipboard = event.clipboardData;
                    const html = clipboard?.getData("text/html");
                    const fragment = document.createDocumentFragment();

                    if (html) {
                        const template = document.createElement("template");
                        template.innerHTML = html;
                        template.content.childNodes.forEach((node) => {
                            const cleanNode = lamSachHTMLDan(node);
                            if (cleanNode) fragment.appendChild(cleanNode);
                        });
                    } else {
                        const lines = (
                            clipboard?.getData("text/plain") || ""
                        ).replace(/\r\n?/g, "\n").split("\n");
                        lines.forEach((line, index) => {
                            if (index) fragment.appendChild(
                                document.createElement("br")
                            );
                            fragment.appendChild(
                                document.createTextNode(line)
                            );
                        });
                    }

                    const selection = window.getSelection();
                    if (!selection?.rangeCount) {
                        input.appendChild(fragment);
                    } else {
                        const range = selection.getRangeAt(0);
                        range.deleteContents();
                        range.insertNode(fragment);
                        range.collapse(false);
                        selection.removeAllRanges();
                        selection.addRange(range);
                    }
                    input.dispatchEvent(new Event("input", { bubbles: true }));
                });
                input.addEventListener("input", () => {
                    input.dataset.hasFormatting =
                        input.querySelector("*") ? "true" : "";
                });
            }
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
            if (input.isContentEditable) {
                input.dataset.placeholder = field.placeholder;
            }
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
            ctx.noiDungHTMLVanBanDaiCuoi = "";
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

    

    
