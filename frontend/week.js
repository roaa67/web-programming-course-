const dateInput = $("#plan-date");
const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const plus = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
let start = new Date();
start = plus(start, -((start.getDay() + 6) % 7));
function syncDay() {
  if (dateInput.value)
    $("#plan-day").value = new Date(
      dateInput.value + "T12:00:00",
    ).toLocaleDateString("en-US", { weekday: "long" });
}
dateInput.value = iso(new Date());
syncDay();
dateInput.onchange = syncDay;
$("#plan-day").onchange = () => {
  const chosen = new Date((dateInput.value || iso(start)) + "T12:00:00");
  dateInput.value = iso(
    plus(chosen, $("#plan-day").selectedIndex - ((chosen.getDay() + 6) % 7)),
  );
};
async function renderWeek() {
  try {
    const all = await api("/mealplans");
    const days = Array.from({ length: 7 }, (_, i) => plus(start, i));
    const dates = days.map(iso);
    const plans = all.filter((p) =>
      dates.includes(p.scheduledDate.slice(0, 10)),
    );
    $("#week-label").textContent = dates[0] + " — " + dates[6];
    $("#plans-list").innerHTML =
      '<div class="week-grid"><b>Meal</b>' +
      days
        .map(
          (d) =>
            `<b>${d.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" })}</b>`,
        )
        .join("") +
      ["Breakfast", "Lunch", "Dinner"]
        .map(
          (type) =>
            `<b>${type}</b>` +
            dates
              .map(
                (day) =>
                  `<div class="week-cell">${
                    plans
                      .filter(
                        (p) =>
                          p.mealType === type &&
                          p.scheduledDate.slice(0, 10) === day,
                      )
                      .map(
                        (p) =>
                          `<article>${p.recipeId ? `<a href="details.html?id=${p.recipeId._id}"><img src="${escapeHtml(p.recipeId.image)}" alt="">${escapeHtml(p.recipeId.name)}</a>` : escapeHtml(p.recipeName)}${p.notes ? `<small>${escapeHtml(p.notes)}</small>` : ""}<button class="small-btn" data-remove="${p._id}">Remove</button></article>`,
                      )
                      .join("") || "<span>—</span>"
                  }</div>`,
              )
              .join(""),
        )
        .join("") +
      "</div>";
    const ingredients = [
      ...new Set(plans.flatMap((p) => p.recipeId?.ingredients || [])),
    ];
    $("#shopping-list").innerHTML =
      ingredients
        .map(
          (i) =>
            `<label class="shopping-item"><input type="checkbox"> ${escapeHtml(i)}</label>`,
        )
        .join("") || "Add meals to build your list.";
    const key = "fp-basket-" + dates[0];
    const bought = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    document.querySelectorAll(".shopping-item input").forEach((box, index) => {
      const ingredient = ingredients[index];
      box.checked = bought.has(ingredient);
      box.onchange = () => {
        if (box.checked) bought.add(ingredient);
        else bought.delete(ingredient);
        localStorage.setItem(key, JSON.stringify([...bought]));
      };
    });
    const known = plans.filter((p) => p.recipeId?.calories != null);
    $("#week-calories").hidden = !known.length;
    $("#week-calories").textContent =
      `${known.reduce((n, p) => n + p.recipeId.calories, 0)} kcal from ${known.length} of ${plans.length} meals with calorie data (one serving each).`;
    document.querySelectorAll("[data-remove]").forEach(
      (b) =>
        (b.onclick = async () => {
          try {
            await api("/mealplans/" + b.dataset.remove, { method: "DELETE" });
            renderWeek();
          } catch (e) {
            toast(e.message);
          }
        }),
    );
  } catch (e) {
    toast(e.message);
  }
}
$("#prev-week").onclick = () => {
  start = plus(start, -7);
  renderWeek();
};
$("#next-week").onclick = () => {
  start = plus(start, 7);
  renderWeek();
};
(async () => {
  try {
    const recipes = await api("/recipes");
    recipes.forEach((r) => $("#plan-recipe").add(new Option(r.name, r._id)));
    const requested = new URLSearchParams(location.search).get("recipe");
    if (recipes.some((r) => r._id === requested))
      $("#plan-recipe").value = requested;
  } catch (e) {
    toast(e.message);
  }
  renderWeek();
})();
$("#plan-form").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("/mealplans", {
      method: "POST",
      body: JSON.stringify({
        recipeId: $("#plan-recipe").value,
        day: $("#plan-day").value,
        mealType: $("#plan-type").value,
        scheduledDate: dateInput.value,
        notes: $("#plan-notes").value,
      }),
    });
    const d = new Date(dateInput.value + "T12:00:00");
    start = plus(d, -((d.getDay() + 6) % 7));
    renderWeek();
    toast("Meal added");
  } catch (e) {
    toast(e.message);
  }
};
