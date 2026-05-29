const mongoose = require("mongoose");

const motorcycleSchema = new mongoose.Schema(
  {
    brand: { type: String, required: true, trim: true, maxlength: 100 },
    model: { type: String, required: true, trim: true, maxlength: 100 },
    year: { type: Number, required: true, min: 1900, max: new Date().getFullYear() + 1 },
    engine: { type: String, required: true, trim: true, maxlength: 50 },
    price: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Motorcycle", motorcycleSchema);
