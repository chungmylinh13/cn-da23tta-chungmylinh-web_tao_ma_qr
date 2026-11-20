"use strict";

export function layTenFile(extension, tenMaQR, tabHienTai) {
        let name = tenMaQR?.value.trim() || "CML-QR-" + tabHienTai;

        name = name
            .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
            .replace(/\s+/g, "_")
            .slice(0, 80);

        return name + "." + extension;
    }

export function taiBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");

        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    export function laySVGDaTao(state) {
        const svg = state.qrContainer.querySelector("svg");

        if (!svg || !state.duLieuQR) {
            throw new Error("Vui lòng tạo mã QR trước khi tải xuống.");
        }

        const clone = svg.cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

        
        // Chèn logo vào chính giữa phần mã QR,
        // không căn giữa theo toàn bộ khung SVG.
        const logoData = window.cmlLayLogoDataQR?.();

        if (logoData) {
            const box = (clone.getAttribute("viewBox") || "0 0 300 300")
                .trim()
                .split(/[ ,]+/)
                .map(Number);

            const x0 = box[0] || 0;
            const y0 = box[1] || 0;
            const w = box[2] || 300;
            const h = box[3] || 300;

            // Tính tâm theo SVG QR gốc trước khi nối thêm phần khung bên dưới.
            const tamX = x0 + w / 2;
            const tamY = y0 + h / 2;

            const ratio =
                Number(
                    document.getElementById("kichThuocLogoQR")?.value || 18
                ) / 100;

            const logoSize = Math.min(w, h) * ratio;
            const logoX = tamX - logoSize / 2;
            const logoY = tamY - logoSize / 2;

            const ns = "http://www.w3.org/2000/svg";

            const back = document.createElementNS(ns, "rect");
            back.setAttribute("x", String(logoX));
            back.setAttribute("y", String(logoY));
            back.setAttribute("width", String(logoSize));
            back.setAttribute("height", String(logoSize));
            back.setAttribute("rx", String(logoSize * 0.08));
            back.setAttribute("fill", state.bgColor?.value || "#ffffff");

            const image = document.createElementNS(ns, "image");
            image.setAttribute("x", String(logoX));
            image.setAttribute("y", String(logoY));
            image.setAttribute("width", String(logoSize));
            image.setAttribute("height", String(logoSize));
            image.setAttribute("preserveAspectRatio", "xMidYMid meet");
            image.setAttribute("href", logoData);

            clone.append(back, image);
        }


        const kieuKhung = window.cmlLayKieuKhungQR?.() || "none";
        if (kieuKhung === "none") {
            return new XMLSerializer().serializeToString(clone);
        }

        const ns = "http://www.w3.org/2000/svg";
        const khungXemTruoc = document.getElementById("khungXemTruocQR");
        const chuKhungXemTruoc = document.getElementById(
            "chuKhungXemTruocQR"
        );
        const styleKhung = khungXemTruoc
            ? getComputedStyle(khungXemTruoc)
            : null;
        const styleChuKhung = chuKhungXemTruoc
            ? getComputedStyle(chuKhungXemTruoc)
            : null;
        const viewBox = (clone.getAttribute("viewBox") || "0 0 300 300")
            .trim()
            .split(/[ ,]+/)
            .map(Number);
        const x0 = viewBox[0] || 0;
        const y0 = viewBox[1] || 0;
        const width = viewBox[2] || 300;
        const height = viewBox[3] || 300;
        const renderedWidth = svg.getBoundingClientRect().width;
        const scale = renderedWidth > 0 ? width / renderedWidth : width / 284;
        const px = (value) => (parseFloat(value) || 0) * scale;
        const paddingTop = px(styleKhung?.paddingTop || "14px");
        const paddingRight = px(styleKhung?.paddingRight || "14px");
        const paddingBottom = px(styleKhung?.paddingBottom || "14px");
        const paddingLeft = px(styleKhung?.paddingLeft || "14px");
        const borderTop = px(styleKhung?.borderTopWidth || "3px");
        const borderRight = px(styleKhung?.borderRightWidth || "3px");
        const borderBottom = px(styleKhung?.borderBottomWidth || "3px");
        const borderLeft = px(styleKhung?.borderLeftWidth || "3px");
        const labelFontSize = px(styleChuKhung?.fontSize || "13px");
        const labelPaddingTop = px(styleChuKhung?.paddingTop || "8px");
        const labelPaddingBottom = px(styleChuKhung?.paddingBottom || "8px");
        const labelText = chuKhungXemTruoc?.textContent.trim() || "";
        const coNhan = Boolean(
            labelText && chuKhungXemTruoc && !chuKhungXemTruoc.hidden
        );
        const labelHeight = coNhan
            ? labelPaddingTop + labelFontSize * 1.2 + labelPaddingBottom
            : 0;
        const frameWidth =
            width + paddingLeft + paddingRight + borderLeft + borderRight;
        const frameHeight =
            height +
            paddingTop +
            paddingBottom +
            borderTop +
            borderBottom +
            labelHeight;
        const qrX = borderLeft + paddingLeft;
        const qrY = borderTop + paddingTop;
        const composite = document.createElementNS(ns, "svg");
        composite.setAttribute("xmlns", ns);
        composite.setAttribute("width", String(frameWidth));
        composite.setAttribute("height", String(frameHeight));
        composite.setAttribute("viewBox", `0 0 ${frameWidth} ${frameHeight}`);
        composite.setAttribute("role", "img");
        composite.setAttribute("aria-label", "Mã QR có khung");

        const backgroundColor =
            styleKhung?.backgroundColor || "rgb(255, 255, 255)";
        if (!backgroundColor.endsWith(", 0)")) {
            const background = document.createElementNS(ns, "rect");
            background.setAttribute("width", String(frameWidth));
            background.setAttribute("height", String(frameHeight));
            background.setAttribute("fill", backgroundColor);
            composite.appendChild(background);
        }

        clone.setAttribute("x", String(qrX));
        clone.setAttribute("y", String(qrY));
        clone.setAttribute("width", String(width));
        clone.setAttribute("height", String(height));
        clone.setAttribute("viewBox", `${x0} ${y0} ${width} ${height}`);
        clone.removeAttribute("style");
        composite.appendChild(clone);

        const borderColor =
            styleKhung?.borderTopColor || state.qrColor?.value || "#000000";
        const borderRadius = px(styleKhung?.borderTopLeftRadius || "0");
        const borderWidths = [
            borderTop,
            borderRight,
            borderBottom,
            borderLeft
        ];
        if (borderWidths.some((border) => border > 0)) {
            const uniformBorder = borderWidths.every(
                (widthValue) => widthValue === borderTop
            );
            if (uniformBorder) {
                const border = document.createElementNS(ns, "rect");
                border.setAttribute("x", String(borderLeft / 2));
                border.setAttribute("y", String(borderTop / 2));
                border.setAttribute("width", String(frameWidth - borderLeft));
                border.setAttribute("height", String(frameHeight - borderTop));
                border.setAttribute("fill", "none");
                border.setAttribute("stroke", borderColor);
                border.setAttribute("stroke-width", String(borderTop));
                if (borderRadius > 0) {
                    border.setAttribute("rx", String(borderRadius));
                }
                if (styleKhung?.borderTopStyle === "dashed") {
                    border.setAttribute(
                        "stroke-dasharray",
                        `${borderTop * 3} ${borderTop * 2}`
                    );
                }
                composite.appendChild(border);
            } else {
                const sides = [
                    {
                        width: borderTop,
                        style: styleKhung?.borderTopStyle,
                        color: styleKhung?.borderTopColor,
                        x1: 0,
                        y1: borderTop / 2,
                        x2: frameWidth,
                        y2: borderTop / 2
                    },
                    {
                        width: borderRight,
                        style: styleKhung?.borderRightStyle,
                        color: styleKhung?.borderRightColor,
                        x1: frameWidth - borderRight / 2,
                        y1: 0,
                        x2: frameWidth - borderRight / 2,
                        y2: frameHeight
                    },
                    {
                        width: borderBottom,
                        style: styleKhung?.borderBottomStyle,
                        color: styleKhung?.borderBottomColor,
                        x1: 0,
                        y1: frameHeight - borderBottom / 2,
                        x2: frameWidth,
                        y2: frameHeight - borderBottom / 2
                    },
                    {
                        width: borderLeft,
                        style: styleKhung?.borderLeftStyle,
                        color: styleKhung?.borderLeftColor,
                        x1: borderLeft / 2,
                        y1: 0,
                        x2: borderLeft / 2,
                        y2: frameHeight
                    }
                ];

                sides.forEach((side) => {
                    if (side.width <= 0) return;
                    const line = document.createElementNS(ns, "line");
                    line.setAttribute("x1", String(side.x1));
                    line.setAttribute("y1", String(side.y1));
                    line.setAttribute("x2", String(side.x2));
                    line.setAttribute("y2", String(side.y2));
                    line.setAttribute("stroke", side.color || borderColor);
                    line.setAttribute("stroke-width", String(side.width));
                    if (side.style === "dashed") {
                        line.setAttribute(
                            "stroke-dasharray",
                            `${side.width * 3} ${side.width * 2}`
                        );
                    }
                    composite.appendChild(line);
                });
            }
        }

        if (coNhan) {
            const label = document.createElementNS(ns, "text");
            label.setAttribute("x", String(frameWidth / 2));
            label.setAttribute(
                "y",
                String(qrY + height + labelPaddingTop + labelFontSize)
            );
            label.setAttribute("text-anchor", "middle");
            label.setAttribute(
                "font-family",
                styleChuKhung?.fontFamily || "Arial, sans-serif"
            );
            label.setAttribute("font-size", String(labelFontSize));
            label.setAttribute(
                "font-weight",
                styleChuKhung?.fontWeight || "700"
            );
            label.setAttribute(
                "fill",
                styleChuKhung?.color || "#334155"
            );
            label.textContent = labelText;
            composite.appendChild(label);
        }

        return new XMLSerializer().serializeToString(composite);
    }

    export function taiSVG(state) {
        try {
            const svgText = laySVGDaTao(state);

            const blob = new Blob(
                ['<?xml version="1.0" encoding="UTF-8"?>\n', svgText],
                { type: "image/svg+xml;charset=utf-8" }
            );

            taiBlob(blob, layTenFile("svg", state.tenMaQR, state.tabHienTai));
            window.cmlHopThoai.thongBaoGoc("Đã tải xuống ảnh SVG.");
        } catch (error) {
            state.thongBao(error.message, "error");
        }
    }

    export function taiPNG(state) {
        let svgText;

        try {
            svgText = laySVGDaTao(state);
        } catch (error) {
            state.thongBao(error.message, "error");
            return;
        }

        const blob = new Blob([svgText], {
            type: "image/svg+xml;charset=utf-8"
        });

        const objectURL = URL.createObjectURL(blob);
        const img = new Image();

        img.onload = () => {
            try {
                const canvas = document.createElement("canvas");
                const size = window.cmlLayKichThuocQR?.() || 1000;
                const padding = Math.round(size * 0.05);

                const ctx = canvas.getContext("2d");

                if (!ctx) {
                    throw new Error("Trình duyệt không hỗ trợ Canvas.");
                }

                // Giữ nguyên tỷ lệ của SVG khi có thêm khung.
                const drawWidth = size - padding * 2;
                const tyLe = img.naturalHeight / img.naturalWidth;
                const drawHeight = Math.round(drawWidth * tyLe);

                canvas.width = size;
                canvas.height = drawHeight + padding * 2;

                // Tô nền nếu không sử dụng nền trong suốt.
                if (!window.cmlNenTrongSuotQR?.()) {
                    ctx.fillStyle = state.bgColor?.value || "#ffffff";
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }

                // Xuất ảnh mà không làm méo mã QR.
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(
                    img,
                    padding,
                    padding,
                    drawWidth,
                    drawHeight
                );

                canvas.toBlob((pngBlob) => {
                    URL.revokeObjectURL(objectURL);

                    if (!pngBlob) {
                        state.thongBao("Không thể xuất ảnh PNG.", "error");
                        return;
                    }

                    taiBlob(pngBlob, layTenFile("png", state.tenMaQR, state.tabHienTai));
                    window.cmlHopThoai.thongBaoGoc("Đã tải xuống ảnh PNG.");
                }, "image/png");
            } catch (error) {
                URL.revokeObjectURL(objectURL);
                state.thongBao("Lỗi xuất PNG: " + error.message, "error");
            }
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectURL);
            state.thongBao("Không thể chuyển mã QR sang PNG.", "error");
        };

        img.src = objectURL;
    }

    export async function taiTheoDinhDang(state) {
        if (!state.qrContainer.querySelector("svg")) await state.taoQRTuBieuMau(true);
        const format = state.$("dinhDangTaiQR")?.value || "png";
        if (!state.qrContainer.querySelector("svg")) return;
        if (!(await state.luuLichSuQRNgay())) return;
        if (format === "svg") { taiSVG(state); return; }
        const svgText = laySVGDaTao(state);
        const objectURL = URL.createObjectURL(new Blob([svgText], {type:"image/svg+xml;charset=utf-8"}));
        const img = new Image();
        img.onload = async () => {
            try {
                const size = window.cmlLayKichThuocQR?.() || 1000;
                const pad = Math.round(size * .05);
                const canvas = document.createElement("canvas");
                const width = size - pad * 2;
                const height = Math.round(width * img.naturalHeight / img.naturalWidth);
                canvas.width = size; canvas.height = height + pad * 2;
                const ctx = canvas.getContext("2d");
                if (format !== "png" || !window.cmlNenTrongSuotQR?.()) {
                    ctx.fillStyle = state.bgColor?.value || "#fff"; ctx.fillRect(0,0,canvas.width,canvas.height);
                }
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(img,pad,pad,width,height);
                if (format === "pdf") {
                    const loadJsPDF = () => new Promise((resolve,reject) => {
                        if (window.jspdf?.jsPDF) return resolve(window.jspdf.jsPDF);
                        const script=document.createElement("script");
                        script.src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
                        script.onload=()=>window.jspdf?.jsPDF ? resolve(window.jspdf.jsPDF) : reject(new Error("Không tải được thư viện PDF."));
                        script.onerror=()=>reject(new Error("Không tải được thư viện PDF."));
                        document.head.appendChild(script);
                    });
                    const JsPDF=await loadJsPDF();
                    const pdf=new JsPDF({orientation:canvas.width>=canvas.height?"portrait":"landscape",unit:"px",format:[canvas.width,canvas.height]});
                    pdf.addImage(canvas.toDataURL("image/jpeg",.95),"JPEG",0,0,canvas.width,canvas.height);
                    pdf.save(layTenFile("pdf", state.tenMaQR, state.tabHienTai));
                    window.cmlHopThoai.thongBaoGoc("Đã tải mã QR định dạng PDF.");
                } else {
                    const mime = format === "jpg" ? "image/jpeg" : "image/png";
                    canvas.toBlob(blob => {
                        if (!blob) return state.thongBao("Không thể xuất ảnh.", "error");
                        taiBlob(blob,layTenFile(format, state.tenMaQR, state.tabHienTai));
                        window.cmlHopThoai.thongBaoGoc(
                            "Đã tải mã QR định dạng " + format.toUpperCase() + "."
                        );
                    },mime,.95);
                }
            } catch(error) { state.thongBao(error.message,"error"); }
            finally { URL.revokeObjectURL(objectURL); }
        };
        img.onerror=()=>{URL.revokeObjectURL(objectURL);state.thongBao("Không thể xử lý mã QR.","error");};
        img.src=objectURL;
    }


