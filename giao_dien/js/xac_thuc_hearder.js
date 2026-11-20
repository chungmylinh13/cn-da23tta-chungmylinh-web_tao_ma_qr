document.addEventListener("DOMContentLoaded", async () => {
        const authContainer = document.getElementById("authContainer");
        const btnLichSu = document.getElementById("btnLichSu");

        // Mặc định hiển thị trạng thái khách
        authContainer.innerHTML = `
            <a href="dang_nhap.html"
               id="btnDangNhap"
               class="text-sm font-semibold text-purple-700 hover:text-purple-900 px-3 py-1.5 rounded-lg transition-all">
                <i class="fa-solid fa-right-to-bracket mr-1"></i> Đăng nhập
            </a>
            <a href="dang_ky.html"
               id="btnDangKy"
               class="text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 px-4 py-1.5 rounded-lg shadow-sm transition-all">
                Đăng ký
            </a>
        `;

        btnLichSu.classList.add("hidden");

        try {
            const response = await fetch("/api/tai-khoan/me", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store"
            });

            if (!response.ok) {
                // Chưa đăng nhập hoặc phiên đã hết hạn
                localStorage.removeItem("isLoggedIn");
                return;
            }

            // Chỉ hiển thị Hồ sơ khi máy chủ xác nhận phiên đăng nhập
            authContainer.innerHTML = `
                <a href="ho_so.html"
                   class="text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-2">
                    <i class="fa-solid fa-user"></i> Hồ sơ
                </a>
            `;

            btnLichSu.classList.remove("hidden");
            localStorage.setItem("isLoggedIn", "true");
        } catch (error) {
            // Nếu không kết nối được máy chủ, vẫn cho phép dùng giao diện khách
            console.error("Không thể kiểm tra phiên đăng nhập:", error);
            localStorage.removeItem("isLoggedIn");
        }
    });