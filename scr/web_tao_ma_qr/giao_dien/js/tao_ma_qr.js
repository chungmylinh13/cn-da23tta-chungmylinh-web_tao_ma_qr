// =====================================================
// CML-QR - TRÌNH TẠO MÃ QR
// File: tao_ma_qr.js
// Hỗ trợ: URL, Văn bản, Hình ảnh, PDF, Zalo, Wi-Fi, vCard,
//         YouTube, Google Forms, PNG, SVG, MongoDB
// =====================================================

"use strict";

// Lấy cấu hình loại QR, giới hạn tệp và hàm dựng biểu mẫu.
import {
    CAU_HINH,
    GIOI_HAN_ANH,
    GIOI_HAN_PDF,
    GIOI_HAN_QR_TRUC_TIEP,
    taoBieuMau
} from "./bieu_mau_nhap_qr.js?v=20261121-4";
// Lấy các hàm kiểm tra/chuyển nội dung và module xử lý văn bản dài.
import {
    kiemTraURL,
    taoURLXemPDF,
    layNoiDungQR,
    createContentModule
} from "./xu_ly_noi_dung_qr.js?v=20261121-5";
// Lấy hàm tạo QR, module hiển thị SVG và hàm tải tệp lên máy chủ.
import { taoMaQR, createSvgModule } from "./dung_svg_qr.js?v=20261119-8";
import { guiFileLenMayChu } from "./tai_tep_qr.js?v=20261120-6";
// Lấy module xuất tệp và module quản lý lịch sử/chỉnh sửa QR.
import { taiTheoDinhDang } from "./xuat_ma_qr.js?v=20261119-8";
import { createHistoryModule } from "./quan_ly_lich_su_qr.js?v=20261119-14";

