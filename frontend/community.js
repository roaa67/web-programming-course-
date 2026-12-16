let account;
try {
  account = JSON.parse(sessionStorage.getItem("fp-account"));
} catch {}
const headers = () => ({
  Authorization: "Bearer " + account?.token,
  "Content-Type": "application/json",
});
function sync() {
  $("#account").hidden = !!account;
  $("#logout").hidden = !account;
  $("#publish").hidden = account?.user.role !== "creator";
  $("#account-status").textContent = account
    ? "Signed in as " + account.user.name
    : "";
}
sync();
$("#account").onsubmit = async (e) => {
  e.preventDefault();
  try {
    account = await api("/" + e.submitter.value, {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
    });
    sessionStorage.setItem("fp-account", JSON.stringify(account));
    e.target.reset();
    sync();
    chefs();
  } catch (e) {
    toast(e.message);
  }
};
$("#logout").onclick = async () => {
  try {
    await api("/logout", { method: "POST", headers: headers() });
  } catch {}
  account = null;
  sessionStorage.removeItem("fp-account");
  sync();
};
async function chefs() {
  try {
    const list = await api("/chefs");
    const q = $("#chef-search").value.toLowerCase();
    $("#chef-list").innerHTML =
      list
        .filter((u) => u.name.toLowerCase().includes(q))
        .map(
          (u) =>
            `<article class="plan-card"><div><b>${escapeHtml(u.name)}</b><p>${escapeHtml(u.bio)}</p><a class="text-link" href="recipes.html?chef=${encodeURIComponent(u.name)}">View recipes →</a></div></article>`,
        )
        .join("") || "<p>No matching creators yet.</p>";
  } catch (e) {
    toast(e.message);
  }
}
$("#chef-search").oninput = chefs;
chefs();
$("#publish").onsubmit = async (e) => {
  e.preventDefault();
  const p = Object.fromEntries(new FormData(e.target));
  p.ingredients = p.ingredients
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  p.calories = p.calories === "" ? null : Number(p.calories);
  try {
    await api("/creator/recipes", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(p),
    });
    e.target.reset();
    toast("Recipe published");
  } catch (e) {
    toast(e.message);
  }
};
