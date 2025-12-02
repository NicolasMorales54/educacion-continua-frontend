const mongoose = require("mongoose");

const ProgramSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  code: {
    type: String,
    required: true,
    unique: true
  },

  // Cada programa pertenece a UNA facultad
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Faculty",
    required: true
  },

  // Director del programa (usuario con rol director_programa)
  director: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  description: String,

  active: {
    type: Boolean,
    default: true
  }

}, { timestamps: true });

module.exports = mongoose.model("Program", ProgramSchema);
