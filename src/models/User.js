const mongoose = require("mongoose");
const userSchema = new mongoose.Schema(
  {
    codigo: { type: String, required: true },

    // ✅ Asegúrate de que los valores del enum estén entre comillas
    tipo_documento: {
      type: String,
      enum: [
        "CC", // Cédula de ciudadanía
        "TI", // Tarjeta de identidad
        "CE", // Cédula de extranjería
        "PA", // Pasaporte
        "RC", // Registro civil de nacimiento
        "PEP", // Permiso especial de permanencia
        "NIT", // Número de Identificación Tributaria (para personas jurídicas)
        "CD", // Carné diplomático
        "NUIP", // Número único de identificación personal
        "DNI", // Documento nacional de identidad (otros países)
      ],
      required: true,
    },

    dni: { type: String, required: true },
    name: { type: String, required: true },
    firstName: { type: String, required: true },
    secondName: { type: String },
    firstLastName: { type: String, required: true },
    secondLastName: { type: String },
    celular: { type: String },
    email: { type: String, required: true },
    dateofBirth: { type: Date },
    dateofExpedition: { type: Date },
    placeofExpedition: { type: String },
    civilStatus: {
      type: String,
      enum: [
        "soltero",
        "casado",
        "union libre",
        "separado",
        "divorciado",
        "viudo",
      ],
    },
    direction: { type: String },
    academic_program: { type: String },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
    },
    grupo_investigacion: { type: String },
    institucion: {
      type: String,
      default: "Universidad Francisco de Paula Santander",
    },

    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: [
        "director_programa",
        "decano",
        "fries",
        "vicerrectoria",
        "docente",
        "estudiante",
        "formulador",
        "administrador",
      ],
      required: true,
      default: "formulador",
    },
    enable: { type: Boolean, default: true },
    delete: { type: Boolean, default: false },

    // ✅ Archivos en Cloudinary
    profileImage: { type: String },
    resume: { type: String },
    resumePublicId: { type: String },
    imagePublicId: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
