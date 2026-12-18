const motion = matchMedia("(prefers-reduced-motion: reduce)");
document.addEventListener("click", async (event) => {
  const link = event.target.closest("a[data-page]");
  if (
    !link ||
    motion.matches ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  const main = document.querySelector("main");
  if (!main.animate) return;
  event.preventDefault();
  const exit = main.animate(
    [{ opacity: 1 }, { opacity: 0, transform: "translateY(-12px)" }],
    { duration: 180, easing: "ease-in", fill: "forwards" },
  );
  await exit.finished;
  window.addEventListener("pageshow", () => exit.cancel(), { once: true });
  location.assign(link.href);
});

const header = document.querySelector(".site-header");

const menu = [...header.querySelectorAll('a[href^="#"]')];
if (menu.length) {
  const sections = menu.map(link => document.querySelector(link.hash));
  let active;
  function trackSection() {
    const line = header.offsetHeight + Math.min(120, innerHeight * .16);
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const index = atEnd ? menu.length - 1 :
      Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= line));
    if (active === menu[index]) return;
    active?.removeAttribute("aria-current");
    active = menu[index];
    active.setAttribute("aria-current", "location");

  }
  addEventListener("scroll", trackSection, {passive:true});
  addEventListener("resize", trackSection);
  addEventListener("pageshow", trackSection);
  new ResizeObserver(trackSection).observe(document.body);
  trackSection();
}

const logos = [...document.querySelectorAll(".orbit button")];
if (logos.length) {
  const projects = [...document.querySelectorAll(".card")];
  projects.forEach(
    (card) => (card.id = card.querySelector(".stage").dataset.model),
  );
  const examples = [[0, 3], [1, 4], [0, 1], [4], [2], [1, 3], [2, 0], [1]];
  const groups = [
    "Bahasa",
    "Bahasa",
    "Antarmuka",
    "Grafis 3D",
    "Bahasa",
    "Runtime",
    "Basis data",
    "Basis data",
  ];
  let selected = 0;
  function show(index) {
    selected = (index + logos.length) % logos.length;
    const logo = logos[selected];
    logos.forEach((el, i) => el.setAttribute("aria-pressed", i === selected));
    document.dispatchEvent(
      new CustomEvent("tech-select", { detail: selected }),
    );

    emblem.style.color = logo.style.getPropertyValue("--color");
    emblem.replaceChildren(logo.querySelector("svg").cloneNode(true));
    document.getElementById("technology").textContent = logo.textContent;
    document.getElementById("category").textContent = groups[selected];
    document.getElementById("usage").textContent = logo.dataset.info + ".";
    document.querySelector(".switcher output").textContent =
      selected + 1 + " / " + logos.length;
    document.getElementById("related").replaceChildren(
      ...examples[selected].map((i) => {
        const a = document.createElement("a");
        a.href = "#" + projects[i].id;
        a.textContent = projects[i].querySelector("h3").textContent + " ↗";
        return a;
      }),
    );
  }
  logos.forEach((button, i) => {
    button.onclick = () => show(i);
    button.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key))
        return;
      e.preventDefault();
      show(i + (["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 1));
      logos[selected].focus({ preventScroll: true });
    };
  });
  document
    .querySelectorAll(".switcher button")
    .forEach((b, i) => (b.onclick = () => show(selected + (i ? 1 : -1))));
  const models = document.querySelector(".models");
  const modes = models.querySelectorAll(".modes button");
  modes.forEach(
    (button, i) =>
      (button.onclick = () => {
        models.classList.toggle("show-orbit", i === 1);
        modes.forEach((item, n) => item.setAttribute("aria-pressed", i === n));
      }),
  );
  const emblem = document.getElementById("emblem");
  let startX;
  emblem.onpointerdown = (event) => {
    startX = event.clientX;
    emblem.setPointerCapture(event.pointerId);
  };
  emblem.onpointermove = (event) => {
    if (startX === undefined || motion.matches) return;
    const angle = Math.max(-55, Math.min(55, event.clientX - startX));
    emblem.style.transform = 'perspective(540px) rotateY(' + angle + 'deg)';
  };
  emblem.onpointercancel = () => {
    startX = undefined;
    emblem.style.transform = "";
  };
  emblem.onpointerup = (event) => {
    if (startX === undefined) return;
    show(selected + (event.clientX - startX > 24 ? -1 : 1));
    emblem.onpointercancel();
  };
  emblem.onclick = (event) => {
    if (event.detail === 0) show(selected + 1);
  };
  emblem.onkeydown = (event) => {
    if (!["Enter", " ", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    show(selected + (event.key === "ArrowLeft" ? -1 : 1));
  };
  show(2);
}
