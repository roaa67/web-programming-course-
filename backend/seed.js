require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const mongoose = require("mongoose");
const Recipe = require("./models/Recipe");
const data = require("./data");

async function seed() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/foodplanner",
    );
    const originals = require("./old-images.json");
    for (const recipe of data) {
      if (originals[recipe.name])
        await Recipe.updateOne(
          {
            name: recipe.name,
            image: {
              $in: [
                originals[recipe.name],
                ...(recipe.name === "Salmon Rice Bowl"
                  ? ["/assets/plate38.webp"]
                  : []),
              ],
            },
          },
          { $set: { image: recipe.image } },
        );
      await Recipe.updateOne(
        { name: recipe.name },
        { $setOnInsert: recipe },
        { upsert: true, runValidators: true },
      );
    }
    console.log(`Seed complete: ${data.length} sample recipes ensured.`);
    const { Review } = require("./community");
    const examples = [
      [
        "Maple Pancakes",
        "Nora",
        "I froze half the batch with paper between the pancakes. Breakfast took two minutes the next day.",
      ],
      [
        "Mushroom Tagliatelle",
        "Omar",
        "Saving some pasta water made the sauce cling to every ribbon. I added extra parsley.",
      ],
      [
        "Cherry Yogurt Pops",
        "Lina",
        "The tart cherries balance the honey. I left a few pieces whole for texture.",
      ],
      [
        "Lime Glazed Salmon",
        "Adam",
        "I spooned the glaze over rice and served the spinach on the side. One pan to wash.",
      ],
    ];
    for (const [index, [name, author, comment]] of examples.entries()) {
      const recipe = await Recipe.findOne({ name });
      const userId = new mongoose.Types.ObjectId(
        "abcd" + String(index).padStart(20, "0"),
      );
      await Review.updateOne(
        { recipeId: recipe._id, userId },
        {
          $setOnInsert: {
            author,
            comment,
            rating: 5,
            avatar: "/assets/plate" + (40 + index) + ".webp",
          },
        },
        { upsert: true },
      );
    }
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
seed();
