(async () => {
  try {
    const all = await api("/recipes");
    if (!all.length) {
      $("#daily-card").textContent = "No recipes available yet.";
      return;
    }
    const today = new Date();
    let index =
      Math.floor(
        Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) /
          86400000,
      ) % all.length;
    function render() {
      const r = all[index];
      $("#daily-card").innerHTML = card(r);
      wireFavs();
      $("#daily-count").textContent = index + 1 + " / " + all.length;
    }
    $("#daily-prev").onclick = () => {
      index = (index + all.length - 1) % all.length;
      render();
    };
    $("#daily-next").onclick = () => {
      index = (index + 1) % all.length;
      render();
    };
    function pills(id, values, key) {
      $(id).replaceChildren(
        ...values.map((v) => {
          const a = document.createElement("a");
          a.textContent = v;
          a.href = "recipes.html?" + new URLSearchParams({ [key]: v });
          return a;
        }),
      );
    }
    pills(
      "#ingredient-pills",
      [...new Set(all.flatMap((r) => r.ingredients))].slice(0, 12),
      "ingredient",
    );
    pills(
      "#discover-categories",
      [...new Set(all.map((r) => r.category))],
      "category",
    );
    pills("#discover-areas", [...new Set(all.map((r) => r.area))], "area");
    render();
  } catch (e) {
    $("#daily-card").textContent = e.message;
  }
})();
