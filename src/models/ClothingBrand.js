const mongoose = require("mongoose");

const clothingBrandSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    foundedYear: { type: Number, required: true, min: 1800, max: new Date().getFullYear() },
    category: {
      type: String,
      required: true,
      enum: ["luxury", "casual", "sport", "fashion", "streetwear"],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ClothingBrand", clothingBrandSchema);
