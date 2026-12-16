const mongoose = require("mongoose");
const crypto = require("crypto");
const Recipe = require("./models/Recipe");
const User = mongoose.model(
  "User",
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 100 },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      },
      passwordHash: { type: String, required: true },
      salt: { type: String, required: true },
      role: { type: String, enum: ["creator", "member"], required: true },
      bio: { type: String, default: "", maxlength: 500 },
      tokenHash: String,
    },
    { timestamps: true },
  ),
);
const Review = mongoose.model(
  "Review",
  new mongoose.Schema(
    {
      avatar: String,
      recipeId: { type: mongoose.Schema.Types.ObjectId, required: true },
      userId: { type: mongoose.Schema.Types.ObjectId, required: true },
      author: { type: String, required: true },
      rating: { type: Number, min: 1, max: 5, required: true },
      comment: { type: String, required: true, maxlength: 500 },
    },
    { timestamps: true },
  ),
);
const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const password = (p, s) => crypto.scryptSync(p, s, 64).toString("hex");
const safe = (u) => ({ id: u.id, name: u.name, role: u.role, bio: u.bio });
module.exports = (app, wrap, validId) => {
  const auth = async (req, res, next) => {
    try {
      const t = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
      const u = t && (await User.findOne({ tokenHash: hash(t) }));
      if (!u) return res.status(401).json({ message: "Sign in first" });
      req.user = u;
      next();
    } catch (e) {
      next(e);
    }
  };
  async function session(u, res) {
    const token = crypto.randomBytes(32).toString("hex");
    u.tokenHash = hash(token);
    await u.save();
    res.json({ token, user: safe(u) });
  }
  app.post(
    "/api/register",
    wrap(async (req, res) => {
      const { name, email, password: p, role = "member", bio = "" } = req.body;
      if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        typeof p !== "string" ||
        p.length < 8 ||
        p.length > 128 ||
        !["creator", "member"].includes(role)
      )
        return res
          .status(400)
          .json({
            message: "Enter name, email and password (8–128 characters)",
          });
      const normalized = email.trim().toLowerCase();
      if (await User.exists({ email: normalized }))
        return res.status(400).json({ message: "Email already registered" });
      const salt = crypto.randomBytes(16).toString("hex");
      const u = await User.create({
        name,
        email: normalized,
        passwordHash: password(p, salt),
        salt,
        role,
        bio,
      });
      await session(u, res);
    }),
  );
  app.post(
    "/api/login",
    wrap(async (req, res) => {
      const { email, password: p } = req.body;
      if (typeof email !== "string" || typeof p !== "string" || p.length > 128)
        return res.status(400).json({ message: "Invalid credentials" });
      const u = await User.findOne({ email: email.trim().toLowerCase() });
      if (
        !u ||
        !crypto.timingSafeEqual(
          Buffer.from(u.passwordHash, "hex"),
          Buffer.from(password(p, u.salt), "hex"),
        )
      )
        return res.status(401).json({ message: "Invalid credentials" });
      await session(u, res);
    }),
  );
  app.post(
    "/api/logout",
    auth,
    wrap(async (req, res) => {
      req.user.tokenHash = undefined;
      await req.user.save();
      res.json({ message: "Signed out" });
    }),
  );
  app.get(
    "/api/chefs",
    wrap(async (req, res) => {
      const users = await User.find({ role: "creator" });
      res.json(users.map(safe));
    }),
  );
  app.post(
    "/api/creator/recipes",
    auth,
    wrap(async (req, res) => {
      if (req.user.role !== "creator")
        return res.status(403).json({ message: "Creator account required" });
      const {
        name,
        category,
        area,
        ingredients,
        instructions,
        image,
        cookingTime,
        videoUrl,
        calories,
      } = req.body;
      const r = await Recipe.create({
        name,
        category,
        area,
        ingredients,
        instructions,
        image,
        cookingTime,
        videoUrl,
        calories,
        chef: req.user.name,
      });
      res.status(201).json(r);
    }),
  );
  app.get(
    "/api/reviews",
    wrap(async (req, res) =>
      res.json(
        await Review.find()
          .sort({ createdAt: -1 })
          .limit(24)
          .select("author comment rating recipeId avatar")
          .populate("recipeId", "name"),
      ),
    ),
  );
  app.get(
    "/api/reviews/:id",
    wrap(async (req, res) => {
      if (!validId(req.params.id))
        return res.status(400).json({ message: "Invalid recipe id" });
      res.json(
        await Review.find({ recipeId: req.params.id }).select(
          "author rating comment createdAt",
        ),
      );
    }),
  );
  app.post(
    "/api/reviews/:id",
    auth,
    wrap(async (req, res) => {
      if (!validId(req.params.id))
        return res.status(400).json({ message: "Invalid recipe id" });
      if (!(await Recipe.exists({ _id: req.params.id })))
        return res.status(404).json({ message: "Recipe not found" });
      const { rating, comment } = req.body;
      res
        .status(201)
        .json(
          await Review.create({
            recipeId: req.params.id,
            userId: req.user.id,
            author: req.user.name,
            rating,
            comment,
          }),
        );
    }),
  );
};
module.exports.Review = Review;
