const API = "/api";
const $ = (s) => document.querySelector(s);
const header = $("#site-header");
if (header) {
  header.innerHTML = `
    <header class="gg-bar">
      <a class="gg-brand" href="index.html">Gather &amp; Graze</a>
      <nav id="gg-links" aria-label="Main navigation">
        <a href="index.html">Home</a>
        <a href="recipes.html">Recipes</a>
        <a href="index.html#about">About us</a>
        <a href="discover.html">Discover</a>
        <a href="community.html">Chefs</a>
        <a href="recipes.html?saved=1">Favorites</a>
        <a href="manage.html">Manage</a>
      </nav>
      <div class="gg-actions">
        <button id="theme-toggle" aria-label="Toggle theme"></button>
        <a class="gg-plan" href="planner.html">Plan week</a>
        <button id="gg-menu" aria-label="Navigation menu" aria-controls="gg-links" aria-expanded="false">☰</button>
      </div>
    </header>`;
  const menu = $("#gg-menu");
  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "×" : "☰";
    $("#gg-links").classList.toggle("gg-open",open);
  }
  menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if(event.key === "Escape" && menu.getAttribute("aria-expanded")==="true"){
      setMenu(false);
      menu.focus();
    }
  });
  function markPage(){
    let current = location.pathname.split("/").pop() || "index.html";
    if(current==="details.html") current="recipes.html";
    if(current==="recipes.html" && new URLSearchParams(location.search).has("saved")) current+="?saved=1";
    if(current==="index.html" && location.hash==="#about") current+="#about";
    header.querySelectorAll("nav a,.gg-plan").forEach(a=>{
      if(a.getAttribute("href")===current) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    });
  }
  markPage();
  window.addEventListener("hashchange",markPage);
}
const footer = $("#site-footer");
if (footer)
  footer.innerHTML = `<footer class="site-footer"><span class="footer-brand">Gather &amp; Graze</span><span>Good food, thoughtfully planned.</span><span>© 2026 Gather & Graze</span></footer>`;
if (localStorage.getItem("fp-theme") === "dark")
  document.body.classList.add("dark");
