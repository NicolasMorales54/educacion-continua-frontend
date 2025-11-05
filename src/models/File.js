const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String }, // Para Cloudinary
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.models.File || mongoose.model("File", fileSchema);
