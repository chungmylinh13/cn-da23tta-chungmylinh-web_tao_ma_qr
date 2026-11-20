"use strict";

import { kiemTraURL } from "./xu_ly_noi_dung_qr.js";

export async function guiFileLenMayChu(
    endpoint,
    tenTruong,
    file,
    theoDoiTienDo = () => {}
) {
        const formData = new FormData();
        formData.append(tenTruong, file);

        const response = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", endpoint);
            xhr.withCredentials = true;

            xhr.upload.addEventListener("progress", event => {
                theoDoiTienDo({
                    loaded: event.loaded,
                    total: event.total,
                    lengthComputable: event.lengthComputable
                });
            });

            xhr.addEventListener("load", () => {
                resolve({
                    status: xhr.status,
                    ok: xhr.status >= 200 && xhr.status < 300,
                    text: xhr.responseText
                });
            });
            xhr.addEventListener("error", () => {
                reject(new Error("Không kết nối được máy chủ để tải tệp lên."));
            });
            xhr.addEventListener("abort", () => {
                reject(new Error("Tải tệp lên đã bị hủy."));
            });

            xhr.send(formData);
        });

        let data = {};
        try {
            data = response.text ? JSON.parse(response.text) : {};
        } catch {
            data = {};
        }

        if (!response.ok || !data.thanhCong || !data.url) {
            throw new Error(
                data.thongBao ||
                `Không tải được tệp lên máy chủ (HTTP ${response.status}).`
            );
        }

        return kiemTraURL(data.url, "URL tệp đã tải lên");
    }

    export function taoNutTaiFile(text, iconClass) {
        const button = document.createElement("button");
        button.type = "button";
        button.className =
            "w-full rounded-xl bg-purple-600 hover:bg-purple-700 " +
            "text-white font-semibold py-3 px-4 transition";

        const icon = document.createElement("i");
        icon.className = iconClass + " mr-2";

        button.append(icon, document.createTextNode(text));

        return button;
    }

    export function taoKhuVucTaiTep(ctx, loai) {
        const laAnh = loai === "image";
        const wrapper = document.createElement("div");
        wrapper.className = "space-y-4";
        const input = document.createElement("input");
        input.type = "file";
        input.multiple = laAnh;
        input.id = laAnh ? "cml_fileHinhAnh" : "cml_filePDF";
        input.accept = laAnh ? "image/jpeg,image/png,image/webp,image/gif" : ".pdf,application/pdf";
        input.className = "hidden";

      
        const drop = document.createElement("div");
        drop.className = "rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/60 p-6 text-center transition";
        drop.innerHTML = `<i class="fa-solid ${laAnh ? "fa-images" : "fa-file-pdf"} text-3xl text-purple-500"></i>
            <p class="mt-2 font-semibold text-slate-700">${laAnh ? "Chọn hoặc tải ảnh lên" : "Chọn hoặc tải tệp PDF lên"}</p>
            <p class="mt-1 text-xs text-slate-500">${laAnh ? "JPG, PNG, WEBP hoặc GIF · tối đa 10 MB/ảnh" : "PDF · tối đa 20 MB"}</p>`;
        const tenTep = document.createElement("p");
        tenTep.className = "text-sm text-slate-600 break-words";
        tenTep.id = laAnh ? "cml_tenHinhAnh" : "cml_tenTepPDF";
        tenTep.textContent = laAnh ? "Chưa chọn ảnh." : "Chưa chọn file PDF.";
        const tienDo = document.createElement("div");
        tienDo.className = "hidden space-y-2";
        tienDo.setAttribute("aria-live", "polite");
        const thanhTienDo = document.createElement("div");
        thanhTienDo.className = "h-2.5 overflow-hidden rounded-full bg-slate-200";
        thanhTienDo.setAttribute("role", "progressbar");
        thanhTienDo.setAttribute("aria-label", laAnh ? "Tiến trình tải ảnh" : "Tiến trình tải PDF");
        thanhTienDo.setAttribute("aria-valuemin", "0");
        thanhTienDo.setAttribute("aria-valuemax", "100");
        const phanTienDo = document.createElement("div");
        phanTienDo.className = "h-full w-0 rounded-full bg-purple-600 transition-all duration-150";
        thanhTienDo.appendChild(phanTienDo);
        const trangThaiTienDo = document.createElement("p");
        trangThaiTienDo.className = "text-sm text-slate-600";
        tienDo.append(thanhTienDo, trangThaiTienDo);
        const previews = document.createElement("div");
        previews.className = laAnh
            ? "grid grid-cols-2 sm:grid-cols-3 gap-3"
            : "grid grid-cols-1 gap-3";

        function capNhatTienDo(phanTram, thongBao, hoanTat = false, thatBai = false) {
            const giaTri = Math.max(0, Math.min(100, Math.round(phanTram)));
            tienDo.classList.remove("hidden");
            phanTienDo.style.width = giaTri + "%";
            phanTienDo.classList.toggle("bg-green-600", hoanTat);
            phanTienDo.classList.toggle("bg-red-600", thatBai);
            phanTienDo.classList.toggle("bg-purple-600", !hoanTat && !thatBai);
            thanhTienDo.setAttribute("aria-valuenow", String(giaTri));
            trangThaiTienDo.textContent = thongBao;
            trangThaiTienDo.classList.toggle("text-green-700", hoanTat);
            trangThaiTienDo.classList.toggle("text-red-600", thatBai);
            trangThaiTienDo.classList.toggle("text-slate-600", !hoanTat && !thatBai);
        }
        
        drop.addEventListener("click", () => input.click());
        ["dragenter","dragover"].forEach(type => drop.addEventListener(type, e => {
            e.preventDefault(); e.stopPropagation(); drop.classList.add("ring-2","ring-purple-500");
        }));
        ["dragleave","drop"].forEach(type => drop.addEventListener(type, e => {
            e.preventDefault(); e.stopPropagation(); drop.classList.remove("ring-2","ring-purple-500");
        }));
        drop.addEventListener("drop", e => xuLyDanhSachTep(e.dataTransfer.files));
        input.addEventListener("change", () => xuLyDanhSachTep(input.files));

        async function xuLyDanhSachTep(danhSach) {
            const files = Array.from(danhSach || []);
            if (!files.length) return;
            const yeuCauTaiTep = ctx.yeuCauMoiNhat;
            if (laAnh && ctx.danhSachURLHinhAnh.length + files.length > 30) {
                ctx.thongBao("Mỗi bộ sưu tập tối đa 30 ảnh. Hãy giảm số ảnh được chọn.", "error");
                input.value = "";
                return;
            }
            if (!laAnh && files.length !== 1) {
                ctx.thongBao("Vui lòng chọn một file PDF mỗi lần.", "error"); return;
            }
            const hopLe = files.filter(file => {
                const okType = laAnh
                    ? ["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)
                    : file.type === "application/pdf" && file.name.toLowerCase().endsWith(".pdf");
                const okSize = file.size > 0 && file.size <= (laAnh ? ctx.GIOI_HAN_ANH : ctx.GIOI_HAN_PDF);
                if (!okType || !okSize) ctx.thongBao(`Không thể chọn ${file.name}: kiểm tra định dạng và dung lượng.`, "error");
                return okType && okSize;
            });
            if (!hopLe.length) { input.value = ""; return; }
           
            const uploaded = [];
            const tongDungLuong = hopLe.reduce((tong, file) => tong + file.size, 0);
            let dungLuongDaTai = 0;
            let dangTaoQR = false;
            try {
                for (const [index, file] of hopLe.entries()) {
                    capNhatTienDo(
                        tongDungLuong ? dungLuongDaTai / tongDungLuong * 100 : 0,
                        `Đang tải ${laAnh ? "ảnh" : "PDF"} ${index + 1}/${hopLe.length}: ${file.name}`
                    );
                    const previewUrl = URL.createObjectURL(file);
                    if (laAnh) {
                        const img = document.createElement("img");
                        img.src = previewUrl; img.alt = file.name;
                        img.dataset.objectUrl = previewUrl;
                        img.className = "w-full h-52 rounded-xl border object-contain bg-white";
                        previews.appendChild(img);
                    } else {
                        const frame = document.createElement("iframe");
                        frame.src = previewUrl; frame.title = "Xem trước PDF";
                        frame.dataset.objectUrl = previewUrl;
                        frame.className = "w-full h-[36rem] rounded-xl border";
                        previews.appendChild(frame);
                    }
                    const url = await ctx.guiFileLenMayChu(
                        laAnh ? "/api/hinh-anh-qr" : "/api/pdf-qr",
                        laAnh ? "hinhAnh" : "pdfFile",
                        file,
                        ({ loaded, total, lengthComputable }) => {
                            if (yeuCauTaiTep !== ctx.yeuCauMoiNhat) return;
                            const tiLeTep = lengthComputable && total
                                ? Math.min(1, loaded / total)
                                : 0;
                            const phanTram = tongDungLuong
                                ? (dungLuongDaTai + file.size * tiLeTep) /
                                    tongDungLuong * 100
                                : 0;
                            capNhatTienDo(
                                phanTram,
                                `Đang tải ${laAnh ? "ảnh" : "PDF"} ${index + 1}/${hopLe.length}: ${file.name}`
                            );
                        }
                    );
                    if (yeuCauTaiTep !== ctx.yeuCauMoiNhat) return;
                    uploaded.push({file,url});
                    dungLuongDaTai += file.size;
                    capNhatTienDo(
                        tongDungLuong ? dungLuongDaTai / tongDungLuong * 100 : 100,
                        `Đã tải lên ${index + 1}/${hopLe.length} tệp. Đang hoàn tất...`
                    );
                }
                tienDo.classList.add("hidden");
                tenTep.textContent = uploaded.map(x => x.file.name).join(", ");
                const last = uploaded[uploaded.length - 1];
                if (laAnh) {
                    // Chỉ cập nhật danh sách hiện tại sau khi máy chủ tạo bộ sưu tập thành công.
                    // Tránh làm mất trạng thái hoặc cộng trùng URL nếu API trả lỗi.
                    const danhSachTam = [...new Set([
                        ...ctx.danhSachURLHinhAnh,
                        ...uploaded.map(x => x.url)
                    ])];

                    let response;
                    try {
                        response = await fetch("/api/hinh-anh-qr/bo-suu-tap", {
                            method: "POST",
                            credentials: "same-origin",
                            headers: { "Content-Type": "application/json", "Accept": "application/json" },
                            body: JSON.stringify({ danhSachURL: danhSachTam })
                        });
                    } catch (networkError) {
                        throw new Error("Không kết nối được API tạo bộ sưu tập ảnh. Hãy kiểm tra máy chủ đang chạy. " + networkError.message);
                    }

                    const responseText = await response.text();
                    if (yeuCauTaiTep !== ctx.yeuCauMoiNhat) return;
                    let data = {};
                    try {
                        data = responseText ? JSON.parse(responseText) : {};
                    } catch {
                        // Thường gặp khi máy chủ trả về trang HTML 404/500 thay vì JSON.
                    }

                    if (!response.ok || data.thanhCong !== true || typeof data.url !== "string") {
                        const chiTiet = data.thongBao || data.message ||
                            (responseText && responseText.trim().startsWith("<")
                                ? "Máy chủ trả về HTML thay vì JSON. Có thể Backend chưa cập nhật hoặc API chưa được khai báo."
                                : "Máy chủ không trả về đường dẫn bộ sưu tập.");
                        throw new Error(`API tạo bộ sưu tập trả HTTP ${response.status}: ${chiTiet}`);
                    }

                    ctx.urlHinhAnhHienTai = ctx.kiemTraURL(
                        data.url,
                        "Đường dẫn trình chiếu hình ảnh"
                    );
                    ctx.danhSachURLHinhAnh = danhSachTam;
                } else {
                    ctx.urlPDFHienTai = last.url;
                    const link = document.createElement("a");
                    link.href = ctx.urlPDFHienTai; link.target = "_blank"; link.rel = "noopener noreferrer";
                    link.className = "text-purple-700 font-semibold"; link.textContent = "Mở và đọc PDF";
                    wrapper.querySelector("[data-pdf-link]")?.remove();
                    link.dataset.pdfLink = "true"; wrapper.appendChild(link);
                }
                const yeuCauTaoQR = ctx.yeuCauMoiNhat;
                dangTaoQR = true;
                await ctx.taoQRTuBieuMau(true);
                if (ctx.yeuCauMoiNhat !== yeuCauTaoQR + 1) return;
                if (!(await ctx.luuLichSuQRNgay())) return;
                if (ctx.yeuCauMoiNhat !== yeuCauTaoQR + 1) return;
                window.cmlHopThoai.thongBaoGoc("Đã tải xong.");
            } catch (error) {
                if (!dangTaoQR && yeuCauTaiTep !== ctx.yeuCauMoiNhat) return;
                capNhatTienDo(
                    tongDungLuong ? dungLuongDaTai / tongDungLuong * 100 : 0,
                    "Tải tệp thất bại: " + error.message,
                    false,
                    true
                );
                ctx.thongBao("Lỗi tải tệp: " + error.message, "error");
            } finally {
                previews.querySelectorAll("[data-object-url]").forEach((element) => {
                    const objectUrl = element.dataset.objectUrl;
                    if (objectUrl) URL.revokeObjectURL(objectUrl);
                    delete element.dataset.objectUrl;
                });
                input.value = "";
            }
        }
        wrapper.append(input, drop, tenTep, tienDo, previews);
        ctx.formContainer.appendChild(wrapper); 
    }

   
