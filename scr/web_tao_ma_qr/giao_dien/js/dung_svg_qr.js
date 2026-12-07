"use strict";

let promiseThuVienQR = null;

export function taiThuVienQR() {
        if (typeof window.qrcode === "function") {
            return Promise.resolve(window.qrcode);
        }

        if (promiseThuVienQR) return promiseThuVienQR;

        promiseThuVienQR = new Promise((resolve, reject) => {
            const cdn = [
                "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js",
                "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js",
                "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"
            ];

            let index = 0;

            function thuTiep() {
                if (typeof window.qrcode === "function") {
                    resolve(window.qrcode);
                    return;
                }

                if (index >= cdn.length) {
                    reject(new Error(
                        "Không tải được thư viện QR. Hãy kiểm tra kết nối Internet."
                    ));
                    return;
                }

                const script = document.createElement("script");
                script.src = cdn[index++];
                script.async = true;

                script.onload = () => {
                    if (typeof window.qrcode === "function") {
                        resolve(window.qrcode);
                    } else {
                        thuTiep();
                    }
                };

                script.onerror = thuTiep;
                document.head.appendChild(script);
            }

            thuTiep();
        }).catch((error) => {
            promiseThuVienQR = null;
            throw error;
        });

        return promiseThuVienQR;
    }

export async function taoMaQR(text) {
    // Tải thư viện tạo mã QR
    const qrLibrary = await taiThuVienQR();

    // Tăng mức sửa lỗi khi có logo ở giữa mã QR
    const coLogo = Boolean(window.cmlLayLogoDataQR?.());
    const qr = qrLibrary(0, coLogo ? "H" : "Q");

    // Chuẩn hóa nội dung tiếng Việt
    const noiDung = String(text).normalize("NFC");

    // Chuyển nội dung sang byte UTF-8
    const duLieuUTF8 = unescape(encodeURIComponent(noiDung));

    // Đưa dữ liệu vào mã QR
    qr.addData(duLieuUTF8, "Byte");

    // Tạo cấu trúc mã QR
    qr.make();

    // Trả về đối tượng QR và SVG
    return {
        qr,
        svg: qr.createSvgTag(6, 4)
    };
}

