import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const moves = { up: -9, down: 9, left: -1, right: 1 };
const barriers = new Set([11, 12, 15, 20, 24, 30, 31, 32, 38, 42, 47, 48, 51]);
const target = 34;
function canMove(a, b) {
  return (
    b >= 0 && b < 63 && !barriers.has(b) && Math.abs((a % 9) - (b % 9)) <= 1
  );
}
// Breadth-first search keeps a tap on a distant tile equivalent to arrow presses.
export function route(from, to) {
  const queue = [[from, []]],
    seen = new Set([from]);
  for (const [cell, path] of queue) {
    if (cell === to) return path;
    for (const delta of Object.values(moves)) {
      const next = cell + delta;
      if (!seen.has(next) && canMove(cell, next)) {
        queue.push([next, [...path, next]]);
        seen.add(next);
      }
    }
  }
  return [];
}
export function arena(root, canvas, camera, schedule) {
  const get = (id) => document.getElementById(id);
  const navy = 0x242040,
    yellow = 0xffb82f,
    cyan = 0x47ffca,
    white = 0xfff5e7,
    pink = 0xff78bb;
  const materials = new Map();
  function block(parent, color, w, h, d, x = 0, y = 0, z = 0, r = 0.055) {
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }));
    const part = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 1, r),
      materials.get(color),
    );
    parent.add(part);
    part.position.set(x, y, z);
    return part;
  }
  const x = (n) => (n % 9) - 4,
    z = (n) => Math.floor(n / 9) - 3;
  block(root, navy, 9.34, 0.43, 7.34, 0, -0.31, 0, 0.17);
  for (let n = 0; n < 63; n++) {
    const pad = n === target;
    block(
      root,
      pad ? cyan : n % 2 ? 0x574e90 : 0x665ca2,
      0.96,
      0.16,
      0.96,
      x(n),
      -0.08,
      z(n),
    );
    if (pad) {
      for (const side of [-1, 1])
        block(
          root,
          navy,
          0.36,
          0.04,
          0.1,
          x(n) + side * 0.12,
          0.025,
          z(n),
        ).rotation.y = side * 0.68;
    }
    if (barriers.has(n)) {
      block(root, navy, 0.9, 0.47, 0.9, x(n), 0.22, z(n));
      for (const j of [-1, 0, 1])
        block(
          root,
          pink,
          0.13,
          0.025,
          0.55,
          x(n) + j * 0.24,
          0.465,
          z(n),
        ).rotation.y = -0.38;
    }
  }
  const robot = new T.Group();
  root.add(robot);
  block(robot, white, 0.72, 0.47, 0.76, 0, 0.36, 0, 0.1);
  block(robot, navy, 0.63, 0.23, 0.13, 0, 0.4, 0.35);
  for (const i of [-1, 1]) {
    block(robot, cyan, 0.095, 0.1, 0.04, i * 0.16, 0.41, 0.42);
    for (const j of [-1, 1])
      block(robot, navy, 0.18, 0.29, 0.29, i * 0.37, 0.18, j * 0.21);
    block(robot, pink, 0.11, 0.09, 0.24, i * 0.27, 0.2, 0.45);
  }
  block(robot, pink, 0.45, 0.06, 0.42, 0, 0.6, 0);
  const boxes = [1, 16, 55].map((cell) => {
    const crate = block(root, yellow, 0.65, 0.56, 0.65, x(cell), 0.31, z(cell));
    block(crate, white, 0.14, 0.57, 0.66);
    block(crate, white, 0.66, 0.57, 0.14);
    return { cell, crate };
  });
  let cell,
    load,
    count,
    steps,
    timer,
    path = [];
  const status = get("message");
  function refresh() {
    get("cargo").textContent = count + " / 3 peti";
    get("steps").textContent = steps + " langkah";
    status.textContent =
      count === 3
        ? "Selesai! Semua peti terkirim."
        : load
          ? "Bawa peti ke landasan hijau."
          : "Arahkan robot ke peti kuning.";
    schedule();
  }
  function stop() {
    clearTimeout(timer);
    path = [];
  }
  function reset() {
    stop();
    count = steps = 0;
    load = null;
    cell = 28;
    robot.rotation.y = 0;
    robot.position.set(x(cell), 0, z(cell));
    for (const b of boxes) {
      root.add(b.crate);
      b.crate.position.set(x(b.cell), 0.31, z(b.cell));
      b.crate.visible = true;
    }
    refresh();
  }
  function step(next) {
    if (count === 3) return;
    if (!canMove(cell, next)) {
      status.textContent = "Jalur terhalang. Coba arah lain.";
      return;
    }
    robot.rotation.y = Math.atan2(x(next) - x(cell), z(next) - z(cell));
    cell = next;
    steps++;
    if (load && cell === target) {
      load.visible = false;
      load = null;
      count++;
      stop();
    } else if (!load) {
      load = boxes.find((b) => b.cell === cell && b.crate.visible)?.crate;
      if (load) {
        robot.add(load);
        load.position.set(0, 0.94, 0);
        stop();
      }
    }
    refresh();
  }
  function manual(direction) {
    stop();
    step(cell + moves[direction]);
  }
  function follow() {
    if (!path.length) return;
    step(path.shift());
    if (path.length) timer = setTimeout(follow, 165);
  }
  canvas.setAttribute("aria-describedby", "instructions");
  const ray = new T.Raycaster(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  canvas.onclick = (e) => {
    if (count === 3) return;
    canvas.focus({ preventScroll: true });
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    // The top of a raised crate can project beyond its floor tile.
    const picked = boxes.find(({ crate }) =>
      crate.visible && crate.parent === root && ray.intersectObject(crate).length
    );
    const point = ray.ray
      .applyMatrix4(root.matrixWorld.clone().invert())
      .intersectPlane(floor, new T.Vector3());
    if (!point) return;

    const col = Math.round(point.x) + 4,
      row = Math.round(point.z) + 3;
    if (!picked && (col < 0 || col > 8 || row < 0 || row > 6)) return;
    const destination = picked?.cell ?? row * 9 + col;
    stop();
    path = route(cell, destination);
    if (!path.length && destination !== cell)
      status.textContent = "Pilih petak tanpa penghalang.";
    follow();
  };
  const keys = {
    w: "up",
    a: "left",
    s: "down",
    d: "right",
    arrowup: "up",
    arrowleft: "left",
    arrowdown: "down",
    arrowright: "right",
  };
  get("robotik").addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const direction = keys[e.key.toLowerCase()];
    if (direction) {
      e.preventDefault();
      manual(direction);
    }
  });
  document
    .querySelectorAll("[data-move]")
    .forEach((b) => (b.onclick = () => manual(b.dataset.move)));
  get("reset").onclick = reset;
  reset();
  return {
    animate(t, f) {
      robot.position.x += (x(cell) - robot.position.x) * f;
      robot.position.z += (z(cell) - robot.position.z) * f;
      for (const b of boxes)
        if (b.crate.parent === root)
          b.crate.position.y = 0.35 + 0.045 * Math.sin(t * 3 + b.cell);
    },
  };
}
