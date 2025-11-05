const mongoose = require("mongoose");
const reviewHistorySchema = new mongoose.Schema(
  {
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    comment: { type: String },
    status: {
      type: String,
      enum: ["enviado", "en_revision", "observado", "aprobado", "rechazado"],
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.ReviewHistory ||
  mongoose.model("ReviewHistory", reviewHistorySchema);