export function createSvgModule(state) {
    function doiMauSVG(svgText) {
        const foreground = state.qrColor?.value || "#000000";
        const background = state.bgColor?.value || "#ffffff";
        return svgText.replace(/(#000000|black)/gi, foreground).replace(/(#ffffff|white)/gi, background);
    }

    // Dựng SVG từ ma trận QR để áp dụng kiểu điểm và màu mắt QR thật sự,
    // thay vì chỉ dùng bộ lọc CSS trên hình xem trước.
    
function taoSVGTrangTriTuMaTran() {
    if (!state.maQRHienTai ||
        typeof state.maQRHienTai.getModuleCount !== "function") {
        return null;
    }

    const count = state.maQRHienTai.getModuleCount();
    const quiet = 4;
    const size = count + quiet * 2;

    const mauTruoc = state.qrColor?.value || "#000000";
    const mauNen = state.bgColor?.value || "#ffffff";
    const mauMat =
        document.getElementById("mauMatQR")?.value || mauTruoc;
    const mauMatTrong =
        document.getElementById("cmlCornerDotColor1")?.value || mauMat;
    const nenTrongSuot = window.cmlNenTrongSuotQR?.() === true;

    const shape =
        document.querySelector('input[name="kieuDiemQR"]:checked')?.value || "square";
    const eyeOuter = document.getElementById("kieuMatNgoaiQR")?.value || "square";
    const eyeInner = document.getElementById("kieuMatTrongQR")?.value || "square";

    const ns = "http://www.w3.org/2000/svg";

    // Tính độ sáng tương đối của màu HEX
    function luminance(hex) {
        const raw = String(hex || "#000000").replace("#", "");

        if (!/^[0-9a-f]{6}$/i.test(raw)) {
            return 0;
        }

        const channels = [0, 2, 4]
            .map(i => parseInt(raw.slice(i, i + 2), 16) / 255)
            .map(v =>
                v <= 0.04045
                    ? v / 12.92
                    : Math.pow((v + 0.055) / 1.055, 2.4)
            );

        return (
            0.2126 * channels[0] +
            0.7152 * channels[1] +
            0.0722 * channels[2]
        );
    }

    // Tính tỷ lệ tương phản giữa hai màu
    function contrast(a, b) {
        const la = luminance(a);
        const lb = luminance(b);

        return (
            (Math.max(la, lb) + 0.05) /
            (Math.min(la, lb) + 0.05)
        );
    }

    function layCauHinhMau(idBase, radioName, fallback) {
        const mauDau = document.getElementById(idBase + "1");
        const mauCuoi = document.getElementById(idBase + "2");
        const laGradient =
            document.querySelector(
                `input[name="${radioName}"]:checked`
            )?.value === "gradient" &&
            mauDau &&
            mauCuoi;
        const colors = [
            mauDau?.value || fallback,
            ...(laGradient ? [mauCuoi.value] : [])
        ];

        return {
            fill: laGradient ? `url(#${idBase}-gradient)` : colors[0],
            gradient: Boolean(laGradient),
            id: idBase + "-gradient",
            colors
        };
    }

    const mauQR = layCauHinhMau(
        "cmlPatternColor",
        "pattern-color",
        mauTruoc
    );
    const mauNenQR = layCauHinhMau(
        "cmlBackgroundColor",
        "background-color",
        mauNen
    );
    const mauMatNgoai = layCauHinhMau(
        "cmlCornerSquareColor",
        "corner-square-color",
        mauMat
    );
    const mauMatTrongQR = layCauHinhMau(
        "cmlCornerDotColor",
        "corner-dot-color",
        mauMatTrong
    );
    const mauQRHienThi = mauQR.fill;
    const mauNenHienThi = mauNenQR.fill;
    const mauMatHienThi = mauMatNgoai.fill;
    const mauMatTrongHienThi = mauMatTrongQR.fill;

    // Khởi tạo SVG
    const svg = document.createElementNS(ns, "svg");

    svg.setAttribute("xmlns", ns);
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Mã QR CML-QR đã tùy chỉnh");
    svg.setAttribute("shape-rendering", "crispEdges");

    const defs = document.createElementNS(ns, "defs");
    [mauQR, mauNenQR, mauMatNgoai, mauMatTrongQR].forEach((config) => {
        if (!config.gradient) return;

        const gradient = document.createElementNS(ns, "linearGradient");
        gradient.setAttribute("id", config.id);
        const laGradientTheoTungMat =
            config === mauMatNgoai || config === mauMatTrongQR;
        gradient.setAttribute(
            "gradientUnits",
            laGradientTheoTungMat ? "objectBoundingBox" : "userSpaceOnUse"
        );
        gradient.setAttribute("x1", laGradientTheoTungMat ? "0%" : "0");
        gradient.setAttribute("y1", laGradientTheoTungMat ? "0%" : "0");
        gradient.setAttribute(
            "x2",
            laGradientTheoTungMat ? "100%" : String(size)
        );
        gradient.setAttribute(
            "y2",
            laGradientTheoTungMat ? "100%" : String(size)
        );

        config.colors.forEach((color, index) => {
            const stop = document.createElementNS(ns, "stop");
            stop.setAttribute("offset", index === 0 ? "0%" : "100%");
            stop.setAttribute("stop-color", color);
            gradient.appendChild(stop);
        });

        defs.appendChild(gradient);
    });
    svg.appendChild(defs);

    // Vẽ nền toàn bộ mã QR
    if (!nenTrongSuot) {
        const background = document.createElementNS(ns, "rect");

        background.setAttribute("x", "0");
        background.setAttribute("y", "0");
        background.setAttribute("width", String(size));
        background.setAttribute("height", String(size));
        background.setAttribute("fill", mauNenHienThi);

        svg.appendChild(background);
    }

    // Giữ nền cho ba vùng định vị QR
    const viTriMat = [
        [0, 0],
        [0, count - 7],
        [count - 7, 0]
    ];

    if (!nenTrongSuot) {
        for (const [r, c] of viTriMat) {
            const nenMat = document.createElementNS(ns, "rect");

            nenMat.setAttribute("x", String(c + quiet));
            nenMat.setAttribute("y", String(r + quiet));
            nenMat.setAttribute("width", "7");
            nenMat.setAttribute("height", "7");
            nenMat.setAttribute("fill", mauNenHienThi);

            svg.appendChild(nenMat);
        }
    }

    // Xác định ba vùng định vị và vùng bảo vệ xung quanh
    function inFinderZone(r, c) {
        return (
            (r < 8 && c < 8) ||
            (r < 8 && c >= count - 8) ||
            (r >= count - 8 && c < 8)
        );
    }

    // Vẽ các module dựa trên ma trận QR gốc
    for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
            if (!state.maQRHienTai.isDark(r, c)) {
                continue;
            }
            if (inFinderZone(r, c)) continue;

            const x = c + quiet;
            const y = r + quiet;
            const finder = inFinderZone(r, c);
            const mau = finder ? mauMatHienThi : mauQRHienThi;

            let el;

            // Chỉ áp dụng kiểu chấm tròn ngoài vùng định vị
            if (shape === "dots" && !finder) {
                el = document.createElementNS(ns, "circle");
                el.setAttribute("cx", String(x + 0.5));
                el.setAttribute("cy", String(y + 0.5));
                el.setAttribute("r", "0.46");
            } else {
                el = document.createElementNS(ns, "rect");

                const offset =
                    shape === "diamond" && !finder ? 0.16 : 0;

                const side =
                    shape === "diamond" && !finder ? 0.68 : 1;

                el.setAttribute("x", String(x + offset));
                el.setAttribute("y", String(y + offset));
                el.setAttribute("width", String(side));
                el.setAttribute("height", String(side));

                if (shape === "rounded" && !finder) {
                    el.setAttribute("rx", "0.22");
                }

                if (shape === "diamond" && !finder) {
                    el.setAttribute(
                        "transform",
                        `rotate(45 ${x + 0.5} ${y + 0.5})`
                    );
                }
            }

            el.setAttribute("fill", mau);
            svg.appendChild(el);
        }
    }

    // Vẽ lại ba mắt định vị theo kiểu dáng đã chọn.
    function taoHinhMat(x, y, side, style, fill) {
        const el = document.createElementNS(ns, style === "circle" ? "circle" : "rect");
        if (style === "circle") {
            el.setAttribute("cx", String(x + side / 2));
            el.setAttribute("cy", String(y + side / 2));
            el.setAttribute("r", String(side / 2));
        } else {
            el.setAttribute("x", String(x)); el.setAttribute("y", String(y));
            el.setAttribute("width", String(side)); el.setAttribute("height", String(side));
            if (style === "rounded") el.setAttribute("rx", String(side * .22));
        }
        el.setAttribute("fill", fill);
        svg.appendChild(el);
    }
    const cacMat = [
        { row: 0, col: 0 },
        { row: 0, col: count - 7 },
        { row: count - 7, col: 0 }
    ];
    cacMat.forEach(({ row, col }) => {
        const x = col + quiet;
        const y = row + quiet;
        taoHinhMat(x, y, 7, eyeOuter, mauMatHienThi);
        if (!nenTrongSuot) {
            taoHinhMat(x + 1, y + 1, 5, eyeInner, mauNenHienThi);
        }
        taoHinhMat(x + 2, y + 2, 3, eyeInner, mauMatTrongHienThi);
    });

    // Cảnh báo nếu màu trang trí không đủ tương phản nhưng vẫn giữ màu đã chọn.
    const cacMauNen = mauNenQR.colors;
    const cacMauQR = [
        ...mauQR.colors,
        ...mauMatNgoai.colors,
        ...mauMatTrongQR.colors
    ];
    if (cacMauQR.some(mauQR =>
        cacMauNen.some(mauNen => contrast(mauQR, mauNen) < 4.5)
    )) {
        console.warn(
            "CML-QR: Màu đã chọn có độ tương phản thấp và có thể khó quét."
        );
    }

    return new XMLSerializer().serializeToString(svg);
}


    function hienThiSVG(svgText) {
        const svgTrangTri = taoSVGTrangTriTuMaTran();
        const svgTextDaDoiMau = svgTrangTri || doiMauSVG(svgText);
        const parser = new DOMParser();
        const documentSVG = parser.parseFromString(
            svgTextDaDoiMau,
            "image/svg+xml"
        );

        const svg = documentSVG.documentElement;

        if (
            svg.localName !== "svg" ||
            documentSVG.querySelector("parsererror")
        ) {
            throw new Error("Không thể hiển thị mã QR SVG.");
        }

        const imported = document.importNode(svg, true);

        imported.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        imported.setAttribute("role", "img");
        imported.setAttribute("aria-label", "Mã QR CML-QR");
        imported.style.width = "100%";
        imported.style.height = "auto";
        imported.style.maxWidth = "100%";
        imported.style.display = "block";

        state.qrContainer.replaceChildren(imported);
        state.anNoiDungXemTruoc();

        return imported;
    }

    function capNhatTrangTri() {
        if (
            !state.maQRHienTai ||
            !state.qrContainer.querySelector("svg")
        ) {
            return false;
        }

        hienThiSVG("");
        return true;
    }


    // -------------------------------------------------
    // 6. TẠO QR CHO VĂN BẢN DÀI
    // -------------------------------------------------


    return {
        hienThiSVG,
        capNhatTrangTri
    };
}
