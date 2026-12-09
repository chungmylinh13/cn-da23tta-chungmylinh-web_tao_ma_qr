"use strict";

const mongoose = require("mongoose");

const lichSuQRSchema = new mongoose.Schema(
    {
        tai_khoan_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TaiKhoan",
            required: true,
            index: true
        },

        ten_ma_qr: {
            type: String,
            trim: true,
            default: "Mã QR chưa đặt tên",
            maxlength: 200
        },

        loai_ma_qr: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50
        },

        // Nội dung gốc do người dùng nhập, hoặc URL của ảnh/PDF.
        noi_dung: {
            type: String,
            required: true,
            maxlength: 1048576
        },

        // Lưu mã QR dưới dạng SVG để hiển thị trong lịch sử.
        svg_qr: {
            type: String,
            default: ""
        },

        ma_theo_doi: {
            type: String,
            trim: true,
            maxlength: 32
        },

        luot_quet: {
            type: Number,
            default: 0,
            min: 0
        },

        lan_quet_cuoi: {
            type: Date,
            default: null
        },

        du_lieu_goc_qr: {
            type: String,
            default: "",
            maxlength: 1048576
        },

        // Dữ liệu thực tế được mã hóa bên trong QR.
        du_lieu_qr: {
            type: String,
            default: ""
        },

        mau_qr: {
            type: String,
            default: "#000000"
        },

        mau_nen: {
            type: String,
            default: "#ffffff"
        },

        thiet_lap_trang_tri: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        }
    },
    {
        timestamps: true,
        collection: "qr_lich_su"
    }
);

lichSuQRSchema.index({ tai_khoan_id: 1, createdAt: -1 });
lichSuQRSchema.index({ ma_theo_doi: 1 }, { unique: true, sparse: true });

module.exports =
    mongoose.models.LichSuQR ||
    mongoose.model("LichSuQR", lichSuQRSchema);
