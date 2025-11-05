const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: {
      type: String,
      enum: [
        "creacion",
        "envio_revision",
        "observacion",
        "correccion",
        "aprobacion",
        "rechazo"
      ],
      required: true
    },
    description: { type: String },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Activity || mongoose.model("Activity", activitySchema);
