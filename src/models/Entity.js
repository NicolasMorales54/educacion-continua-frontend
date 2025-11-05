const mongoose = require("mongoose");

const entitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    nit: {
      type: String, required: true,
    },
    typeEntity: {
      type: String,
      enum: [
        "pública",
        "privada",
        "mixta",
        "internacional",
        "comunitaria",
        "institucional" // Para entidades internas de la universidad
      ],
      required: true,
    },
    sector: {
      type: String,
      enum: [
        "educación",
        "salud",
        "tecnología",
        "cultural",
        "ambiental",
        "agropecuario",
        "turismo",
        "comercio",
        "otro"
      ],
      default: "otro",
    },
    representative: {
      type: String,
    },
    contactEmail: {
      type: String,
      lowercase: true,
    },
    contactPhone: {
      type: String,
    },
    address: {
      type: String,
    },
    city: {
      type: String,
    },
    country: {
      type: String,
      default: "Colombia",
    },
    website: {
      type: String,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Entity || mongoose.model("Entity", entitySchema);
