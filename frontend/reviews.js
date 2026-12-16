(async () => {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return;
  const section = document.createElement("section");
  section.className = "form-card";
  section.innerHTML =
    '<h2>Community reviews</h2><div id="review-list"></div><form id="review-form"><label>Rating<select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label>Comment<textarea name="comment" required maxlength="500"></textarea></label><button class="btn btn-primary">Post review</button></form>';
  $("#recipe-detail").after(section);
  async function refresh() {
    try {
      const list = await api("/reviews/" + id);
      $("#review-list").innerHTML =
        list
          .map(
            (r) =>
              `<p><b>${escapeHtml(r.author)} · ${r.rating}/5</b><br>${escapeHtml(r.comment)}</p>`,
          )
          .join("") || "No reviews yet.";
    } catch (e) {
      toast(e.message);
    }
  }
  $("#review-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const a = JSON.parse(sessionStorage.getItem("fp-account"));
      if (!a) throw Error("Sign in on the Chefs page first");
      await api("/reviews/" + id, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + a.token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
      });
      e.target.reset();
      refresh();
    } catch (e) {
      toast(e.message);
    }
  };
  refresh();
})();
