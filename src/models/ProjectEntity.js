const mongoose = require("mongoose");

const projectEntitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    entity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Entity",
      required: true,
    },
    aporteEspecie: {
      type: Number,
      default: 0,
      min: 0,
    },
    aporteEfectivo: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.ProjectEntity ||
  mongoose.model("ProjectEntity", projectEntitySchema);
