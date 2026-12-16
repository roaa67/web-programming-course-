const toolsList = [
  [
    "search",
    "Recipe search",
    "Find dishes by name, ingredient or chef.",
    "recipes",
  ],
  [
    "calendar-days",
    "Meal planner",
    "Schedule breakfast, lunch and dinner for the week.",
    "planner",
  ],
  [
    "heart",
    "Favorites",
    "Keep the dishes you love within reach.",
    "recipes.html?saved=1",
  ],
  [
    "globe",
    "Cuisines",
    "Take a tour of kitchens around the world.",
    "discover",
  ],
  [
    "shopping-basket",
    "Shopping list",
    "Collect ingredients from your weekly plan.",
    "planner",
  ],
  [
    "book-open",
    "Cooking mode",
    "Check off ingredients and steps as you go.",
    "recipes",
  ],
  ["chef-hat", "Chefs", "Meet the people behind the recipes.", "community"],
  ["star", "Reviews", "Read kitchen stories and leave your own.", "#voices"],
  ["clock", "Daily pick", "Find a different recipe idea each day.", "discover"],
  [
    "cooking-pot",
    "Recipe manager",
    "Add, edit and organize your collection.",
    "manage",
  ],
  ["utensils", "Publish", "Share your own recipes as a creator.", "community"],
];
for (const [icon, title, copy, url] of toolsList) {
  const href = /^[a-z]+$/.test(url) ? url + ".html" : url;
  $("#services").insertAdjacentHTML(
    "beforeend",
    `<a href="${href}"><img alt="" src="assets/${icon}.svg"><h3>${title}</h3>${copy}</a>`,
  );
}
const photo = (r) =>
  `<img src="${escapeHtml(r.image)}" alt="${escapeHtml(r.name)}">`;
const link = (r) => "details.html?id=" + r._id;
async function collection() {
  const all = await api("/recipes");
  $("#count").textContent = all.length;
  if (!all.length) {
    $("#tiles").innerHTML = '<a href="manage.html">Add a recipe</a>';
    return;
  }
  const sorted = all.sort((a, b) => Number(b.featured) - Number(a.featured));
  const picks = [
    ...new Map(
      sorted
        .slice()
        .reverse()
        .map((r) => [r.category, r]),
    ).values(),
  ].reverse();
  const four = [...new Set([...picks, ...sorted])].slice(0, 4);
  $("#tiles").innerHTML = four
    .map(
      (r) =>
        `<a href="${link(r)}">${photo(r)}<span>${escapeHtml(r.name)}</span></a>`,
    )
    .join("");
  const areas = [...new Map(all.map((r) => [r.area, r])).values()];
  let pos = 0;
  function show(step) {
    pos = (pos + step + areas.length) % areas.length;
    const r = areas[pos],
      side = (d) => photo(areas[(pos + d + areas.length) % areas.length]);
    $("#slides").innerHTML =
      `<button aria-label="Previous cuisine">${side(-1)}</button><a href="recipes.html?area=${encodeURIComponent(r.area)}">${photo(r)}<strong>${escapeHtml(r.area)}</strong></a><button aria-label="Next cuisine">${side(1)}</button><i style="--pos:${(100 * pos) / areas.length}%"></i><a class="explore" href="${link(r)}">View<br>recipe ↗</a>`;
    $("#slides button").onclick = () => show(-1);
    $("#slides button:last-of-type").onclick = () => show(1);
  }
  show(0);
}
async function reviews() {
  const rows = (await api("/reviews")).filter((r) => r.recipeId);
  let pos = 0;
  function move(step) {
    if (!rows.length) {
      $("#quotes").textContent = "No reviews yet.";
      return;
    }
    pos = (pos + step + rows.length) % rows.length;
    $("#quotes").innerHTML = [rows[pos], rows[(pos + 1) % rows.length]]
      .slice(0, rows.length)
      .map(
        (r) =>
          `<a href="${link(r.recipeId)}">${r.avatar ? '<img alt="" src="' + escapeHtml(r.avatar) + '">' : "<em>G</em>"}<b>${escapeHtml(r.author)}</b><span>${escapeHtml(r.recipeId.name)}</span><div>${"★".repeat(Math.round(r.rating))}</div><p>${escapeHtml(r.comment)}</p><u>G</u></a>`,
      )
      .join("");
    $("#dots").innerHTML = rows
      .map((_, i) => (i === pos ? "<b></b>" : "<i></i>"))
      .join("");
  }
  $(".arrows button").onclick = () => move(-1);
  $(".arrows button:last-child").onclick = () => move(1);
  move(0);
}
collection().catch(
  () =>
    ($("#tiles").textContent =
      "Recipes unavailable. Check the server connection."),
);
reviews().catch(() => ($("#quotes").textContent = "Reviews unavailable."));