// Chỉ khởi chạy sau khi trình duyệt đã tạo xong các phần tử HTML.
document.addEventListener("DOMContentLoaded", () => {
    // Hàm rút gọn để tìm phần tử theo id.
    const $ = (id) => document.getElementById(id);

    // Lấy các vùng giao diện mà trình tạo QR cần điều khiển.
    const tabsContainer = $("tabsContainer");
    const formContainer = $("dynamicFormContainer");
    const qrContainer = $("qrcode");
    const qrColor = $("qrColor");
    const bgColor = $("bgColor"); 
    const tenMaQR = $("tenMaQR");
    const trangThaiQR = $("trangThaiQR");
    const noiDungXemTruoc = $("noiDungXemTruoc");

    // Dừng sớm nếu HTML thiếu vùng chọn loại, biểu mẫu hoặc xem trước QR.
    if (!tabsContainer || !formContainer || !qrContainer) {
        console.error(
            "CML-QR: Thiếu tabsContainer, dynamicFormContainer hoặc qrcode."
        );
        return;
    }

    // -------------------------------------------------
    // 1. CẤU HÌNH
    // -------------------------------------------------


    let tabHienTai = "url"; // Loại QR đang được chọn.
    let duLieuQR = ""; // Dữ liệu thực tế đang được mã hóa vào QR.
    let duLieuGocQR = ""; // Nội dung gốc trước khi đổi thành URL theo dõi.
    let noiDungGocQR = ""; // Nội dung người dùng nhập, dùng cho lịch sử.
    let maTheoDoiQRHienTai = ""; // Token dùng để theo dõi lượt quét.
    let khoaTheoDoiQRHienTai = ""; // Khóa nhận biết nội dung đã gắn với token.
    let maQRHienTai = null; // Đối tượng ma trận QR hiện tại.

    let yeuCauMoiNhat = 0; // Số thứ tự để bỏ qua kết quả tạo QR đã lỗi thời.
    let boHenVanBanDai = null; // Bộ hẹn trì hoãn lưu/xử lý văn bản dài.
    let promiseVanBanDaiDangChay = null; // Promise xử lý văn bản dài hiện tại.
    let noiDungVanBanDaiDangChay = ""; // Nội dung gắn với Promise đang xử lý.
    let noiDungHTMLDangChay = ""; // Định dạng gắn với Promise đang xử lý.
    let boHenLuuLichSu = null; // Bộ hẹn trì hoãn lưu lịch sử.

    let urlHinhAnhHienTai = ""; // URL bộ ảnh đã tải lên.
    let danhSachURLHinhAnh = []; // Danh sách URL của các ảnh trong bộ.
    let urlPDFHienTai = ""; // URL PDF đã tải lên.
    let urlVanBanDaiHienTai = ""; // URL máy chủ lưu cho văn bản dài.
    let noiDungVanBanDaiCuoi = ""; // Văn bản dài gần nhất đã tải lên.
    let noiDungHTMLVanBanDaiCuoi = ""; // Định dạng văn bản gần nhất đã tải lên.

    let idLichSuQRHienTai = ""; // ID bản ghi lịch sử đang chỉnh sửa.
    let khoaLichSuQRHienTai = ""; // Khóa nội dung để xác định bản ghi có đổi hay không.
    let dangChinhSuaQR = false; // Cho biết đang sửa QR từ lịch sử hay tạo mới.

    let dangKiemTraDangNhap = null; // Promise kiểm tra đăng nhập đang chạy.
    let trangThaiDangNhap = null; // Trạng thái đăng nhập đã xác định.
    let yeuCauLuuLichSuDangChay = Promise.resolve(); // Xếp hàng các thao tác lưu lịch sử.

    // Các nội dung QR đã lưu thành công.
    const cacKhoaDaLuu = new Set(); // Các nội dung đã lưu thành công.

    // Các nội dung QR đang được gửi lên máy chủ để lưu.
    // Ngăn nhiều yêu cầu cùng lưu một nội dung trong lúc chờ phản hồi.
    const cacKhoaDangLuu = new Set(); // Các nội dung đang được gửi lên máy chủ.

    // Cầu nối để module con đọc hoặc cập nhật trạng thái đang nằm trong hàm này.
    const ctx = {
        get noiDungXemTruoc() { return noiDungXemTruoc; }, // Trả về vùng hiện nội dung xem trước.
        get maQRHienTai() { return maQRHienTai; }, // Trả về ma trận QR hiện tại.
        set maQRHienTai(value) { maQRHienTai = value; }, // Cho module con cập nhật ma trận QR.
        get dangKiemTraDangNhap() { return dangKiemTraDangNhap; }, // Trả về yêu cầu kiểm tra đăng nhập đang chạy.
        set dangKiemTraDangNhap(value) { dangKiemTraDangNhap = value; }, // Lưu Promise kiểm tra đăng nhập.
        get trangThaiDangNhap() { return trangThaiDangNhap; }, // Đọc trạng thái đăng nhập đã xác định.
        set trangThaiDangNhap(value) { trangThaiDangNhap = value; }, // Cập nhật trạng thái đăng nhập.
        get yeuCauLuuLichSuDangChay() { return yeuCauLuuLichSuDangChay; }, // Đọc hàng đợi lưu lịch sử.
        set yeuCauLuuLichSuDangChay(value) { yeuCauLuuLichSuDangChay = value; }, // Cập nhật hàng đợi lưu.
        get cacKhoaDaLuu() { return cacKhoaDaLuu; }, // Dùng để tránh lưu trùng nội dung.
        get cacKhoaDangLuu() { return cacKhoaDangLuu; }, // Dùng để tránh gửi trùng đồng thời.
        get taoTokenTheoDoiQR() { return taoTokenTheoDoiQR; }, // Cung cấp hàm tạo token theo dõi.
        get taoDuLieuQRTheoDoi() { return taoDuLieuQRTheoDoi; }, // Cung cấp hàm tạo URL theo dõi.
        get qrContainer() { return qrContainer; }, // Vùng hiển thị SVG mã QR.
        get trangThaiQR() { return trangThaiQR; }, // Vùng hiện thông báo trạng thái QR.
        get anNoiDungXemTruoc() { return anNoiDungXemTruoc; }, // Hàm ẩn nội dung xem trước.
        get qrColor() { return qrColor; }, // Ô chọn màu chính của QR.
        get bgColor() { return bgColor; }, // Ô chọn màu nền QR.
        get thongBao() { return thongBao; }, // Hàm hiện thông báo cho người dùng.
        get formContainer() { return formContainer; }, // Vùng chứa biểu mẫu động.
        get CAU_HINH() { return CAU_HINH; }, // Cấu hình các loại biểu mẫu QR.
        get GIOI_HAN_QR_TRUC_TIEP() { return GIOI_HAN_QR_TRUC_TIEP; }, // Ngưỡng văn bản QR trực tiếp.
        get docGiaTri() { return docGiaTri; }, // Hàm đọc giá trị trường nhập.
        get boHenVanBanDai() { return boHenVanBanDai; }, // Đọc timer xử lý văn bản dài.
        set boHenVanBanDai(value) { boHenVanBanDai = value; }, // Đặt hoặc hủy timer văn bản dài.
        get boHenLuuLichSu() { return boHenLuuLichSu; }, // Đọc timer lưu lịch sử.
        set boHenLuuLichSu(value) { boHenLuuLichSu = value; }, // Đặt hoặc hủy timer lưu lịch sử.
        get yeuCauMoiNhat() { return yeuCauMoiNhat; }, // Đọc số thứ tự yêu cầu mới nhất.
        set yeuCauMoiNhat(value) { yeuCauMoiNhat = value; }, // Cập nhật số thứ tự yêu cầu.
        get tabHienTai() { return tabHienTai; }, // Đọc loại QR đang chọn.
        set tabHienTai(value) { tabHienTai = value; }, // Cập nhật loại QR đang chọn.
        get tenMaQR() { return tenMaQR; }, // Ô nhập tên QR dùng khi lưu lịch sử/xuất tệp.
        get urlVanBanDaiHienTai() { return urlVanBanDaiHienTai; }, // Đọc URL văn bản dài đã lưu.
        set urlVanBanDaiHienTai(value) { urlVanBanDaiHienTai = value; }, // Cập nhật URL văn bản dài.
        get noiDungVanBanDaiCuoi() { return noiDungVanBanDaiCuoi; }, // Đọc văn bản dài đã gửi gần nhất.
        set noiDungVanBanDaiCuoi(value) { noiDungVanBanDaiCuoi = value; }, // Cập nhật nội dung văn bản dài.
        get noiDungHTMLVanBanDaiCuoi() { return noiDungHTMLVanBanDaiCuoi; },
        set noiDungHTMLVanBanDaiCuoi(value) { noiDungHTMLVanBanDaiCuoi = value; },
        get duLieuQR() { return duLieuQR; }, // Đọc payload hiện được mã hóa.
        set duLieuQR(value) { duLieuQR = value; }, // Cập nhật payload QR.
        get duLieuGocQR() { return duLieuGocQR; }, // Đọc nội dung gốc trước theo dõi.
        set duLieuGocQR(value) { duLieuGocQR = value; }, // Cập nhật nội dung gốc.
        get noiDungGocQR() { return noiDungGocQR; }, // Đọc nội dung hiển thị/lưu lịch sử.
        set noiDungGocQR(value) { noiDungGocQR = value; }, // Cập nhật nội dung người dùng nhập.
        get dangChinhSuaQR() { return dangChinhSuaQR; }, // Đọc trạng thái đang chỉnh sửa.
        set dangChinhSuaQR(value) { dangChinhSuaQR = value; }, // Cập nhật trạng thái chỉnh sửa.
        get maTheoDoiQRHienTai() { return maTheoDoiQRHienTai; }, // Đọc token QR hiện tại.
        set maTheoDoiQRHienTai(value) { maTheoDoiQRHienTai = value; }, // Cập nhật token QR.
        get khoaTheoDoiQRHienTai() { return khoaTheoDoiQRHienTai; }, // Đọc khóa token/nội dung.
        set khoaTheoDoiQRHienTai(value) { khoaTheoDoiQRHienTai = value; }, // Cập nhật khóa theo dõi.
        get idLichSuQRHienTai() { return idLichSuQRHienTai; }, // Đọc ID lịch sử đang mở.
        set idLichSuQRHienTai(value) { idLichSuQRHienTai = value; }, // Cập nhật ID lịch sử.
        get khoaLichSuQRHienTai() { return khoaLichSuQRHienTai; }, // Đọc khóa nội dung đã lưu.
        set khoaLichSuQRHienTai(value) { khoaLichSuQRHienTai = value; }, // Cập nhật khóa lịch sử.
        get tabsContainer() { return tabsContainer; }, // Vùng chứa nút chọn loại QR.
        $, // Hàm tìm phần tử HTML theo id.
        get xoaQRPreview() { return xoaQRPreview; }, // Cung cấp hàm xóa bản xem trước QR.
        get xuLyThayDoiNoiDung() { return xuLyThayDoiNoiDung; }, // Cung cấp hàm xử lý khi nhập đổi.
        get danhSachURLHinhAnh() { return danhSachURLHinhAnh; }, // Đọc danh sách ảnh đã tải lên.
        set danhSachURLHinhAnh(value) { danhSachURLHinhAnh = value; }, // Cập nhật danh sách ảnh.
        get GIOI_HAN_ANH() { return GIOI_HAN_ANH; }, // Giới hạn dung lượng ảnh.
        get GIOI_HAN_PDF() { return GIOI_HAN_PDF; }, // Giới hạn dung lượng PDF.
        get guiFileLenMayChu() { return guiFileLenMayChu; }, // Cung cấp hàm tải tệp lên máy chủ.
        get kiemTraURL() { return kiemTraURL; }, // Cung cấp hàm xác thực URL.
        get urlHinhAnhHienTai() { return urlHinhAnhHienTai; }, // Đọc URL ảnh hiện tại.
        set urlHinhAnhHienTai(value) { urlHinhAnhHienTai = value; }, // Cập nhật URL ảnh.
        get urlPDFHienTai() { return urlPDFHienTai; }, // Đọc URL PDF hiện tại.
        set urlPDFHienTai(value) { urlPDFHienTai = value; }, // Cập nhật URL PDF.
        get taoQRTuBieuMau() { return taoQRTuBieuMau; }, // Yêu cầu điều phối tạo lại QR.
        get taoMaQR() { return taoMaQR; }, // Hàm chuyển nội dung thành ma trận QR/SVG.
        get svgModule() { return svgModule; }, // Module dựng và hiển thị SVG.
        get datHenLuuLichSuQR() { return datHenLuuLichSuQR; }, // Lên lịch lưu lịch sử.
        get luuLichSuQRNgay() { return luuLichSuQRNgay; } // Lưu lịch sử ngay lập tức.
    };

    // Khởi tạo module SVG với trạng thái giao diện hiện tại.
    const svgModule = createSvgModule(ctx);

    // Khởi tạo các hàm lưu lịch sử, kiểm tra đăng nhập và nạp QR cần sửa.
    const {
        laySVGChoLichSu,
        kiemTraDangNhapQR,
        taoBanGhiLichSuQR,
        datHenLuuLichSuQR,
        luuLichSuQRNgay,
        napQRDeChinhSua
    } = createHistoryModule(ctx);

    // Khởi tạo module xử lý văn bản dài và sự kiện thay đổi nội dung.
    const contentModule = createContentModule(ctx);
    const xuLyThayDoiNoiDung = () => contentModule.xuLyThayDoiNoiDung(); // Chuyển yêu cầu sang module nội dung.

    // -------------------------------------------------
    // 2. TIỆN ÍCH
    // -------------------------------------------------

    function anNoiDungXemTruoc() { // Xóa và ẩn phần nội dung xem trước bổ sung.
        if (!noiDungXemTruoc) return; // Không làm gì nếu HTML không có vùng này.

        noiDungXemTruoc.textContent = ""; // Xóa nội dung cũ.
        noiDungXemTruoc.removeAttribute("title"); // Bỏ tooltip cũ.
        noiDungXemTruoc.style.display = "none"; // Ẩn vùng xem trước.
    }

    function capNhatTrangThai() { // Xóa và ẩn thông báo trạng thái cũ.
        if (!trangThaiQR) return; // Không làm gì nếu HTML không có vùng trạng thái.

        trangThaiQR.textContent = ""; // Xóa thông báo trước đó.
        trangThaiQR.style.display = "none"; // Ẩn vùng trạng thái.
    }

    function thongBao(message) { // Hiện thông báo bằng hộp thoại chung của ứng dụng.
        return window.cmlHopThoai.thongBao(message); // Trả lại kết quả của hộp thoại.
    }

    function taoTokenTheoDoiQR() { // Tạo token ngẫu nhiên an toàn cho URL theo dõi QR.
        if (!window.crypto?.getRandomValues) { // Không tạo token nếu trình duyệt thiếu API bảo mật.
            throw new Error("Trình duyệt không hỗ trợ tạo mã theo dõi an toàn.");
        }

        const bytes = new Uint8Array(16); // Dành 16 byte ngẫu nhiên cho token.
        window.crypto.getRandomValues(bytes); // Lấy số ngẫu nhiên từ bộ sinh an toàn của trình duyệt.
        return Array.from(bytes, (byte) => // Chuyển từng byte thành hai ký tự hexa.
            byte.toString(16).padStart(2, "0")
        ).join("");
    }

    async function taoDuLieuQRTheoDoi(duLieuGoc, requestId) { // Chọn nội dung QR thường hay URL theo dõi.
        if (requestId !== yeuCauMoiNhat) return null;

        if (tabHienTai === "wifi" || tabHienTai === "vcard") { // Giữ payload Wi-Fi/vCard gốc để thiết bị nhận diện trực tiếp.
            maTheoDoiQRHienTai = "";
            khoaTheoDoiQRHienTai = "";
            return duLieuGoc;
        }

        if (dangChinhSuaQR && maTheoDoiQRHienTai) { // Khi sửa, tiếp tục dùng token cũ.
            khoaTheoDoiQRHienTai = JSON.stringify({
                loai_ma_qr: tabHienTai, // Giữ loại QR gắn với token cũ.
                du_lieu_goc_qr: duLieuGoc // Cập nhật nội dung gốc của token.
            });
            return window.location.origin + "/q/" + maTheoDoiQRHienTai; // Trả về URL theo dõi hiện có.
        }

        const coTheTheoDoi = await kiemTraDangNhapQR(); // Chỉ tài khoản đăng nhập mới dùng theo dõi.
        if (requestId !== yeuCauMoiNhat) return null; // Bỏ kết quả nếu có yêu cầu mới hơn.

        if (!coTheTheoDoi) { // Người chưa đăng nhập mã hóa nội dung gốc, không tạo token.
            maTheoDoiQRHienTai = ""; // Xóa token vì QR không theo dõi lượt quét.
            khoaTheoDoiQRHienTai = ""; // Xóa khóa tương ứng với token.
            if (tabHienTai === "pdf") {
                return taoURLXemPDF(duLieuGoc);
            }
            return duLieuGoc; // Mã hóa nội dung gốc trực tiếp vào QR.
        }

        const khoa = JSON.stringify({ // Tạo khóa dựa trên loại QR và nội dung gốc.
            loai_ma_qr: tabHienTai, // Loại QR là một phần của khóa nội dung.
            du_lieu_goc_qr: duLieuGoc // Nội dung gốc là phần còn lại của khóa.
        });

        if (khoa !== khoaTheoDoiQRHienTai) { // Chỉ tạo token mới khi nội dung thay đổi.
            maTheoDoiQRHienTai = taoTokenTheoDoiQR(); // Lưu token cho QR hiện tại.
            khoaTheoDoiQRHienTai = khoa; // Ghi nhớ nội dung gắn với token.
        }

        return window.location.origin + "/q/" + maTheoDoiQRHienTai; // QR đăng nhập trỏ đến đường dẫn theo dõi.
    }

    function xoaQRPreview() { // Xóa QR và các thông tin trạng thái của bản xem trước.
        qrContainer.replaceChildren(); // Xóa SVG QR đang hiển thị.
        maQRHienTai = null; // Báo rằng hiện không có ma trận QR.
        anNoiDungXemTruoc(); // Ẩn nội dung xem trước bổ sung.
        capNhatTrangThai(); // Xóa thông báo trạng thái cũ.
    }

    function capNhatTrangTriQR() {
        if (window.cmlDangNapThietLapQR) return;

        try {
            if (svgModule.capNhatTrangTri()) {
                if (duLieuQR && noiDungGocQR) {
                    datHenLuuLichSuQR();
                }
                return;
            }
        } catch (error) {
            console.error("CML-QR: Không thể cập nhật trang trí mã QR:", error);
            return;
        }

        taoQRTuBieuMau(false, true);
    }

    function docGiaTri(id) { // Đọc trường có id theo quy ước cml_<id>.
        const input = $("cml_" + id); // Tìm phần tử nhập tương ứng.
        return input ? input.value : ""; // Trả về chuỗi rỗng nếu trường chưa tồn tại.
    }

        

    let promiseThuVienQR = null;


  

    async function taoQRTuBieuMau(
            hienThiLoi = false,// hienThiLoi = false: mặc định không hiện thông báo lỗi khi người dùng đang nhập.
            choLuuLichSu = true, // choLuuLichSu = true: mặc định cho phép lên lịch lưu lịch sử tạo mã QR.
            taoVanBanDaiNgay = false
        ) {
            // Tăng mã yêu cầu để nhận biết lần tạo QR mới nhất.
            // Giúp bỏ qua kết quả cũ nếu người dùng thay đổi nội dung liên tục.
            const requestId = ++yeuCauMoiNhat; // Đánh dấu đây là yêu cầu tạo QR mới nhất.

            // Nếu cần lưu lịch sử, hủy lịch lưu trước đó để tránh lưu nhiều lần liên tiếp.
            if (choLuuLichSu) { // Chỉ hủy lịch lưu tự động khi lần tạo này có lưu lịch sử.
                clearTimeout(boHenLuuLichSu); // Không để timer cũ lưu dữ liệu vừa bị thay đổi.
            }

            // Khai báo biến chứa nội dung sẽ được mã hóa thành QR.
            let text; // Nội dung đã chuẩn hóa, sẽ được mã hóa vào QR.

            try {
                // Lấy nội dung từ biểu mẫu dựa trên loại QR đang được chọn.
                text = layNoiDungQR(tabHienTai, urlHinhAnhHienTai, urlPDFHienTai); // Lấy nội dung phù hợp loại QR đang chọn.
            } catch (error) {
                // Nếu dữ liệu không hợp lệ, xóa dữ liệu QR hiện tại.
                duLieuQR = "";
                duLieuGocQR = "";
                noiDungGocQR = "";
                xoaQRPreview();

                // Chỉ hiện thông báo lỗi khi được yêu cầu.
                // Tránh hiển thị lỗi liên tục trong lúc người dùng nhập dữ liệu.
                if (hienThiLoi) {
                    thongBao(error.message, "error");
                }

                // Dừng hàm vì không có dữ liệu hợp lệ để tạo QR.
                return;
            }

            // Kiểm tra trường hợp người dùng đang tạo QR từ văn bản dài.
            // Chỉ áp dụng cho tab văn bản ("text").
            // TextEncoder().encode(text).length tính số byte UTF-8 của nội dung.
            // Nếu vượt giới hạn QR trực tiếp, chuyển sang xử lý văn bản dài.
            const laVanBanDai = // Văn bản dài phải lưu trên máy chủ rồi mã hóa URL.
                tabHienTai === "text" &&
                (
                    new TextEncoder().encode(text).length >
                        GIOI_HAN_QR_TRUC_TIEP ||
                    Boolean(
                        document.getElementById("cml_duLieu")
                            ?.dataset.hasFormatting
                    )
                );
            const noiDungHTML = laVanBanDai
                ? document.getElementById("cml_duLieu")
                    ?.innerHTML || ""
                : "";

            if (laVanBanDai) {
                // Xóa mã QR xem trước hiện tại.
                xoaQRPreview();

                // Hủy lịch xử lý văn bản dài trước đó nếu có.
                clearTimeout(boHenVanBanDai);

                if (!choLuuLichSu) { // Khi đang nạp/chỉnh sửa thì xử lý ngay, không debounce.
                    await contentModule.taoQRVanBanDai(
                        text,
                        requestId,
                        false,
                        noiDungHTML
                    );
                    return;
                }

                if (taoVanBanDaiNgay) {
                    try {
                        await contentModule.taoQRVanBanDai(
                            text,
                            requestId,
                            true,
                            noiDungHTML
                        );
                    } catch (error) {
                        if (requestId !== yeuCauMoiNhat) return;
                        xoaQRPreview();
                        thongBao(
                            "Không tạo được QR văn bản dài: " + error.message,
                            "error"
                        );
                    }
                    return;
                }

                // Đợi 1 giây sau lần thay đổi gần nhất rồi mới xử lý.
                // Giúp tránh gửi yêu cầu liên tục khi người dùng đang nhập.
                boHenVanBanDai = setTimeout(async () => { // Chờ người dùng ngừng nhập rồi mới gửi văn bản dài.
                    boHenVanBanDai = null;
                    // Tạo mã yêu cầu mới cho lần xử lý văn bản dài.
                    const id = ++yeuCauMoiNhat;
                    const promise = contentModule.taoQRVanBanDai(
                        text,
                        id,
                        true,
                        noiDungHTML
                    );
                    promiseVanBanDaiDangChay = promise;
                    noiDungVanBanDaiDangChay = text;
                    noiDungHTMLDangChay = noiDungHTML;

                    try { // Thử lưu văn bản dài và tạo QR từ URL trả về.
                        // Gọi hàm xử lý riêng dành cho văn bản dài.
                        // Hàm này có thể gửi nội dung lên máy chủ
                        // và tạo QR từ đường dẫn lưu trữ nội dung.
                        await promise;
                    } catch (error) {
                        // Nếu đã có yêu cầu mới hơn, bỏ qua lỗi của yêu cầu cũ.
                        if (id !== yeuCauMoiNhat) return;

                        // Xóa phần xem trước nếu tạo QR thất bại.
                        xoaQRPreview();

                        // Hiển thị thông báo lỗi.
                        thongBao(
                            "Không tạo được QR văn bản dài: " + error.message,
                            "error"
                        );
                    } finally {
                        if (promiseVanBanDaiDangChay === promise) {
                            promiseVanBanDaiDangChay = null;
                            noiDungVanBanDaiDangChay = "";
                            noiDungHTMLDangChay = "";
                        }
                    }
                }, 1000);

                // Dừng hàm hiện tại vì văn bản dài có quy trình riêng.
                return;
            }

            try {
                const duLieuTheoDoi = await taoDuLieuQRTheoDoi(
                    text,
                    requestId
                );
                if (requestId !== yeuCauMoiNhat || !duLieuTheoDoi) return;

                // BƯỚC QUAN TRỌNG:
                // Gọi hàm taoMaQR(text) để tạo cấu trúc mã QR từ nội dung.
                const result = await taoMaQR(duLieuTheoDoi); // Tạo ma trận QR và SVG.

                // Nếu trong lúc chờ tạo QR đã có yêu cầu mới hơn,
                // bỏ qua kết quả cũ để tránh hiển thị sai nội dung.
                if (requestId !== yeuCauMoiNhat) return;

                // Lưu nội dung QR hiện tại vào biến quản lý dữ liệu.
                duLieuQR = duLieuTheoDoi;
                duLieuGocQR = text;
                noiDungGocQR = text;

                // Lưu đối tượng QR để sử dụng cho các thao tác tiếp theo.
                maQRHienTai = result.qr;

                // HIỂN THỊ MÃ QR:
                // Lấy SVG do taoMaQR(text) trả về và hiển thị trên giao diện.
                svgModule.hienThiSVG(result.svg); // Vẽ SVG vào vùng xem trước.

                // Nếu cho phép lưu lịch sử, lên lịch lưu QR.
                if (choLuuLichSu) {
                    datHenLuuLichSuQR();
                }
            } catch (error) {
                // Bỏ qua lỗi nếu kết quả thuộc về yêu cầu cũ.
                if (requestId !== yeuCauMoiNhat) return;

                // Xóa mã QR xem trước khi xảy ra lỗi.
                xoaQRPreview();

                // Nếu được yêu cầu, thông báo lỗi cho người dùng.
                if (hienThiLoi) {
                    thongBao(
                        "Không thể tạo mã QR: " + error.message,
                        "error"
                    );
                } else {
                    // Nếu không hiện thông báo trên giao diện,
                    // ghi lỗi vào Console để hỗ trợ kiểm tra chương trình.
                    console.error("CML-QR:", error);
                }
            }

        }

    window.cmlChuanBiQRTruocKhiTuyChinh = async () => {
        if (qrContainer.querySelector("svg")) return true;

        const noiDungHienTai =
            tabHienTai === "text"
                ? docGiaTri("duLieu").normalize("NFC")
                : "";
        const htmlHienTai =
            document.getElementById("cml_duLieu")
                ?.dataset.hasFormatting
                ? document.getElementById("cml_duLieu").innerHTML
                : "";
        if (
            promiseVanBanDaiDangChay &&
            noiDungHienTai === noiDungVanBanDaiDangChay &&
            htmlHienTai === noiDungHTMLDangChay
        ) {
            await promiseVanBanDaiDangChay;
            return Boolean(qrContainer.querySelector("svg"));
        }

        clearTimeout(boHenVanBanDai);
        boHenVanBanDai = null;
        await taoQRTuBieuMau(true, true, true);
        return Boolean(qrContainer.querySelector("svg"));
    };

      
    // Upload implementation moved to tai_tep_qr.js.

    // Form creation is handled by bieu_mau_nhap_qr.js.

    // Export workflows are handled by xuat_ma_qr.js.

    function datLaiTrangTriQR() {
        const controls = document.querySelectorAll(
            "#khuVucTrangTriQR input, " +
            "#khuVucTrangTriQR select, " +
            "#khuVucTrangTriQR textarea, " +
            "#cmlQrCompat input, #cmlQrCompat select, #cmlQrCompat textarea"
        );
        const dangNapThietLapCu = window.cmlDangNapThietLapQR;

        window.cmlDangNapThietLapQR = true;
        try {
            controls.forEach((control) => {
                if (control.type === "file") {
                    control.value = "";
                } else if (
                    control.type === "checkbox" ||
                    control.type === "radio"
                ) {
                    control.checked = control.defaultChecked;
                } else if (control.tagName === "SELECT") {
                    const defaultIndex = Array.from(control.options).findIndex(
                        (option) => option.defaultSelected
                    );
                    control.selectedIndex = defaultIndex >= 0 ? defaultIndex : 0;
                } else {
                    control.value = control.defaultValue;
                }
            });

            controls.forEach((control) => {
                if (control.type === "file") return;
                if (control.type === "radio" && !control.checked) return;

                const eventName =
                    control.type === "color" || control.type === "range" ||
                    control.tagName === "TEXTAREA"
                        ? "input"
                        : "change";
                control.dispatchEvent(new Event(eventName, { bubbles: true }));
            });
        } finally {
            window.cmlDangNapThietLapQR = dangNapThietLapCu;
        }
    }

    function lamMoi(hienThongBao = true) { // Đặt lại biểu mẫu và trạng thái QR về ban đầu.
        clearTimeout(boHenVanBanDai); // Hủy yêu cầu văn bản dài đang chờ.
        clearTimeout(boHenLuuLichSu); // Hủy lần lưu lịch sử đang chờ.

        yeuCauMoiNhat++; // Vô hiệu hóa kết quả bất đồng bộ đang chạy.

        // Giải phóng URL tạm cho các tệp xem trước đã chọn.
        formContainer.querySelectorAll("[data-preview-url]").forEach(
            (element) => giaiPhongPreview(element)
        );
        formContainer.querySelectorAll("[data-object-url]").forEach((element) => {
            URL.revokeObjectURL(element.dataset.objectUrl);
            delete element.dataset.objectUrl;
        });

        // Xóa trường nhập và đặt lại các lựa chọn về mặc định.
        formContainer.querySelectorAll(
            "input, textarea, select, [contenteditable='true']"
        ).forEach((input) => {
            if (input.type === "file") {
                // Xóa tệp đã chọn.
                input.value = "";
            } else if (input.type === "checkbox" || input.type === "radio") {
                // Bỏ chọn các ô đánh dấu và nút radio.
                input.checked = false;
            } else if (input.tagName === "SELECT") {
                // Đặt lại lựa chọn đầu tiên.
                input.selectedIndex = 0;
            } else {
                // Xóa URL, văn bản, số điện thoại và các trường nhập khác.
                input.value = "";
            }
        });


        if (qrColor) qrColor.value = "#000000"; // Đặt lại màu QR mặc định.
        if (bgColor) bgColor.value = "#ffffff"; // Đặt lại màu nền mặc định.
        if (tenMaQR) tenMaQR.value = ""; // Xóa tên QR.

        // Xóa các URL, dữ liệu và khóa liên quan đến QR trước đó.
        urlHinhAnhHienTai = ""; // Bỏ URL ảnh hiện tại.
        danhSachURLHinhAnh = []; // Xóa danh sách ảnh đã tải.
        urlPDFHienTai = ""; // Bỏ URL PDF hiện tại.
        urlVanBanDaiHienTai = ""; // Bỏ URL văn bản dài đã lưu.
        noiDungVanBanDaiCuoi = ""; // Xóa nội dung văn bản dài cũ.
        noiDungHTMLVanBanDaiCuoi = "";
        duLieuQR = ""; // Xóa payload QR.
        duLieuGocQR = ""; // Xóa dữ liệu gốc.
        noiDungGocQR = ""; // Xóa nội dung gốc.
        maTheoDoiQRHienTai = ""; // Xóa token theo dõi.
        khoaTheoDoiQRHienTai = ""; // Xóa khóa token.
        idLichSuQRHienTai = ""; // Ngắt liên kết với bản ghi lịch sử.
        khoaLichSuQRHienTai = ""; // Xóa khóa nhận diện bản ghi.
        dangChinhSuaQR = false;
        cacKhoaDaLuu.clear();

        xoaQRPreview(); // Xóa QR trước khi các điều khiển trang trí phát sự kiện.
        datLaiTrangTriQR(); // Đặt màu, logo, kiểu mẫu và khung về mặc định.

        // Giải phóng ảnh/PDF xem trước.
        formContainer.querySelectorAll("img, iframe").forEach((element) => { // Gỡ nguồn ảnh/PDF để nhả tài nguyên.
            element.removeAttribute("src");
        });

        formContainer.querySelectorAll("[data-pdf-link]").forEach(
            (element) => element.remove()
        );

        const tenAnh = $("cml_tenHinhAnh");
        if (tenAnh) tenAnh.textContent = "Chưa chọn ảnh.";

        const tenPDF = $("cml_filePDF")?.parentElement
            ?.querySelector("p.text-slate-600");

        if (tenPDF) tenPDF.textContent = "Chưa chọn file PDF.";

        formContainer.querySelectorAll("img, iframe").forEach((element) => {
            element.classList.add("hidden");
        });
        formContainer.querySelectorAll('[role="progressbar"]').forEach((bar) => {
            bar.parentElement.classList.add("hidden");
            bar.firstElementChild.style.width = "0";
            bar.removeAttribute("aria-valuenow");
            const status = bar.parentElement.querySelector("p");
            if (status) status.textContent = "";
        });

        taoQRTuBieuMau(false, false); // Gọi lại quy trình mà không bật lưu lịch sử.

        if (hienThongBao) {
            thongBao("Đã làm mới nội dung.", "success"); // Báo cho người dùng biết thao tác hoàn tất.
        }
    }

    // History and edit workflows are handled by quan_ly_lich_su_qr.js.

    $("btnQuayLaiLoaiQR")?.addEventListener("click", () => lamMoi(false));

    tabsContainer.addEventListener("click", (event) => { // Bắt sự kiện chọn loại QR.
        const button = event.target.closest("[data-tab]"); // Tìm nút loại QR gần điểm click nhất.

        if (!button || !tabsContainer.contains(button)) return; // Bỏ qua click ngoài nút chọn loại.

        taoBieuMau(ctx, button.dataset.tab); // Dựng biểu mẫu của loại QR vừa chọn.
    });

    $("btnTaiQR")?.addEventListener("click", () => taiTheoDinhDang(ctx)); // Xuất QR theo định dạng người dùng chọn.

    qrColor?.addEventListener("input", () => { // Vẽ lại QR khi màu chính thay đổi.
        if (window.cmlDangNapThietLapQR) return; // Bỏ qua sự kiện khi đang nạp thiết lập đã lưu.
        capNhatTrangTriQR(); // Đổi màu trên ma trận hiện tại thay vì tạo lại nội dung.
    });

    bgColor?.addEventListener("input", () => { // Vẽ lại QR khi màu nền thay đổi.
        if (window.cmlDangNapThietLapQR) return; // Bỏ qua sự kiện nạp thiết lập.
        capNhatTrangTriQR(); // Đổi nền trên ma trận hiện tại.
    });
    // Cập nhật QR khi kiểu điểm hoặc màu mắt QR thay đổi.
    document.querySelectorAll('input[name="kieuDiemQR"],#mauMatQR,#mauNenMatQR,#kieuMatNgoaiQR,#kieuMatTrongQR').forEach(el => {
        el.addEventListener("change", () => {
            if (!window.cmlDangNapThietLapQR) { // Không tạo lại trong lúc nạp thiết lập.
                capNhatTrangTriQR(); // Vẽ lại ma trận hiện có và lưu lịch sử.
            }
        });
    });

    tenMaQR?.addEventListener("input", () => { // Lên lịch cập nhật lịch sử khi tên QR đổi.
        if (duLieuQR && noiDungGocQR) {
            datHenLuuLichSuQR(); // Cập nhật tên QR trong lịch sử sau một khoảng trễ.
        }
    });

    $("btnLichSu")?.addEventListener("click", async (event) => { // Lưu QR hiện tại rồi mở trang lịch sử.
        event.preventDefault(); // Ngăn hành vi mặc định của liên kết/nút.
        if (!(await luuLichSuQRNgay())) return; // Không chuyển trang nếu lưu thất bại.
        window.location.href = "ho_so.html"; // Mở trang danh sách QR đã lưu.
    });

    // -------------------------------------------------
    // 14. KHỞI TẠO
    // -------------------------------------------------

    anNoiDungXemTruoc(); // Xóa nội dung xem trước cũ khi khởi động.
    capNhatTrangThai(); // Ẩn trạng thái cũ.
    taoBieuMau(ctx, "url"); // Hiển thị biểu mẫu URL mặc định.
    const editQrId = new URLSearchParams(window.location.search).get(
        "editQr"
    );
    if (editQrId) void napQRDeChinhSua(editQrId); // Nếu có ID trên URL, nạp QR để chỉnh sửa.

    console.log("CML-QR: Đã khởi tạo trình tạo mã QR."); // Ghi nhận ứng dụng đã khởi chạy.
});