// File điều phối: Nạp các file HTML con trước, sau đó mới khởi chạy các file JS xử lý logic
async function napThanhPhanHTML(idVungChua, duongDan) {
    const vungChua = document.getElementById(idVungChua);
    if (!vungChua) return;
    try {
        const res = await fetch(duongDan);
        if (!res.ok) throw new Error(`Không thể tải ${duongDan} (${res.status})`);
        vungChua.innerHTML = await res.text();
    } catch (err) {
        console.error("Lỗi nạp giao diện:", err);
    }
}

function taiScript(duongDan) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = duongDan;
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
    });
}

(async function khoiChay() {
    // 1. Nạp các mảnh giao diện HTML (tính từ vị trí thư mục giao_dien/)
    await Promise.all([
        napThanhPhanHTML("vung-header", "thanh_phan/header.html"),
        napThanhPhanHTML("vung-chon-loai-qr", "thanh_phan/chon_loai_qr.html"),
        napThanhPhanHTML(
            "vung-trang-tri-qr",
            "thanh_phan/trang_tri_qr.html?v=20261119-8"
        ),
        napThanhPhanHTML("vung-xem-truoc-qr", "thanh_phan/xem_truoc_qr.html")
    ]);

    // 2. Nạp các file JS logic (vì các file này cùng nằm trong thư mục js/ với khoi_tao_ung_dung.js)
    await taiScript("/js/xac_thuc_hearder.js?v=20261119-4");
    await taiScript("/js/dieu_khien_buoc_qr.js?v=20261121-11");
    await import("/js/tao_ma_qr.js?v=20261121-6");

    // 3. Kích hoạt sự kiện DOMContentLoaded
    if (document.readyState !== "loading") {
        document.dispatchEvent(new Event("DOMContentLoaded"));
    }
})();

    