// Điều khiển giao diện theo 3 trạng thái: trang chủ, nhập nội dung, tùy chỉnh.
document.addEventListener("DOMContentLoaded", () => {
    const body=document.body, workspace=document.getElementById("generatorWorkspace"), title=document.getElementById("tieuDeTrangChu"), grid=document.getElementById("tabsContainer");
    const form=document.getElementById("dynamicFormContainer"), decorate=document.getElementById("khuVucTrangTriQR"), nameArea=document.getElementById("khuVucTenMaQR"), nextArea=document.getElementById("khuVucNutTiepTuc");
    const steps=document.querySelectorAll(".buoc-qr");
    const progressPanel=document.getElementById("qrProgressPanel"), progress=document.getElementById("qrProgress");
    const progressSegments=document.querySelectorAll("#qrProgress .qr-progress-segment");
    const progressStep=document.getElementById("qrProgressStep"), progressStatus=document.getElementById("qrProgressStatus");
    const tenBuoc=["Nhập thông tin","Chuyển sang trang trí"];

    function capNhatTienTrinh(step, status) {
        const soBuocHoanTat = step === 0 ? 0 : step;
        const soBuocHienThi = step === 2 ? 2 : 1;
        const chiSoTenBuoc = step === 2 ? 1 : 0;
        const progressValue = Math.round(
            (soBuocHoanTat / tenBuoc.length) * 100
        );
        if (progress) progress.setAttribute("aria-valuenow", String(progressValue));
        progressSegments.forEach((segment, index) => {
            segment.classList.toggle("is-complete", index < soBuocHoanTat);
            segment.classList.remove("is-loading");
        });
        if (progressStep) {
            progressStep.textContent =
                `Bước ${soBuocHienThi}/2 · ${tenBuoc[chiSoTenBuoc]}`;
        }
        if (progressStatus) {
            const noiDungTrangThai = status || "";
            progressStatus.textContent = noiDungTrangThai;
            progressStatus.hidden = !noiDungTrangThai;
        }
        progressPanel?.classList.toggle("is-complete", step === 2);
    }

    function capNhatTienTrinhDangTao() {
        if (progress) progress.setAttribute("aria-valuenow", "75");
        progressSegments.forEach((segment, index) => {
            segment.classList.toggle("is-complete", index === 0);
            segment.classList.toggle("is-loading", index === 1);
        });
        if (progressStep) progressStep.textContent = "Bước 2/2 · Đang tạo mã QR";
        if (progressStatus) {
            progressStatus.textContent = "Đang tạo mã QR...";
            progressStatus.hidden = false;
        }
        progressPanel?.classList.remove("is-complete");
    }

    function dongTatCaNhomTrangTri() {
        document.querySelectorAll(
            "#khuVucTrangTriQR .accordion-toggle"
        ).forEach((button) => {
            button.setAttribute("aria-expanded", "false");
            button.nextElementSibling?.classList.remove(
                "accordion-content-open"
            );
            button.querySelector(".accordion-arrow")?.classList.remove(
                "rotate-180"
            );
        });
    }

    function setStep(step) {
    capNhatTienTrinh(step);
    if (progressPanel) progressPanel.hidden = step === 0;
    if (step === 2) {
        dongTatCaNhomTrangTri();
    }

    body.classList.toggle("buoc-nhap-qr", step === 1);
    body.classList.toggle("buoc-trang-tri-qr", step === 2);
    body.classList.toggle("trang-chu-qr", step === 0);

    steps.forEach(x =>
        x.classList.toggle("active", Number(x.dataset.buoc) === step)
    );

    if (title) {
        title.querySelector("h1").textContent =
            step === 0
                ? "Tạo mã QR của riêng bạn"
                : step === 1
                    ? "Nhập nội dung cần tạo mã QR"
                    : "Tùy chỉnh và trang trí mã QR";

        title.querySelector("p").textContent =
            step === 0
                ? "Chọn loại nội dung bạn muốn tạo mã QR."
                : step === 1
                    ? "Nhập tên mã QR và thông tin cho loại mã đã chọn."
                    : "Tùy chỉnh màu sắc, logo, khung và tải mã QR.";
    }

    // Trang chủ chỉ hiển thị các loại nội dung QR.
    const typeGrid = grid?.closest(".qr-type-grid");

    if (typeGrid) {
        typeGrid.style.display = step === 0 ? "" : "none";
    }

    // Bước 0: trang chủ.
    // Bước 1 và 2: sử dụng workspace hiện có.
    if (workspace) {
        workspace.hidden = step === 0;
        workspace.style.display = step === 0 ? "none" : "";
    }

    // Bước 1: nhập tên và nội dung.
    if (nameArea) {
        nameArea.style.display = step === 1 ? "" : "none";
    }

    if (form) {
        form.style.display = step === 1 ? "" : "none";
    }

    if (nextArea) {
        nextArea.style.display = step === 1 ? "" : "none";
    }

    // Khu vực trang trí chỉ xuất hiện ở bước 2.
    if (decorate) {
        decorate.hidden = step !== 2;
        decorate.style.display = step === 2 ? "" : "none";
    }

    // Khung xem trước chỉ xuất hiện khi tùy chỉnh mã QR.
    const previewSection = document.getElementById("khuVucXemTruocQR");

    if (previewSection) {
        previewSection.hidden = step !== 2;
        previewSection.style.display = step === 2 ? "" : "none";
    }

    const heading = workspace?.querySelector(
        "section:first-child #formTitle"
    );

    if (heading && step === 1) {
        heading.textContent = "Nhập nội dung";
    }

    if (heading && step === 2) {
        heading.textContent = "Tùy chỉnh mã QR";
    }

    document.documentElement.classList.remove("qr-edit-start");

    const params = new URLSearchParams(location.search);
    params.delete("buoc");
    if (step === 2) params.set("buoc", "tuy-chinh");
    if (step === 1) params.set("buoc", "nhap");
    const query = params.toString();
    history.replaceState(
        null,
        "",
        location.pathname + (query ? "?" + query : "") + location.hash
    );

}
    grid?.addEventListener("click", e => {
        if (!e.target.closest("[data-tab]")) return;
        const noneLogo = document.getElementById("radio-logo-style-none");
        if (noneLogo) {
            noneLogo.checked = true;
            noneLogo.dispatchEvent(new Event("change", { bubbles: true }));
        }
        setTimeout(() => setStep(1), 0);
    });
    document.getElementById("btnTiepTucTuyChinh")
    ?.addEventListener("click", async (event) => {
        const fields = document.querySelectorAll(
            "#dynamicFormContainer input[required], " +
            "#dynamicFormContainer textarea[required], " +
            "#dynamicFormContainer select[required], " +
            '#dynamicFormContainer [data-qr-required="true"]'
        );

        for (const field of fields) {
            const value = field.isContentEditable
                ? field.innerText
                : field.value;
            if (
                field.type === "checkbox"
                    ? false
                    : !value.trim()
            ) {
                field.reportValidity?.();
                if (field.isContentEditable) {
                    field.setAttribute("aria-invalid", "true");
                }
                field.focus();
                return;
            }
            field.removeAttribute("aria-invalid");
        }

        let qr = document.querySelector("#qrcode svg");

        if (!qr) {
            const chuanBiQR = window.cmlChuanBiQRTruocKhiTuyChinh;
            if (typeof chuanBiQR !== "function") {
                capNhatTienTrinh(1, "Chưa tạo được mã QR. Vui lòng thử lại.");
                alert(
                    "Chưa có mã QR để tùy chỉnh. " +
                    "Vui lòng kiểm tra nội dung hoặc tải tệp lên hoàn tất."
                );
                return;
            }

            const button = event.currentTarget;
            const noiDungNut = button.innerHTML;
            button.disabled = true;
            button.textContent = "Đang tạo mã QR...";
            capNhatTienTrinhDangTao();
            try {
                if (!await chuanBiQR()) {
                    capNhatTienTrinh(
                        1,
                        "Chưa tạo được mã QR. Vui lòng kiểm tra thông tin."
                    );
                    return;
                }
            } catch (error) {
                capNhatTienTrinh(
                    1,
                    "Tạo mã QR chưa thành công. Vui lòng thử lại."
                );
                alert("Không thể tạo mã QR: " + error.message);
                return;
            } finally {
                button.disabled = false;
                button.innerHTML = noiDungNut;
            }

            qr = document.querySelector("#qrcode svg");
            if (!qr) return;
        }

        setStep(2);
    });
    document.getElementById("btnQuayLaiNhapQR")?.addEventListener("click",()=>setStep(1));
    document.getElementById("btnQuayLaiLoaiQR")?.addEventListener("click",()=>setStep(0));
    const logo=document.getElementById("logoXemTruocQR");
    const $ = (id) => document.getElementById(id);
    const legacy = {
        fg: $("qrColor"), bg: $("bgColor"),
        eye: $("mauMatQR"), eyeBg: $("mauNenMatQR"),
        logoSize: $("kichThuocLogoQR"), logoFile: $("tepLogoQR"),
        frame: $("kieuKhungQR"), frameText: $("chuKhungQR"),
        size: $("kichThuocTaiQR"), transparent: $("kieuNenQR"),
        shape: (value) => document.querySelector(`input[name="kieuDiemQR"][value="${value}"]`)
    };
    let logoData = "";

    const refreshQR = () => {
        if (window.cmlDangNapThietLapQR) return;
        const trigger = $("qrColor");
        if (trigger) trigger.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const setLegacyColor = (key, value) => {
        const el = legacy[key];
        if (!el || !value) return;
        el.value = value;
        if (window.cmlDangNapThietLapQR) return;
        if (key === "fg" || key === "bg") el.dispatchEvent(new Event("input", { bubbles: true }));
        else refreshQR();
    };

    // Đồng bộ màu từ các bảng chọn trong giao diện mới sang bộ dựng SVG hiện tại.
    const colorMap = [
        ["cmlPatternColor1", "fg"],
        ["cmlCornerSquareColor1", "eye"],
        ["cmlBackgroundColor1", "bg"]
    ];
    // Đồng bộ giá trị mặc định trước khi bộ tạo QR khởi tạo ở cuối DOMContentLoaded.
    colorMap.forEach(([id, key]) => {
        const control = $(id);
        if (control && legacy[key]) legacy[key].value = control.value;
    });
    colorMap.forEach(([id, key]) => {
        const control = $(id);
        if (!control) return;
        control.addEventListener("input", () => setLegacyColor(key, control.value));
        control.addEventListener("change", () => setLegacyColor(key, control.value));
    });

    // Ánh xạ các kiểu module trong giao diện mới sang những kiểu được bộ dựng QR hỗ trợ.
    const shapeMap = {
        square: "square", dots: "dots", rounded: "rounded",
        classy: "rounded", diamond: "diamond",
        star: "dots", cross: "square", heart: "dots",
        "h-bars": "rounded", "v-bars": "rounded"
    };
    const initialPattern = document.querySelector('#khuVucTrangTriQR input[name="pattern-style"]:checked');
    if (initialPattern && legacy.shape(shapeMap[initialPattern.value] || "square")) {
        legacy.shape(shapeMap[initialPattern.value] || "square").checked = true;
    }
    document.querySelectorAll('#khuVucTrangTriQR input[name="pattern-style"]').forEach(radio => {
        radio.addEventListener("change", () => {
            if (!radio.checked) return;
            const mapped = shapeMap[radio.value] || "square";
            const target = legacy.shape(mapped);
            if (target) target.checked = true;
            refreshQR();
        });
    });

    // Các kiểu mắt vuông / bo góc / tròn.
    const eyeOuterMap = { "": "square", square: "square", dot: "circle",
        "extra-rounded": "rounded" };
    const eyeInnerMap = { "": "square", square: "square", dot: "circle",
        rounded: "rounded" };
    document.querySelectorAll('#khuVucTrangTriQR input[name="corners-squares-pattern-style"]').forEach(radio => {
        radio.addEventListener("change", () => {
            if (radio.checked && $("kieuMatNgoaiQR")) {
                $("kieuMatNgoaiQR").value = eyeOuterMap[radio.value] || "square";
                refreshQR();
            }
        });
    });
    const initialOuter = document.querySelector('#khuVucTrangTriQR input[name="corners-squares-pattern-style"]:checked');
    const initialInner = document.querySelector('#khuVucTrangTriQR input[name="corners-dots-pattern-style"]:checked');
    if (initialOuter && $("kieuMatNgoaiQR")) $("kieuMatNgoaiQR").value = eyeOuterMap[initialOuter.value] || "square";
    if (initialInner && $("kieuMatTrongQR")) $("kieuMatTrongQR").value = eyeInnerMap[initialInner.value] || "square";
    document.querySelectorAll('#khuVucTrangTriQR input[name="corners-dots-pattern-style"]').forEach(radio => {
        radio.addEventListener("change", () => {
            if (radio.checked && $("kieuMatTrongQR")) {
                $("kieuMatTrongQR").value = eyeInnerMap[radio.value] || "square";
                refreshQR();
            }
        });
    });

    // Logo: hỗ trợ tải logo riêng; các biểu tượng mạng xã hội trong mẫu là lựa chọn giao diện.
    const customLogoRadio = $("radio-logo-style-custom");
    const customLogoFile = $("custom-logo-file");
    $("custom-logo-label")?.addEventListener("click", event => {
        if (!customLogoRadio?.checked) return;
        event.preventDefault();
        customLogoFile?.click();
    });
    customLogoFile?.addEventListener("change", event => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
            alert("Vui lòng chọn ảnh PNG, JPG hoặc WebP có dung lượng không quá 2 MB.");
            event.target.value = "";
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            logoData = String(reader.result || "");
            if (logo) { logo.src = logoData; logo.hidden = false; }
            customLogoFile.value = "";
            const customRadio = $("radio-logo-style-custom");
            if (customRadio) customRadio.checked = true;
            refreshQR();
        };
        reader.readAsDataURL(file);
    });
    const logoRadioToSvgData = radio => {
        const sourceSvg = radio.closest(".radio-option")?.querySelector("label svg");
        if (!sourceSvg) return "";
        const clone = sourceSvg.cloneNode(true);
        const computed = getComputedStyle(sourceSvg);
        const fill = computed.color || "#333333";
        clone.removeAttribute("class");
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.setAttribute("width", "128"); clone.setAttribute("height", "128");
        clone.querySelectorAll("path,circle,rect,line,polygon,polyline,ellipse").forEach(node => {
            if (node.getAttribute("fill") === "currentColor" || !node.hasAttribute("fill")) node.setAttribute("fill", fill);
            if (node.getAttribute("stroke") === "currentColor") node.setAttribute("stroke", fill);
        });
        clone.setAttribute("style", `color:${fill};`);
        return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    };
    const capNhatLogo = radio => {
        if (radio.value === "none") {
            logoData = "";
            if (logo) { logo.removeAttribute("src"); logo.hidden = true; }
        } else if (radio.value === "custom") {
            if (window.cmlDangNapThietLapQR) return;
            customLogoFile?.click();
            return;
        } else {
            logoData = logoRadioToSvgData(radio);
            if (logo) { logo.src = logoData; logo.hidden = !logoData; }
        }
        refreshQR();
    };
    document.querySelectorAll('#khuVucTrangTriQR input[name="qr-logo"]').forEach(radio => {
        radio.addEventListener("change", () => capNhatLogo(radio));
    });
    // Đồng bộ trạng thái mặc định không có logo với mã QR.
    const initialLogo = document.querySelector('#khuVucTrangTriQR input[name="qr-logo"]:checked');
    if (initialLogo && initialLogo.value !== "custom") capNhatLogo(initialLogo);
    $("hide-bg-dots-toggle")?.addEventListener("change", () => {
        if (logo) logo.style.background = $("hide-bg-dots-toggle").checked ? "#fff" : "transparent";
        refreshQR();
    });
    $("range-r8797d3so")?.addEventListener("input", event => {
        const ratio = Number(event.target.value) || 0.08;
        const percent = Math.max(5, Math.min(10, Math.round(ratio * 100)));
        if (legacy.logoSize) legacy.logoSize.value = String(percent);
        if (logo) {
            logo.style.width = percent + "%";
            logo.style.maxWidth = percent + "%";
            logo.style.maxHeight = percent + "%";
        }
        refreshQR();
    });
    $("btnXoaLogoQR")?.addEventListener("click", () => {
        logoData = "";
        if (customLogoFile) customLogoFile.value = "";
        if (logo) { logo.removeAttribute("src"); logo.hidden = true; }
        const noneRadio = $("radio-logo-style-none");
        if (noneRadio) noneRadio.checked = true;
        refreshQR();
    });

    // Chọn khung theo các kiểu có trong giao diện mới.
    const frameMap = {
        none: "khong", top_bottom: "don", top_bottom_wborder: "noi-bat",
        top: "don", bottom: "don", square: "noi-bat", squircle: "noi-bat",
        dashed: "don", rounded_dashed: "don"
    };
    const updateFrame = () => {
        const selected = document.querySelector('#khuVucTrangTriQR input[name="frame-style"]:checked');
        const value = selected?.value || "none";
        const mapped = frameMap[value] || "khong";
        if (legacy.frame) legacy.frame.value = mapped;
        const preview = $("khungXemTruocQR");
        const frameText = $("chuKhungXemTruocQR");
        const frameTextSettings = $("frameTextSettings");
        const frameTextValue = legacy.frameText?.value.trim() || "";
        if (preview) {
            preview.classList.remove("co-khung-don", "co-khung-noi-bat", ...Array.from(preview.classList).filter(name => name.startsWith("qr-frame-")));
            preview.classList.toggle("co-khung-don", mapped === "don");
            preview.classList.toggle("co-khung-noi-bat", mapped === "noi-bat");
            preview.classList.add(`qr-frame-${value}`);
        }
        if (frameText) {
            frameText.textContent = frameTextValue;
            frameText.hidden = mapped === "khong" || !frameTextValue;
        }
        if (frameTextSettings) frameTextSettings.hidden = mapped === "khong";
    };
    document.querySelectorAll('#khuVucTrangTriQR input[name="frame-style"]').forEach(el =>
        el.addEventListener("change", () => {
            updateFrame();
            refreshQR();
        })
    );
    const updateFrameText = () => {
        updateFrame();
        refreshQR();
    };
    legacy.frameText?.addEventListener("input", updateFrameText);
    legacy.frameText?.addEventListener("change", updateFrameText);
    updateFrame();

    // Nền trong suốt và kích thước xuất ảnh.
    $("transparent-bg-toggle")?.addEventListener("change", event => {
        if (legacy.transparent) legacy.transparent.value = event.target.checked ? "trong-suot" : "co-mau";
        const preview = $("khungXemTruocQR");
        if (preview) preview.style.background = event.target.checked ? "transparent" : "";
        refreshQR();
    });
    $("range-qpff2uiuo")?.addEventListener("input", event => {
        event.target.setAttribute("aria-valuenow", event.target.value);
        if (logo) logo.style.padding = `${Number(event.target.value) * 2}px`;
        refreshQR();
    });
    // Đồng bộ kích thước và lề ban đầu với thanh trượt, không đợi người dùng kéo.
    $("range-r8797d3so")?.dispatchEvent(new Event("input", { bubbles: true }));
    $("range-qpff2uiuo")?.dispatchEvent(new Event("input", { bubbles: true }));

    // Accordion, radio-card selection, màu HEX và thanh trượt.
    document.querySelectorAll("#khuVucTrangTriQR .accordion-toggle").forEach(btn => {
        btn.addEventListener("click", () => {
            const expanded = btn.getAttribute("aria-expanded") === "true";
            if (!expanded) {
                document.querySelectorAll(
                    "#khuVucTrangTriQR .accordion-toggle"
                ).forEach(otherButton => {
                    if (otherButton === btn) return;
                    otherButton.setAttribute("aria-expanded", "false");
                    otherButton.nextElementSibling?.classList.remove(
                        "accordion-content-open"
                    );
                    otherButton.querySelector(".accordion-arrow")?.classList.remove(
                        "rotate-180"
                    );
                });
            }
            btn.setAttribute("aria-expanded", String(!expanded));
            btn.nextElementSibling?.classList.toggle("accordion-content-open", !expanded);
            btn.querySelector(".accordion-arrow")?.classList.toggle("rotate-180", !expanded);
        });
    });
    document.querySelectorAll("#khuVucTrangTriQR .radio-group input[type=radio]").forEach(radio => {
        radio.addEventListener("change", () => {
            const group = radio.closest(".radio-group");
            group?.querySelectorAll(".radio-option").forEach(option => option.classList.toggle("selected", option.contains(radio)));
            if (radio.name === "qr-logo") {
                const panel = $("logo-settings-panel");
                panel?.classList.toggle("opacity-40", radio.value === "none");
                panel?.classList.toggle("pointer-events-none", radio.value === "none");
            }
        });
    });
    document.querySelectorAll("#khuVucTrangTriQR .color-mode-radio").forEach(radio => {
        radio.addEventListener("change", () => {
            const section = radio.closest(".color-section");
            const gradient = section?.querySelector(".gradient-color-box");
            gradient?.classList.toggle("hidden", radio.value !== "gradient");
            refreshQR();
        });
    });
    document.querySelectorAll("#khuVucTrangTriQR .color-input").forEach(input => {
        input.addEventListener("input", () => {
            const picker = input.closest(".color-picker-box, .gradient-color-box");
            const label = picker?.querySelector(".color-text");
            if (label) label.textContent = input.value.toUpperCase();
            refreshQR();
        });
        input.addEventListener("change", refreshQR);
    });
    document.querySelectorAll("#khuVucTrangTriQR .qr-slider").forEach(slider => {
        const update = () => {
            const min = Number(slider.min) || 0, max = Number(slider.max) || 100;
            const value = Number(slider.value) || 0;
            const percent = max === min ? 0 : (value - min) / (max - min) * 100;
            slider.style.background = `linear-gradient(90deg, #9333EA ${percent}%, #E5E7EB ${percent}%)`;
            slider.setAttribute("aria-valuenow", String(value));
        };
        slider.addEventListener("input", update);
        update();
    });

    window.cmlLayLogoDataQR = () => logoData;
    window.cmlLayKichThuocQR = () => Number(legacy.size?.value || 1000);
    window.cmlNenTrongSuotQR = () => legacy.transparent?.value === "trong-suot";
    window.cmlLayAnNenLogoQR = () => $("hide-bg-dots-toggle")?.checked !== false;
    window.cmlLayLeLogoQR = () => Number($("range-qpff2uiuo")?.value || 0);
    window.cmlLayKieuKhungQR = () => document.querySelector('#khuVucTrangTriQR input[name="frame-style"]:checked')?.value || "none";
    window.cmlLayThietLapTrangTriQR = () => ({
        fields: Array.from(
            document.querySelectorAll(
                "#khuVucTrangTriQR input, " +
                "#khuVucTrangTriQR select, " +
                "#khuVucTrangTriQR textarea, " +
                "#qrColor, #bgColor, #mauMatQR, #mauNenMatQR, " +
                "#kieuMatNgoaiQR, #kieuMatTrongQR, #kieuKhungQR, " +
                "#chuKhungQR, #kichThuocLogoQR, #kichThuocTaiQR, " +
                "#kieuNenQR, input[name='kieuDiemQR']"
            )
        )
            .filter(control => control.type !== "file")
            .map(control => ({
                id: control.id,
                name: control.name,
                type: control.type,
                value: control.value,
                checked:
                    control.type === "radio" ||
                    control.type === "checkbox"
                        ? control.checked
                        : undefined
            }))
    });
    window.cmlDatThietLapTrangTriQR = (settings, savedLogoData = "") => {
        if (!Array.isArray(settings?.fields)) return;

        window.cmlDangNapThietLapQR = true;
        try {
            if (
                typeof savedLogoData === "string" &&
                /^data:image\/(?:png|jpeg|webp|svg\+xml)(?:;[^,]*)?,/i.test(savedLogoData)
            ) {
                logoData = savedLogoData;
                if (logo) {
                    logo.src = logoData;
                    logo.hidden = false;
                }
            }

            const restored = [];
            settings.fields.forEach(saved => {
                if (!saved || typeof saved.id !== "string") return;
                const control = $(saved.id);
                if (!control || control.type === "file") return;

                if (
                    control.type === "radio" ||
                    control.type === "checkbox"
                ) {
                    control.checked = saved.checked === true;
                } else if (typeof saved.value === "string") {
                    control.value = saved.value;
                }
                restored.push(control);
            });

            document
                .querySelectorAll("#khuVucTrangTriQR .radio-group")
                .forEach(group => {
                    group.querySelectorAll(".radio-option").forEach(option => {
                        option.classList.toggle(
                            "selected",
                            Boolean(option.querySelector("input:checked"))
                        );
                    });
                });

            restored.forEach(control => {
                if (
                    control.type === "radio" ||
                    control.type === "checkbox"
                ) {
                    if (
                        !control.checked ||
                        (control.name === "qr-logo" &&
                            control.value === "custom" &&
                            !logoData)
                    ) {
                        return;
                    }
                    control.dispatchEvent(
                        new Event("change", { bubbles: true })
                    );
                    return;
                }

                control.dispatchEvent(
                    new Event(
                        control.type === "range" ||
                            control.type === "color"
                            ? "input"
                            : "change",
                        { bubbles: true }
                    )
                );
            });

            document
                .querySelectorAll("#khuVucTrangTriQR .radio-group")
                .forEach(group => {
                    group.querySelectorAll(".radio-option").forEach(option => {
                        option.classList.toggle(
                            "selected",
                            Boolean(option.querySelector("input:checked"))
                        );
                    });
                });
        } finally {
            window.cmlDangNapThietLapQR = false;
        }
    };
    window.cmlDatBuocQR = setStep;
    setStep(new URLSearchParams(location.search).has("editQr") ? 1 : 0);
});