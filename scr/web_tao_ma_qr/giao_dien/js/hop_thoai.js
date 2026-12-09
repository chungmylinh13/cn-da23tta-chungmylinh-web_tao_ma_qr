"use strict";

(() => {
    let hangDoi = Promise.resolve();
    let toastTimer;

    function hienHopThoai(loai, message, value = "") {
        return new Promise((resolve) => {
            const overlay = document.createElement("div");
            overlay.className = "cml-dialog-overlay";
            overlay.setAttribute("role", "presentation");

            const dialog = document.createElement("section");
            dialog.className = "cml-dialog";
            dialog.setAttribute("role", "dialog");
            dialog.setAttribute("aria-modal", "true");
            dialog.setAttribute("aria-labelledby", "cml-dialog-title");

            const title = document.createElement("h2");
            title.id = "cml-dialog-title";
            title.className = "cml-dialog-title";
            title.textContent = loai === "confirm"
                ? "Xác nhận"
                : loai === "prompt"
                    ? "Nhập thông tin"
                    : loai === "error"
                        ? "Có lỗi xảy ra"
                        : loai === "success"
                            ? "Thành công"
                            : "Thông báo";

            const content = document.createElement("p");
            content.className = "cml-dialog-message";
            content.textContent = message;
            dialog.append(title, content);

            let input;
            if (loai === "prompt") {
                input = document.createElement("input");
                input.className = "cml-dialog-input";
                input.type = "text";
                input.value = value;
                input.maxLength = 200;
                dialog.appendChild(input);
            }

            const actions = document.createElement("div");
            actions.className = "cml-dialog-actions";

            const close = (result) => {
                document.removeEventListener("keydown", handleKeydown);
                overlay.remove();
                resolve(result);
            };
            const handleKeydown = (event) => {
                if (event.key === "Escape") {
                    close(loai === "prompt" ? null : loai === "confirm" ? false : true);
                } else if (event.key === "Enter" && loai !== "alert") {
                    event.preventDefault();
                    close(loai === "prompt" ? input.value : true);
                }
            };

            if (loai !== "alert") {
                const cancel = document.createElement("button");
                cancel.type = "button";
                cancel.className = "cml-dialog-button cml-dialog-cancel";
                cancel.textContent = "Hủy";
                cancel.addEventListener("click", () => {
                    close(loai === "prompt" ? null : false);
                });
                actions.appendChild(cancel);
            }

            const accept = document.createElement("button");
            accept.type = "button";
            accept.className = "cml-dialog-button cml-dialog-accept";
            accept.textContent = loai === "confirm"
                ? "Đồng ý"
                : loai === "prompt"
                    ? "Lưu"
                    : "Đóng";
            accept.addEventListener("click", () => {
                close(loai === "prompt" ? input.value : true);
            });
            actions.appendChild(accept);
            dialog.appendChild(actions);
            overlay.appendChild(dialog);
            overlay.addEventListener("click", (event) => {
                if (event.target === overlay && loai !== "alert") {
                    close(loai === "prompt" ? null : false);
                }
            });
            document.addEventListener("keydown", handleKeydown);
            document.body.appendChild(overlay);
            (input || accept).focus();
        });
    }

    function xepHopThoai(loai, message, value) {
        const ketQua = hangDoi.then(() =>
            hienHopThoai(loai, String(message ?? ""), value)
        );
        hangDoi = ketQua.then(() => undefined, () => undefined);
        return ketQua;
    }

    function hienToast(message) {
        let toast = document.getElementById("cmlToastThongBao");
        if (!toast) {
            toast = document.createElement("div");
            toast.id = "cmlToastThongBao";
            toast.className = "cml-toast";
            toast.setAttribute("role", "status");
            toast.setAttribute("aria-live", "polite");
            document.body.appendChild(toast);
        }

        toast.textContent = String(message ?? "");
        toast.classList.add("cml-toast-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("cml-toast-visible");
        }, 4000);
    }

    window.cmlHopThoai = {
        thongBao: (message) => xepHopThoai("alert", message),
        xacNhan: (message) => xepHopThoai("confirm", message),
        nhap: (message, value = "") => xepHopThoai("prompt", message, value),
        thongBaoGoc: hienToast
    };

    window.alert = (message) => window.cmlHopThoai.thongBao(message);

    const style = document.createElement("style");
    style.textContent = `
        .cml-dialog-overlay {
            position: fixed;
            inset: 0;
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgb(15 23 42 / 55%);
        }
        .cml-dialog {
            width: min(100%, 420px);
            padding: 24px;
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            background: #fff;
            box-shadow: 0 24px 60px rgb(15 23 42 / 25%);
            color: #1e293b;
            font-family: Inter, Arial, sans-serif;
        }
        .cml-dialog-title {
            margin: 0;
            font-size: 18px;
            font-weight: 700;
        }
        .cml-dialog-message {
            margin: 12px 0 20px;
            color: #475569;
            font-size: 14px;
            line-height: 1.6;
            white-space: pre-wrap;
        }
        .cml-dialog-input {
            box-sizing: border-box;
            width: 100%;
            margin: 0 0 20px;
            padding: 10px 12px;
            border: 1px solid #cbd5e1;
            border-radius: 9px;
            font: inherit;
        }
        .cml-dialog-input:focus {
            outline: 2px solid #9333ea;
            outline-offset: 1px;
        }
        .cml-dialog-actions {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
        }
        .cml-dialog-button {
            min-width: 84px;
            padding: 9px 16px;
            border: 0;
            border-radius: 9px;
            cursor: pointer;
            font: inherit;
            font-weight: 600;
        }
        .cml-dialog-cancel {
            background: #f1f5f9;
            color: #334155;
        }
        .cml-dialog-accept {
            background: #7e22ce;
            color: #fff;
        }
        .cml-dialog-accept:hover {
            background: #6b21a8;
        }
        .cml-toast {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10001;
            max-width: min(360px, calc(100vw - 40px));
            padding: 14px 18px;
            border: 1px solid #86efac;
            border-radius: 12px;
            background: #f0fdf4;
            box-shadow: 0 12px 30px rgb(15 23 42 / 16%);
            color: #166534;
            font: 600 14px/1.5 Inter, Arial, sans-serif;
            opacity: 0;
            pointer-events: none;
            transform: translateY(-8px);
            transition: opacity .2s ease, transform .2s ease;
        }
        .cml-toast-visible {
            opacity: 1;
            transform: translateY(0);
        }
    `;
    document.head.appendChild(style);
})();
