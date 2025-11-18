const mongoose = require("mongoose");

const facultySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
    decano:{
      type: mongoose.Schema.Types.ObjectId, ref: "User",
    }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Faculty || mongoose.model("Faculty", facultySchema);
