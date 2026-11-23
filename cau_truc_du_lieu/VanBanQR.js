
"use strict";

const mongoose = require("mongoose");

const VanBanQRScheme = new mongoose.Schema(
    {
        maVanBan: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        noiDung: {
            type: String,
            required: true
        },
        noiDungHTML: {
            type: String,
            default: ""
        },
        ngayTao: {
            type: Date,
            default: Date.now
        }
    },
    {
        collection: "qr_van_ban"
    }
);

module.exports = mongoose.model("VanBanQR", VanBanQRScheme);