function syncTheme() {
  const b = $("#theme-toggle");
  if (b) {
    const dark = document.body.classList.contains("dark");
    b.textContent = dark ? "☀" : "☾";
    b.setAttribute("aria-pressed", String(dark));
    b.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode",
    );
  }
}
syncTheme();
$("#theme-toggle")?.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem(
    "fp-theme",
    document.body.classList.contains("dark") ? "dark" : "light",
  );
  syncTheme();
});
async function api(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}
function escapeHtml(v = "") {
  return String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function favs() {
  try {
    const a = JSON.parse(localStorage.getItem("fp-favorites") || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}
function toggleFav(id) {
  let a = favs();
  a = a.includes(id) ? a.filter((x) => x !== id) : [...a, id];
  localStorage.setItem("fp-favorites", JSON.stringify(a));
}
function card(r) {
  return `<article class="recipe-card"><div class="recipe-image"><img src="${escapeHtml(r.image)}" alt="${escapeHtml(r.name)}" loading="eager"><button class="heart-btn" data-fav="${r._id}" aria-label="Save favourite">${favs().includes(r._id) ? "♥" : "♡"}</button></div><div class="recipe-content"><div class="recipe-meta"><span>${escapeHtml(r.category)}</span><span>${escapeHtml(r.area)}</span></div><h3>${escapeHtml(r.name)}</h3><p>◷ ${r.cookingTime} min &nbsp; · &nbsp; ${escapeHtml(r.difficulty || "Easy")}</p><div class="card-bottom"><a href="details.html?id=${r._id}">View recipe ↗</a><span>✦</span></div></div></article>`;
}
function wireFavs() {
  document.querySelectorAll("[data-fav]").forEach((b) =>
    b.addEventListener("click", () => {
      toggleFav(b.dataset.fav);
      if ($("#only-favorites")?.checked && !favs().includes(b.dataset.fav)) {
        b.closest(".recipe-card").remove();
        if (!$("#recipes-grid").children.length)
          $("#recipes-grid").textContent = "No saved recipes yet.";
      }
      b.textContent = favs().includes(b.dataset.fav) ? "♥" : "♡";
    }),
  );
}
async function loadRecipes() {
  const grid = $("#recipes-grid");
  if (!grid) return;
  const run = async () => {
    grid.innerHTML = '<div class="loading">Finding something delicious…</div>';
    const p = new URLSearchParams();
    if ($("#search-input").value) p.set("search", $("#search-input").value);
    if ($("#category-filter").value)
      p.set("category", $("#category-filter").value);
    if ($("#area-filter").value) p.set("area", $("#area-filter").value);
    try {
      let list = await api("/recipes?" + p.toString());
      if ($("#only-favorites")?.checked)
        list = list.filter((r) => favs().includes(r._id));
      grid.innerHTML = list.length
        ? list.map(card).join("")
        : '<p class="empty-state">No recipes found. Try another search.</p>';
      wireFavs();
    } catch (e) {
      grid.innerHTML = `<p class="empty-state">${escapeHtml(e.message)}</p>`;
    }
  };
  $("#filter-button").addEventListener("click", run);
  $("#only-favorites")?.addEventListener("change", run);
  $("#search-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") run();
  });
  try {
    const all = await api("/recipes");
    for (const [id, key] of [
      ["#category-filter", "category"],
      ["#area-filter", "area"],
    ]) {
      const el = $(id);
      el.replaceChildren(
        new Option(key === "category" ? "All categories" : "All cuisines", ""),
      );
      [...new Set(all.map((r) => r[key]))]
        .sort()
        .forEach((v) => el.add(new Option(v, v)));
    }
  } catch {}
  $("#category-filter").addEventListener("change", run);
  $("#area-filter").addEventListener("change", run);
  const q = new URLSearchParams(location.search);
  if (q.get("saved")) $("#only-favorites").checked = true;
  if (q.get("ingredient")) $("#search-input").value = q.get("ingredient");
  if (q.get("area")) $("#area-filter").value = q.get("area");
  if (q.get("chef")) $("#search-input").value = q.get("chef");
  if (q.get("category")) $("#category-filter").value = q.get("category");
  run();
}
async function loadDetails() {
  const root = $("#recipe-detail");
  if (!root) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    root.innerHTML =
      '<p class="empty-state">Recipe not specified. <a href="recipes.html">Browse recipes</a>.</p>';
    return;
  }
  try {
    const r = await api("/recipes/" + id);
    root.innerHTML = `<div class="detail-hero"><img src="${escapeHtml(r.image)}" alt="${escapeHtml(r.name)}"><div class="detail-copy"><span class="eyebrow">${escapeHtml(r.category)} · ${escapeHtml(r.area)}</span><h1>${escapeHtml(r.name)}</h1><p>By ${escapeHtml(r.chef || "Gather & Graze")} · ${r.calories == null ? "Calories not listed" : r.calories + " kcal"}</p><p>${escapeHtml(r.instructions.slice(0, 170))}${r.instructions.length > 170 ? "…" : ""}</p><div class="detail-stats"><span>◷ ${r.cookingTime} min</span><span>✦ ${escapeHtml(r.difficulty)}</span><span>♡ ${favs().includes(r._id) ? "Saved" : "Save it"}</span></div><button class="btn btn-primary" id="detail-fav">${favs().includes(r._id) ? "♥ Saved to favourites" : "♡ Add to favourites"}</button></div></div><div class="detail-columns"><section><span class="eyebrow">WHAT YOU'LL NEED</span><h2>Ingredients</h2><ul class="ingredients">${r.ingredients.map((i) => `<li><label><input type="checkbox"> ${escapeHtml(i)}</label></li>`).join("")}</ul></section><section><span class="eyebrow">LET'S GET COOKING</span><h2>How to make it</h2><div id="cooking-steps">${r.instructions
      .split(/\n+|(?<=[.!?])\s+/)
      .filter((x) => x.trim())
      .map(
        (step, i) =>
          `<label class="cook-step"><input type="checkbox" data-step="${i}"><span>${escapeHtml(step)}</span></label>`,
      )
      .join(
        "",
      )}</div><progress id="cook-progress" value="0" max="1"></progress><p id="cook-status" aria-live="polite"></p>${r.videoUrl ? `<a class="text-link" href="${escapeHtml(r.videoUrl)}" target="_blank" rel="noreferrer">Watch cooking video ↗</a>` : ""}</section></div>`;
    $("#detail-fav").insertAdjacentHTML(
      "afterend",
      `<a class="btn btn-outline schedule" href="planner.html?recipe=${r._id}">Add to week →</a>`,
    );
    wireCooking(r._id);
    $("#detail-fav").addEventListener("click", () => {
      toggleFav(r._id);
      $("#detail-fav").textContent = favs().includes(r._id)
        ? "♥ Saved to favourites"
        : "♡ Add to favourites";
    });
  } catch (e) {
    root.innerHTML = `<p class="empty-state">${escapeHtml(e.message)}</p>`;
  }
}
async function loadManage() {
  const list = $("#manage-list");
  if (!list) return;
  const form = $("#recipe-form");
  const message = $("#form-message");
  let recipes = [];
  const refresh = async () => {
    try {
      recipes = await api("/recipes");
      list.innerHTML =
        recipes
          .map(
            (r) =>
              `<div class="manage-item"><img src="${escapeHtml(r.image)}" alt=""><div><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.category)} · ${r.cookingTime} min</small></div><button class="small-btn" data-edit="${r._id}">Edit</button><button class="small-btn" data-delete="${r._id}">Delete</button></div>`,
          )
          .join("") || '<p class="empty-state">No recipes yet.</p>';
      list.querySelectorAll("[data-edit]").forEach(
        (b) =>
          (b.onclick = () => {
            const r = recipes.find((x) => x._id === b.dataset.edit);
            $("#recipe-id").value = r._id;
            $("#r-name").value = r.name;
            $("#r-category").value = r.category;
            $("#r-area").value = r.area;
            $("#r-time").value = r.cookingTime;
            $("#r-difficulty").value = r.difficulty || "Easy";
            $("#r-image").value = r.image;
            $("#r-chef").value = r.chef || "";
            $("#r-calories").value = r.calories ?? "";
            $("#r-video").value = r.videoUrl || "";
            $("#r-ingredients").value = r.ingredients.join(", ");
            $("#r-instructions").value = r.instructions;
            $("#form-heading").textContent = "Edit recipe";
            $("#save-recipe").textContent = "Update recipe";
            window.scrollTo({ top: 0, behavior: "smooth" });
          }),
      );
      list.querySelectorAll("[data-delete]").forEach(
        (b) =>
          (b.onclick = async () => {
            if (!confirm("Delete this recipe?")) return;
            try {
              await api("/recipes/" + b.dataset.delete, { method: "DELETE" });
              refresh();
            } catch (e) {
              message.textContent = e.message;
            }
          }),
      );
    } catch (e) {
      list.innerHTML = `<p class="empty-state">${escapeHtml(e.message)}</p>`;
    }
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("#recipe-id").value;
    const payload = {
      name: $("#r-name").value.trim(),
      category: $("#r-category").value.trim(),
      area: $("#r-area").value.trim(),
      cookingTime: Number($("#r-time").value),
      difficulty: $("#r-difficulty").value,
      image: $("#r-image").value.trim(),
      chef: $("#r-chef").value.trim() || "Gather & Graze",
      calories:
        $("#r-calories").value === "" ? null : Number($("#r-calories").value),
      videoUrl: $("#r-video").value.trim(),
      ingredients: $("#r-ingredients")
        .value.split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      instructions: $("#r-instructions").value.trim(),
    };
    try {
      await api(id ? "/recipes/" + id : "/recipes", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      message.textContent = id
        ? "Recipe updated successfully."
        : "Recipe added successfully.";
      clearForm();
      refresh();
    } catch (err) {
      message.textContent = err.message;
    }
  });
  function clearForm() {
    form.reset();
    $("#recipe-id").value = "";
    $("#form-heading").textContent = "Add a recipe";
    $("#save-recipe").textContent = "Save recipe";
  }
  $("#cancel-edit").addEventListener("click", clearForm);
  refresh();
}
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}
document.addEventListener(
  "error",
  (e) => {
    if (e.target.tagName === "IMG" && !e.target.dataset.fallback) {
      e.target.dataset.fallback = "1";
      e.target.src = "assets/food-placeholder.svg";
    }
  },
  true,
);
loadRecipes();
loadDetails();
loadManage();

function wireCooking(id) {
  const boxes = [
    ...document.querySelectorAll("#recipe-detail input[type=checkbox]"),
  ];
  const key = "fp-cooking-" + id;
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(key) || "[]");
  } catch {}
  function update() {
    const checked = boxes.map((b) => b.checked);
    localStorage.setItem(key, JSON.stringify(checked));
    const steps = [...document.querySelectorAll("[data-step]")];
    const count = steps.filter((b) => b.checked).length;
    $("#cook-progress").max = steps.length || 1;
    $("#cook-progress").value = count;
    $("#cook-status").textContent =
      count + " of " + steps.length + " cooking steps complete";
  }
  boxes.forEach((b, i) => {
    b.checked = !!saved[i];
    b.addEventListener("change", update);
  });
  update();
}
