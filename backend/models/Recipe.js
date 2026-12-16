const mongoose = require("mongoose");

const recipeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    ingredients: {
      type: [String],
      required: true,
      validate: (v) => v.length > 0 && v.every((i) => i.trim().length > 0),
    },
    instructions: { type: String, required: true, trim: true },
    image: {
      type: String,
      required: true,
      match: /^(https?:\/\/|\/assets\/plate\d+\.webp$)/i,
    },
    cookingTime: { type: Number, required: true, min: 1 },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Easy",
    },
    videoUrl: {
      type: String,
      default: "",
      validate: (v) => !v || /^https?:\/\//i.test(v),
    },
    chef: { type: String, trim: true, default: "Gather & Graze" },
    calories: { type: Number, min: 0, default: null },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Recipe", recipeSchema);
