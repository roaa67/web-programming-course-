require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const cors = require("cors");
const Recipe = require("./models/Recipe");
const MealPlan = require("./models/MealPlan");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const validId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fields = [
  "name",
  "category",
  "area",
  "ingredients",
  "instructions",
  "image",
  "cookingTime",
  "difficulty",
  "videoUrl",
  "featured",
  "chef",
  "calories",
];
const recipeInput = (body) =>
  Object.fromEntries(
    fields.filter((k) => Object.hasOwn(body || {}, k)).map((k) => [k, body[k]]),
  );

app.get("/api/health", (req, res) =>
  res.json({
    status: "ok",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  }),
);

// Main collection: recipes
app.get(
  "/api/recipes",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.category)
      filter.category = new RegExp(`^${escapeRegex(req.query.category)}$`, "i");
    if (req.query.area)
      filter.area = new RegExp(`^${escapeRegex(req.query.area)}$`, "i");
    if (req.query.search)
      filter.$or = ["name", "chef", "area", "ingredients", "category"].map(
        (key) => ({ [key]: new RegExp(escapeRegex(req.query.search), "i") }),
      );
    const recipes = await Recipe.find(filter).sort({ createdAt: -1 });
    res.json(recipes);
  }),
);
app.get(
  "/api/recipes/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id))
      return res.status(400).json({ message: "Invalid recipe id" });
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });
    res.json(recipe);
  }),
);
app.post(
  "/api/recipes",
  asyncHandler(async (req, res) => {
    const required = [
      "name",
      "category",
      "area",
      "ingredients",
      "instructions",
      "image",
      "cookingTime",
    ];
    const missing = required.filter(
      (k) =>
        req.body[k] === undefined ||
        req.body[k] === "" ||
        (k === "ingredients" &&
          (!Array.isArray(req.body[k]) || !req.body[k].length)),
    );
    if (missing.length)
      return res
        .status(400)
        .json({ message: `Missing or invalid fields: ${missing.join(", ")}` });
    const recipe = await Recipe.create(recipeInput(req.body));
    res.status(201).json(recipe);
  }),
);
app.put(
  "/api/recipes/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id))
      return res.status(400).json({ message: "Invalid recipe id" });
    const recipe = await Recipe.findByIdAndUpdate(
      req.params.id,
      recipeInput(req.body),
      { new: true, runValidators: true },
    );
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });
    res.json(recipe);
  }),
);
app.delete(
  "/api/recipes/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id))
      return res.status(400).json({ message: "Invalid recipe id" });
    const recipe = await Recipe.findByIdAndDelete(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });
    res.json({ message: "Recipe deleted" });
  }),
);

// Second collection: visitor-created weekly meal plans
app.get(
  "/api/mealplans",
  asyncHandler(async (req, res) => {
    const plans = await MealPlan.find()
      .populate("recipeId")
      .sort({ scheduledDate: 1 });
    res.json(plans);
  }),
);
app.post(
  "/api/mealplans",
  asyncHandler(async (req, res) => {
    const {
      recipeId,
      day,
      mealType,
      scheduledDate,
      notes = "",
    } = req.body || {};
    if (!recipeId || !validId(recipeId) || !day || !mealType || !scheduledDate)
      return res
        .status(400)
        .json({
          message:
            "recipeId, day, mealType and scheduledDate are required; recipeId must be valid.",
        });
    const date = new Date(scheduledDate);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== scheduledDate ||
      date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }) !==
        day
    )
      return res
        .status(400)
        .json({ message: "Choose a valid date matching the selected day." });
    const recipe = await Recipe.findById(recipeId);
    if (!recipe) return res.status(404).json({ message: "Recipe not found" });
    const plan = await MealPlan.create({
      recipeId,
      recipeName: recipe.name,
      day,
      mealType,
      scheduledDate,
      notes,
    });
    res.status(201).json(plan);
  }),
);

app.delete(
  "/api/mealplans/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id))
      return res.status(400).json({ message: "Invalid plan id" });
    if (!(await MealPlan.findByIdAndDelete(req.params.id)))
      return res.status(404).json({ message: "Plan not found" });
    res.json({ message: "Meal removed" });
  }),
);
require("./community")(app, asyncHandler, validId);
app.use("/api", (req, res) =>
  res.status(404).json({ message: "API route not found" }),
);
app.use((err, req, res, next) => {
  if (err.status === 400)
    return res.status(400).json({ message: "Invalid request body" });
  if (err.name === "ValidationError" || err.name === "CastError")
    return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/foodplanner")
  .then(() =>
    app.listen(PORT, () =>
      console.log(`Food Planner API running at http://localhost:${PORT}`),
    ),
  )
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
