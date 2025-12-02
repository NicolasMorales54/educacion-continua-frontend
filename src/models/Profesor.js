// models/Profesor.js
const mongoose = require("mongoose");

const profesorSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  nombre: { type: String, required: true },
  facultad: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" },
  activo: { type: Boolean, default: true },
});

module.exports =
  mongoose.models.Profesor || mongoose.model("Profesor", profesorSchema);
