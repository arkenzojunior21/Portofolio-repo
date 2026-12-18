const motion = matchMedia("(prefers-reduced-motion: reduce)");
document.addEventListener("click", async (event) => {
  const link = event.target.closest("a[data-page]");
  if (!link || motion.matches || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const main = document.querySelector("main");
  if (!main.animate) return;
  event.preventDefault();
  const exit = main.animate(
    [{ opacity: 1 }, { opacity: 0, transform: "translateY(-12px)" }],
    { duration: 180, easing: "ease-in", fill: "forwards" }
  );
  await exit.finished;
  window.addEventListener("pageshow", () => exit.cancel(), { once: true });
  location.assign(link.href);
});
