const collection = {
  porsche: ["Porsche", "911 GT3 RS"],
  laferrari: ["Ferrari", "LaFerrari"],
  centenario: ["Lamborghini", "Centenario"],
  p1: ["McLaren", "P1"],
  supra: ["Toyota", "Supra Mk IV"],
};
const query = new URLSearchParams(location.search).get("car");
const id = Object.hasOwn(collection, query) ? query : "porsche";
if (id === "porsche") {
  const poster = document.getElementById("poster");
  poster.src = poster.dataset.src;
  import("./main.js");
} else {
  document.title = collection[id].join(" ") + " · Interactive Studio";
  document.getElementById("studio").replaceChildren();
  import("./garage/viewer.js").then(({ mount }) =>
    mount(id, collection[id], picker),
  );
}
function picker(brand) {
  const el = document.createElement("div");
  el.className = "fleet";
  brand.replaceWith(el);
  el.innerHTML = `<button class="choose" aria-label="Switch car" aria-expanded="false" aria-controls="inventory"><svg viewBox="0 0 16 16" width="16" fill="none" stroke="currentColor"><path d="m3 6 5 5 5-5"/></svg></button>
  <nav id="inventory" hidden aria-label="Garage">${Object.entries(collection)
    .map(
      ([key, [make, model]]) =>
        `<a href="?car=${key}" ${id === key ? 'aria-current="page"' : ""}><span>${make}</span><strong>${model}</strong></a>`,
    )
    .join("")}</nav>`;
  const trigger = el.firstElementChild,
    menu = el.lastElementChild;
  if (import.meta.env.MODE !== "offline") {
    const canyon = document.createElement("button");
    canyon.className = "canyon-link";
    canyon.innerHTML = "<span>Dustwake</span>Red Mesa Sprint ↗";
    canyon.onclick = () => location.assign("/canyon/");
    menu.append(canyon);
  }
  trigger.prepend(brand);
  const show = (on) => {
    menu.hidden = !on;
    trigger.setAttribute("aria-expanded", String(on));
  };
  trigger.onclick = () => show(menu.hidden);
  document.addEventListener("pointerdown", (e) => {
    if (!el.contains(e.target)) show(false);
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (!menu.hidden && e.key === "Escape") {
        show(false);
        trigger.focus();
      }
    },
    true,
  );
  el.onfocusout = (e) => {
    if (!el.contains(e.relatedTarget)) show(false);
  };
}
if (id === "porsche") picker(document.querySelector(".brand"));
