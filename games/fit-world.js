(function () {
  const world = document.querySelector("[data-world-width][data-world-height]");
  if (!world) return;
  const width = Number(world.dataset.worldWidth);
  const height = Number(world.dataset.worldHeight);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    console.error("Invalid game world dimensions.");
    return;
  }

  const frame = document.createElement("div");
  frame.style.cssText = "position:relative;width:min(100%, " + (width + 2) +
    "px);aspect-ratio:" + (width + 2) + "/" + (height + 2) + ";margin:10px auto";
  world.before(frame);
  frame.appendChild(world);
  Object.assign(world.style, {
    position: "absolute",
    margin: "0",
    width: width + "px",
    height: height + "px",
    boxSizing: "content-box",
    transformOrigin: "top left"
  });

  function resize() {
    world.style.transform = "scale(" + (frame.clientWidth / (width + 2)) + ")";
  }
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(frame);
  resize();
})();
