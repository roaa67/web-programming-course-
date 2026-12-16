const mongoose = require("mongoose");

const mealPlanSchema = new mongoose.Schema(
  {
    recipeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recipe",
      required: true,
    },
    recipeName: { type: String, required: true },
    day: {
      type: String,
      required: true,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
    },
    mealType: {
      type: String,
      required: true,
      enum: ["Breakfast", "Lunch", "Dinner"],
    },
    scheduledDate: { type: Date, required: true },
    notes: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("MealPlan", mealPlanSchema);
