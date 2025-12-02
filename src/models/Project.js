const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    title: { type: String, required: true },
    typeProject: {
      type: String,
      enum: ["Remunerado", "Solidarío"],
      required: true,
    },
    totalValue: { type: Number },
    year: { type: Number, required: true },
    semester: { type: String, enum: ["primero", "segundo"], required: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" },
    academicUnit: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },

    // 🔄 ESTADO DEL PROYECTO (flujo de aprobación)
    status: {
      type: String,
      enum: [
        "en_formulacion", // creado por el formulador
        "en_revision_director", // enviado al director de programa
        "en_revision_decano", // revisión del decano
        "en_revision_fries", // revisión del FRIES
        "en_revision_vicerrectoria", // revisión de la Vicerrectoría
        "aprobado", // validado por la Vicerrectoría
        "rechazado", // devuelto o no aprobado
      ],
      default: "en_formulacion",
    },

    // 🔁 HISTORIAL DE REVISIONES
    /* reviewHistory: [
      {
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        role: {
          type: String,
          enum: ["director_programa", "decano", "fries", "vicerrectoria"],
        },
        comment: { type: String },
        status: {
          type: String,
          enum: [
            "enviado",
            "en_revision",
            "observado",
            "aprobado",
            "rechazado",
          ],
        },
        date: { type: Date, default: Date.now },
      },
    ], */

    description: { type: String },
    justification: { type: String },
    location: { type: String },
    objectiveGeneral: { type: String },
    objectivesSpecific: [String],

    // 👥 POBLACIONES BENEFICIARIAS
    populations: {
      ciclo_vital: [
        {
          name: { type: String, required: true },
          numberOfPeople: { type: Number, required: true },
        },
      ],
      condicion: [
        {
          name: { type: String, required: true },
          numberOfPeople: { type: Number, required: true },
        },
      ],
      grupo: [
        {
          name: { type: String, required: true },
          numberOfPeople: { type: Number, required: true },
        },
      ],
    },
    results: [
      {
        product: { type: String, required: true }, // Resultado o producto
        acceptanceCriteria: { type: String }, // Criterio de aceptación
        indicator: { type: String }, // Indicador verificable
        beneficiary: { type: String }, // Beneficiario
      },
    ],

    // 🧩 NUEVO: Impactos del proyecto
    impacts: [
      {
        expectedImpact: { type: String, required: true }, // Descripción del impacto
        term: {
          type: String,
          enum: ["corto", "mediano", "largo"], // Select de plazos
          required: true,
        },
        indicators: { type: String }, // Indicadores del impacto
        assumptions: { type: String }, // Supuestos
      },
    ],

    // 🏢 ENTIDADES VINCULADAS
    entity: [{ type: mongoose.Schema.Types.ObjectId, ref: "ProjectEntity" }],

    // 👨‍🏫 RELACIONES CON USUARIOS
    director: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    coauthors: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // 📎 DOCUMENTOS ADJUNTOS (PDF, XLSX, DOCX, ZIP, etc.)
    documents: [
      {
        name: { type: String, required: true }, // Ej: Plan de trabajo, Presupuesto
        url: { type: String, required: true }, // Enlace Cloudinary o servidor local
        type: { type: String }, // Ej: "pdf", "excel", "docx"
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        uploadedAt: { type: Date, default: Date.now },
        publicId: { type: String },
      },
    ],
    program:
    {
      type: mongoose.Schema.Types.ObjectId, ref: "Program",
    }
    ,
    // 🗒️ COMENTARIOS GENERALES
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Project || mongoose.model("Project", projectSchema);
