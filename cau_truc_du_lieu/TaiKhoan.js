
const mongoose = require('mongoose');

const taiKhoanSchema = new mongoose.Schema({
    ho_ten: {
        type: String,
        trim: true,
        default: ''
    },

    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },

    so_dien_thoai: {
        type: String,
        trim: true,
        default: ''
    },

    mat_khau: {
        type: String,
        required: true,
        select: false
    },
    maDatLaiMatKhau: { type: String, select: false },
    hetHanDatLaiMatKhau: { type: Date, select: false }
}, {
    timestamps: true,
    collection: 'tai_khoan'
});

module.exports = mongoose.model('TaiKhoan', taiKhoanSchema);
