import { arena } from "./arena.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const pink = 0xff88bf,
  cream = 0xffe6d8,
  purple = 0x9673ef,
  dark = 0x302458;
const mint = 0x60ffdb,
  gold = 0xffbf55,
  blue = 0x74bbff;
const materials = new Map();
function add(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}
function mesh(parent, shape, color, ...position) {
  if (!materials.has(color))
    materials.set(
      color,
      color.isMaterial
        ? color
        : new T.MeshStandardMaterial({
            color,
            roughness: 0.34,
            metalness: 0.12,
          }),
    );
  return add(parent, new T.Mesh(shape, materials.get(color)), ...position);
}
const box = (p, c, w, h, d, r, ...pos) =>
  mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), c, ...pos);
const ball = (p, c, r, ...pos) =>
  mesh(p, new T.SphereGeometry(r, 24, 16), c, ...pos);
const ring = (p, c, r, t, ...pos) =>
  mesh(p, new T.TorusGeometry(r, t, 12, 64), c, ...pos);
const group = (p, ...pos) => add(p, new T.Group(), ...pos);
function texture(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return { ctx: canvas.getContext("2d"), map };
}
// One draw call for the animated trails behind the computer.
function particleTrails(parent) {
  const geometry = new T.BufferGeometry();
  const seeds = [];
  for (let i = 0; i < 360; i++) {
    seeds.push(i / 360, (i * 0.618034) % 1, (i * 0.414214) % 1);
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(seeds, 3));
  const uniforms = { clock: { value: 0 }, spread: { value: 0 } };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
      uniform float clock;
      uniform float spread;
      varying vec3 tint;
      void main(){
        float phase = position.x * 6.283185 + clock * .22;
        float radius = 2.45 + .92 * position.z;
        float lift = sin(phase*2. + clock*.45) * .27;
        vec3 p = vec3(radius*cos(phase), radius*.68*sin(phase)+lift, position.y-2.);
        p.xy += (position.y-.5) * (.35+spread*1.25);
        p.xy *= 1. + .14*spread;
        float pulse = .5+.5*sin(clock*2.+position.z*31.);
        tint = mix(vec3(.45,1.,.94),vec3(1.,.52,.82),position.y)*(.32+.6*pulse);
        gl_PointSize = 1.4 + 2.8 * position.z + pulse;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(tint, .86*(1.-smoothstep(.04,.5,d)));
      }`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  parent.add(points);
  return (t, spread) => {
    uniforms.clock.value = t;
    uniforms.spread.value = spread;
  };
}

function computer(root) {
  const trails = particleTrails(root);
  const monitor = group(root, 0, 0.52, 0);
  box(monitor, purple, 3.32, 2.65, 1.88, 0.28, 0, 0, -0.25);
  box(monitor, pink, 3.43, 2.76, 0.94, 0.27, 0, 0, 0.62);
  box(monitor, cream, 3.24, 2.55, 0.44, 0.21, 0, 0, 0.94);
  box(monitor, dark, 2.89, 1.87, 0.25, 0.16, 0, 0.17, 1.13);
  for (let i = 0; i < 7; i++) {
    box(monitor, dark, 0.075, 0.21, 0.04, 0.02, -1.26 + i * 0.13, -0.99, 1.16);
    for (const side of [-1, 1])
      box(
        monitor,
        dark,
        0.04,
        0.52,
        0.07,
        0.02,
        side * 1.66,
        0.34,
        -0.91 + i * 0.14,
      );
  }
  box(monitor, purple, 0.52, 0.21, 0.1, 0.05, 1.1, -0.99, 1.17);
  ball(monitor, mint, 0.068, 0.66, -0.99, 1.17);
  const { ctx, map } = texture(600, 360);
  const display = mesh(
    monitor,
    new T.PlaneGeometry(2.64, 1.58),
    new T.MeshBasicMaterial({ map }),
    0,
    0.17,
    1.26,
  );
  let page = 0,
    blink = false;
  function draw() {
    ctx.fillStyle = "#151335";
    ctx.fillRect(0, 0, 600, 360);
    ctx.fillStyle = "#76ffe3";
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#3efacb";
    ctx.textAlign = "center";
    if (!page) {
      for (const x of [192, 370])
        ctx.fillRect(x, blink ? 150 : 90, 38, blink ? 10 : 76);
      for (const [x, y, w] of [
        [235, 205, 25],
        [260, 230, 80],
        [340, 205, 25],
      ])
        ctx.fillRect(x, y, w, 25);
      ctx.fillStyle = "#ff83bb";
      for (const x of [135, 407]) ctx.fillRect(x, 185, 58, 19);
    } else {
      ctx.font = "bold 62px monospace";
      ctx.fillText(
        ["", "> hello, world_", "{ JS • C++ }", 'print("Hi!")'][page],
        300,
        197,
      );
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#05032c30";
    for (let y = 0; y < 360; y += 6) ctx.fillRect(0, y, 600, 2);
    map.needsUpdate = true;
  }
  draw();
  const drive = group(root, 0, -1.15, 0);
  box(drive, purple, 3.56, 0.66, 2.42, 0.15);
  box(drive, pink, 3.53, 0.59, 0.29, 0.1, 0, 0, 1.15);
  box(drive, dark, 1.34, 0.119, 0.07, 0.035, 0.74, 0, 1.3);
  for (let i = 0; i < 3; i++)
    ball(drive, [cream, gold, mint][i], 0.078, -1.4 + i * 0.25, 0, 1.29);
  const keys = group(root, 0, -1.53, 2.13);
  box(keys, purple, 3.42, 0.23, 1.1, 0.1);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 12; col++) {
      if (row === 3 && col > 2 && col < 9) continue;
      const space = row === 3 && col === 2;
      box(
        keys,
        space || col === 11 ? pink : col === 0 ? gold : cream,
        space ? 1.84 : 0.23,
        0.15,
        0.21,
        0.04,
        (space ? 5 : col) * 0.27 - 1.485,
        0.16,
        row * 0.25 - 0.375,
      );
    }
  const mouse = group(root, 2.19, -1.46, 1.81);
  box(mouse, pink, 0.57, 0.37, 0.86, 0.18);
  box(mouse, dark, 0.075, 0.06, 0.2, 0.03, 0, 0.18, -0.14);
  mesh(
    mouse,
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new T.Vector3(0, 0, -0.36),
        new T.Vector3(0.12, 0, -1.45),
        new T.Vector3(-0.15, 0, -2.23),
        new T.Vector3(-0.7, 0, -2.4),
      ]),
      28,
      0.035,
      8,
    ),
    purple,
  );
  const disks = group(root, -2.25, -0.88, 0.41);
  for (let i = 0; i < 3; i++) {
    const disk = group(disks, 0, i * 0.17, 0);
    disk.rotation.y = i * 0.23;
    box(disk, [blue, pink, gold][i], 1, 0.15, 1.06, 0.045);
    box(disk, cream, 0.75, 0.02, 0.54, 0.01, 0, 0.08, 0.17);
    box(disk, dark, 0.44, 0.02, 0.21, 0.01, 0, 0.08, -0.38);
  }
  const orbit = ring(root, 0xae89ff, 3.36, 0.012, 0, 0, 0);
  orbit.scale.y = 0.48;
  orbit.rotation.set(-0.65, 0.42, 0.48);
  const stars = [];
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      r = 2.7 + 0.8 * Math.sin(i * 16);
    const star = group(
      root,
      r * Math.cos(a),
      2.34 * Math.sin(a),
      Math.cos(i) * 0.68,
    );
    const color = [pink, gold, mint, cream][i % 4];
    if (i % 4 === 0) {
      for (let j = 0; j < 2; j++)
        mesh(star, new T.OctahedronGeometry(0.17), color).scale.set(
          j ? 1 : 0.26,
          j ? 0.26 : 1,
          0.26,
        );
    } else ball(star, color, i % 5 === 0 ? 0.107 : 0.032);
    stars.push(star);
  }
  const chip = group(root, 2.43, 1.12, 0.31);
  chip.rotation.set(0.1, 0.35, -0.22);
  box(chip, purple, 1.18, 0.86, 0.32, 0.14);
  for (const side of [-1, 1])
    for (const half of [-1, 1])
      box(
        chip,
        cream,
        0.075,
        0.32,
        0.08,
        0.03,
        side * 0.32,
        half * 0.095,
        0.18,
      ).rotation.z = side * half * 0.75;
  box(chip, mint, 0.07, 0.51, 0.08, 0.03, 0, 0, 0.18).rotation.z = -0.32;
  const donut = ring(root, gold, 0.36, 0.13, -2.54, 1.25, 0);
  let open = false,
    amount = 0;
  const change = () => {
    page = (page + 1) % 4;
    draw();
  };
  const explode = document.querySelector("#explode");
  explode.onclick = () => {
    open = !open;
    explode.setAttribute("aria-pressed", open);
    explode.textContent = open ? "Rakit" : "Bongkar";
  };
  document.querySelector("#screen").onclick = change;
  return {
    click(hit) {
      if (
        hit &&
        (hit.parent === keys || hit.parent === drive || hit.parent === disks)
      )
        explode.click();
      else change();
    },
    animate(t, f, travel) {
      trails(t, amount + travel);
      amount += (Number(open) - amount) * f;
      monitor.position.y = 0.52 + amount * 0.57;
      display.position.z = 1.26 + amount * 1.08;
      drive.position.y = -1.15 - amount * 0.25;
      keys.position.z = 2.13 + amount * 0.86;
      disks.position.x = -2.25 - amount * 0.46;
      mouse.position.x = 2.19 + amount * 0.44;
      chip.position.y = 1.12 + 0.14 * Math.sin(t * 2);
      donut.rotation.y = 0.58 + t * 0.75;
      stars.forEach((s, i) => (s.rotation.z = t + i));
      const closed = t % 4 > 3.82;
      if (blink !== closed) {
        blink = closed;
        draw();
      }
    },
  };
}

function project(root, name) {
  let active = false,
    value = 0;
  let update;
  if (name === "aegis-mental-health") {
    const heart = group(root);
    const shape = new T.Shape();
    shape.moveTo(0, -1);
    shape.bezierCurveTo(-2.5, 0.6, -0.9, 1.65, 0, 0.7);
    shape.bezierCurveTo(0.9, 1.65, 2.5, 0.6, 0, -1);
    mesh(
      heart,
      new T.ExtrudeGeometry(shape, {
        depth: 0.4,
        bevelThickness: 0.17,
        bevelSize: 0.13,
        bevelSegments: 6,
      }),
      pink,
      0,
      0,
      -0.2,
    );
    for (let i = 0; i < 2; i++)
      box(
        heart,
        cream,
        i ? 0.83 : 0.26,
        i ? 0.26 : 0.83,
        0.15,
        0.065,
        0,
        0.12,
        0.42,
      );
    const halo = ring(root, gold, 1.68, 0.047);
    halo.rotation.x = 1.25;
    update = (t, v) => {
      heart.scale.setScalar(0.89 + 0.055 * Math.sin(t * 5) + v * 0.19);
      halo.rotation.y = 0.36 + v * 1.5;
    };
  } else if (name === "JinjaLaundry") {
    box(root, purple, 2.19, 2.61, 1.66, 0.22);
    box(root, cream, 2.14, 2.56, 0.24, 0.13, 0, 0, 0.8);
    box(root, dark, 0.78, 0.26, 0.06, 0.05, -0.46, 0.93, 0.93);
    for (let i = 0; i < 3; i++)
      ball(root, [pink, blue, mint][i], 0.112, 0.25 + 0.28 * i, 0.94, 0.93);
    ring(root, purple, 0.76, 0.123, 0, -0.17, 0.96);
    const drum = group(root, 0, -0.17, 0.97);
    ball(drum, dark, 0.68).scale.z = 0.23;
    for (let i = 0; i < 9; i++)
      ball(
        drum,
        i % 2 ? blue : mint,
        0.07 + i * 0.014,
        0.42 * Math.cos(i * 2),
        0.42 * Math.sin(i * 2),
        0.14,
      );
    update = (t, v) => {
      drum.rotation.z = t * 0.55 + v * Math.PI * 4.5;
    };
  } else if (name === "absensi-elite") {
    box(root, blue, 2.42, 2.47, 0.55, 0.18);
    box(root, cream, 2.28, 2.3, 0.17, 0.09, 0, 0, 0.29);
    box(root, pink, 2.31, 0.55, 0.21, 0.09, 0, 0.89, 0.32);
    for (const x of [-0.68, 0.68])
      ring(root, gold, 0.235, 0.074, x, 1.17, 0.12).rotation.y = Math.PI / 2;
    const checks = [];
    for (let i = 0; i < 9; i++) {
      const cell = group(
        root,
        ((i % 3) - 1) * 0.61,
        0.28 - Math.floor(i / 3) * 0.51,
        0.4,
      );
      box(cell, blue, 0.44, 0.36, 0.09, 0.045);
      const tick = group(cell, 0, 0, 0.07);
      box(tick, dark, 0.09, 0.2, 0.07, 0.025, -0.09, -0.045, 0).rotation.z =
        0.75;
      box(tick, dark, 0.09, 0.33, 0.07, 0.025, 0.06, 0.01, 0).rotation.z =
        -0.65;
      checks.push(tick);
    }
    update = (_, v) =>
      checks.forEach((tick, i) =>
        tick.scale.setScalar(
          i < 4 ? 1 : T.MathUtils.clamp(v * 5 - i + 4, 0, 1),
        ),
      );
  } else if (name === "MockChat-Studio") {
    const bubbles = [
      group(root, -0.36, 0.52, 0),
      group(root, 0.38, -0.58, 0.28),
    ];
    bubbles.forEach((bubble, i) => {
      const color = i ? mint : pink;
      box(bubble, color, 2.28, 1.14, 0.54, 0.24);
      box(
        bubble,
        color,
        0.4,
        0.4,
        0.22,
        0.07,
        i ? 0.75 : -0.75,
        -0.47,
        0,
      ).rotation.z = Math.PI / 4;
      for (const x of [-0.45, 0, 0.45]) ball(bubble, dark, 0.118, x, 0, 0.27);
    });
    update = (t, v) => {
      bubbles[1].position.y = -0.58 + v * 1.15;
      bubbles[0].position.y = 0.52 - v * 1.15;
      bubbles.forEach((b) =>
        b.children
          .slice(2)
          .forEach((dot, i) => (dot.position.y = 0.07 * Math.sin(t * 5 - i))),
      );
    };
  } else {
    const arm = group(root, 0, 0.1, 0);
    box(root, purple, 2, 0.78, 1.38, 0.13, 0, -0.25, 0);
    box(root, cream, 1.68, 0.56, 0.94, 0.12, 0, 0.37, -0.08);
    box(root, dark, 1.39, 0.39, 0.16, 0.07, 0, 0.41, 0.4);
    for (const x of [-1, 1]) {
      ball(root, mint, 0.105, x * 0.4, 0.4, 0.49);
      for (const z of [-0.53, 0.53]) {
        const wheel = group(root, x * 1.03, -0.52, z);
        wheel.rotation.y = Math.PI / 2;
        ring(wheel, dark, 0.33, 0.146);
        ball(wheel, gold, 0.235);
      }
      box(arm, pink, 0.16, 0.23, 1.16, 0.06, x * 0.53, 0, 1.06);
      box(arm, gold, 0.45, 0.24, 0.2, 0.04, x * 0.39, 0, 1.6);
    }
    update = (t, v) => {
      arm.rotation.x = -0.22 - v * 0.89;
      arm.scale.x = 1 - v * 0.44;
      root.position.y = 0.13 + 0.06 * Math.sin(t * 2);
    };
  }
  return {
    click() {
      active = !active;
    },
    animate(t, f) {
      value += (Number(active) - value) * (f === 1 ? 1 : f * 0.48);
      update(t, value);
    },
  };
}

function keyboard(root, schedule) {
  const buttons = [...document.querySelectorAll(".orbit button")];
  const board = group(root);
  box(board, 0x594695, 5.55, 3.05, 0.44, 0.21, 0, 0, -0.29);
  box(board, 0xa48af6, 5.52, 3.02, 0.26, 0.13, 0, 0, -0.1);
  box(board, dark, 5.24, 2.73, 0.14, 0.07, 0, 0, 0.015);
  const keys = buttons.map((button, i) => {
    const color = button.style.getPropertyValue("--color");
    const key = group(
      board,
      ((i % 4) - 1.5) * 1.28,
      i < 4 ? 0.65 : -0.65,
      0.15,
    );
    const cap = box(
      key,
      [
        0xffcf4c, 0x64aeff, 0x73e6fa, 0xffe5f2, 0xbdb3ff, 0x9fe697, 0x79cffe,
        0x98baff,
      ][i],
      1.18,
      1.18,
      0.45,
      0.12,
    );
    const { ctx, map } = texture(384, 384);
    ctx.fillStyle = "#171632";
    ctx.save();
    ctx.translate(69, 36);
    ctx.scale(10.25, 10.25);
    ctx.fill(new Path2D(button.querySelector("path").getAttribute("d")));
    ctx.restore();
    ctx.font = "bold 46px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(button.textContent, 192, 345, 351);
    const face = mesh(
      key,
      new T.PlaneGeometry(1.03, 1.03),
      new T.MeshBasicMaterial({ map, transparent: true }),
      0,
      0,
      0.228,
    );
    cap.userData.index = face.userData.index = i;
    const light = box(
      board,
      new T.MeshBasicMaterial({ color }),
      1.24,
      1.24,
      0.11,
      0.05,
      key.position.x,
      key.position.y,
      0.117,
    );
    return { key, light };
  });
  let active = 2,
    press = 0,
    hover = -1;
  document.addEventListener("tech-select", (e) => {
    active = e.detail;
    press = 1;
    schedule();
  });
  return {
    hover(hit) {
      hover = hit?.userData.index ?? -1;
    },
    click(hit) {
      const index = hit?.userData.index;
      if (index !== undefined) buttons[index].click();
      else if (!hit) buttons[(active + 1) % buttons.length].click();
    },
    animate(t, f) {
      board.rotation.z = 0.025 * Math.sin(t * 1.3);
      board.rotation.y = 0.07 * Math.sin(t);
      press *= 1 - f;
      keys.forEach(({ key, light }, i) => {
        const z =
          i === active
            ? 0.44 + 0.04 * Math.sin(t * 3) - press * 0.59
            : i === hover
              ? 0.35
              : 0.2;
        key.position.z += (z - key.position.z) * f;
        light.visible = i === active || i === hover;
      });
    },
  };
}

function contactPhone(root, schedule) {
  const phone = group(root);
  phone.rotation.z = -0.15;
  box(phone, purple, 2.55, 4.58, 0.88, 0.38);
  box(phone, pink, 2.49, 4.52, 0.55, 0.265, 0, 0, 0.27);
  box(phone, dark, 2.19, 1.69, 0.16, 0.08, 0, 0.85, 0.55);
  box(phone, dark, 0.72, 0.11, 0.04, 0.02, 0, 1.97, 0.55);
  ball(phone, mint, 0.071, 0.57, 1.97, 0.55);
  box(phone, purple, 0.31, 0.96, 0.34, 0.15, -0.82, 2.46, 0);
  box(phone, gold, 0.34, 0.25, 0.37, 0.112, -0.82, 2.87, 0);
  box(phone, dark, 1.95, 2.41, 0.06, 0.03, 0, -0.46, -0.445);
  box(phone, purple, 1.89, 2.35, 0.07, 0.035, 0, -0.46, -0.47);
  for (let j = 0; j < 4; j++)
    box(phone, dark, 0.69, 0.075, 0.05, 0.02, 0, 1.36 - j * 0.16, -0.445);
  const links = [...document.querySelectorAll(".channels a")];
  const { ctx, map } = texture(768, 512);
  mesh(
    phone,
    new T.PlaneGeometry(2.02, 1.42),
    new T.MeshBasicMaterial({ map }),
    0,
    0.85,
    0.64,
  );
  let current = 0,
    pressed = null;
  function show(index) {
    current = index;
    const link = links[index];
    const accent = ["#76ffe1", "#ffcb75", "#ff9bcf"][index];
    ctx.fillStyle = "#151532";
    ctx.fillRect(0, 0, 768, 512);
    ctx.fillStyle = accent;
    for (let i = 0; i < 4; i++)
      ctx.fillRect(42 + 22 * i, 73 - 12 * i, 15, 15 + i * 12);
    ctx.fillRect(635, 43, 80, 36);
    ctx.fillRect(716, 52, 9, 18);
    ctx.textAlign = "center";
    ctx.font = "bold 76px sans-serif";
    ctx.fillText(link.querySelector("small").textContent, 384, 224);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 68px monospace";
    const lines = link.querySelector("strong").textContent.split(/(?=@)/);
    lines.forEach((line, i) =>
      ctx.fillText(line, 384, lines.length > 1 ? 313 + i * 70 : 340, 710),
    );
    for (let i = 0; i < links.length; i++) {
      ctx.fillStyle = i === index ? accent : "#585579";
      ctx.fillRect(275 + 79 * i, 435, 60, 13);
    }
    map.needsUpdate = true;
    links.forEach((el, i) => el.classList.toggle("preview", i === index));
    schedule();
  }
  links.forEach((link, i) => {
    link.onpointerenter = link.onfocus = () => show(i);
  });
  document.querySelector("#change-contact").onclick = () =>
    show((current + 1) % links.length);
  show(0);
  const keys = [];
  for (let i = 0; i < 12; i++) {
    const key = group(
      phone,
      ((i % 3) - 1) * 0.69,
      -0.32 - Math.floor(i / 3) * 0.47,
      0.6,
    );
    keys.push(key);
    box(key, i === 9 ? mint : i === 11 ? gold : cream, 0.57, 0.36, 0.21, 0.1);
    const label = texture(96, 64);
    label.ctx.fillStyle = "#302458";
    label.ctx.textAlign = "center";
    label.ctx.font = "bold 54px monospace";
    label.ctx.fillText("123456789*0#"[i], 48, 51);
    mesh(
      key,
      new T.PlaneGeometry(0.41, 0.28),
      new T.MeshBasicMaterial({ map: label.map, transparent: true }),
      0,
      0,
      0.11,
    );
  }
  const chat = group(root, 2.02, 0.92, 0.36);
  chat.rotation.z = 0.2;
  box(chat, mint, 1.48, 1.02, 0.41, 0.2);
  box(chat, mint, 0.41, 0.4, 0.21, 0.09, -0.34, -0.43, 0).rotation.z = 0.74;
  const dots = [-0.36, 0, 0.36].map((x) => ball(chat, dark, 0.105, x, 0, 0.2));
  const mail = group(root, -2.02, -0.77, 0.66);
  mail.rotation.z = -0.24;
  box(mail, gold, 1.38, 0.96, 0.35, 0.16);
  for (const sign of [-1, 1])
    box(
      mail,
      cream,
      0.8,
      0.102,
      0.084,
      0.04,
      sign * 0.31,
      0.12,
      0.19,
    ).rotation.z = sign * 0.66;
  const stars = [
    [-2.35, 1.13],
    [2.13, -1.06],
    [-1.82, 1.67],
    [1.6, -1.85],
  ].map(([x, y], i) => {
    const star = group(root, x, y, 0);
    for (let j = 0; j < 2; j++)
      mesh(
        star,
        new T.OctahedronGeometry(i < 2 ? 0.22 : 0.12),
        i % 2 ? pink : gold,
      ).scale.set(j ? 1 : 0.27, j ? 0.27 : 1, 0.4);
    return star;
  });
  return {
    click(hit) {
      pressed = keys.find((k) => hit?.parent === k);
      if (pressed) pressed.position.z = 0.49;
      show(
        hit?.parent === chat
          ? 0
          : hit?.parent === mail
            ? 1
            : (current + 1) % links.length,
      );
    },
    animate(t, f) {
      keys.forEach((k) => (k.position.z += (0.6 - k.position.z) * f));
      chat.position.y = 0.92 + 0.12 * Math.sin(t * 2);
      mail.position.y = -0.77 + 0.13 * Math.cos(t * 2);
      dots.forEach((d, i) => (d.position.y = 0.08 * Math.sin(t * 5 - i)));
      stars.forEach((s) => (s.rotation.z = t * 0.68));
    },
  };
}

function orderModel(root, schedule) {
  const items = [group(root), group(root), group(root)];
  const [browser, api, db] = items;
  const colors = [pink, mint, gold];
  let stage = 0,
    changed = false,
    turn = 0;
  const track = ring(root, purple, 2.32, 0.025, 0, -0.64, 0);
  track.rotation.x = Math.PI / 2;
  const packets = Array.from({ length: 12 }, (_, i) =>
    mesh(
      root,
      new T.OctahedronGeometry(i % 3 === 0 ? 0.115 : 0.055),
      colors[i % 3],
    ),
  );
  for (const [i, item] of items.entries()) {
    const base = mesh(
      item,
      new T.CylinderGeometry(1.27, 1.33, 0.21, 48),
      purple,
      0,
      -1,
      0,
    );
    ring(base, colors[i], 1.26, 0.047, 0, 0.11, 0).rotation.x = Math.PI / 2;
  }
  box(browser, pink, 2.62, 1.98, 0.33, 0.15, 0, 0.28, 0);
  box(browser, dark, 2.39, 1.51, 0.09, 0.045, 0, 0.16, 0.17);
  for (let i = 0; i < 3; i++)
    ball(browser, colors[i], 0.061, -1 + i * 0.19, 1.07, 0.17);
  const screen = texture(640, 360);
  mesh(
    browser,
    new T.PlaneGeometry(2.28, 1.34),
    new T.MeshBasicMaterial({ map: screen.map }),
    0,
    0.16,
    0.222,
  );
  screen.ctx.fillStyle = "#191638";
  screen.ctx.fillRect(0, 0, 640, 360);
  screen.ctx.fillStyle = "#ffacd8";
  screen.ctx.font = "bold 50px sans-serif";
  screen.ctx.fillText("Cuci & lipat", 36, 76);
  screen.ctx.fillStyle = "white";
  screen.ctx.font = "42px monospace";
  screen.ctx.fillText("3 kg  ×  Rp8.000", 36, 163);
  screen.ctx.fillStyle = "#76ffdf";
  screen.ctx.font = "bold 82px monospace";
  screen.ctx.fillText("Rp24.000", 36, 300);
  const lights = [];
  for (let i = 0; i < 3; i++) {
    const rack = group(api, 0, -0.55 + i * 0.66, 0);
    box(rack, i === 1 ? purple : cream, 2.35, 0.58, 1.27, 0.13);
    box(rack, dark, 2.13, 0.38, 0.09, 0.045, 0, 0, 0.63);
    for (let k = 0; k < 5; k++)
      box(rack, blue, 0.078, 0.18, 0.03, 0.014, -0.85 + k * 0.15, 0, 0.69);
    lights.push(ball(rack, mint, 0.1, 0.77, 0, 0.68));
    ball(rack, gold, 0.07, 0.46, 0, 0.68);
    const layer = group(db, 0, -0.54 + i * 0.66, 0);
    mesh(
      layer,
      new T.CylinderGeometry(1.02, 1.02, 0.48, 48),
      i === 1 ? blue : purple,
    );
    for (const side of [-1, 1])
      ring(layer, cream, 1.01, 0.046, 0, side * 0.22, 0).rotation.x =
        Math.PI / 2;
    ball(layer, gold, 0.088, 0, 0, 1.02);
  }
  const badge = group(db, 0.82, 0.73, 0.86);
  ball(badge, mint, 0.42).scale.z = 0.4;
  const strokes = [-0.13, 0.1].map((x, i) =>
    box(
      badge,
      dark,
      0.085,
      i ? 0.45 : 0.24,
      0.07,
      0.03,
      x,
      i ? 0 : -0.065,
      0.17,
    ),
  );
  function quote(event) {
    changed = event?.detail || false;
    badge.children[0].material = materials.get(changed ? pink : mint);
    strokes.forEach((bar, i) => {
      bar.position.x = changed ? 0 : i ? 0.1 : -0.13;
      bar.position.y = changed || i ? 0 : -0.065;
      bar.scale.y = changed && !i ? 1.8 : 1;
      bar.rotation.z = i ? -0.72 : 0.78;
    });
    lights.forEach((l) => (l.material = materials.get(changed ? pink : mint)));
    schedule();
  }
  quote();
  document.addEventListener("quote", quote);
  document.addEventListener("order-stage", (e) => {
    stage = e.detail;
    schedule();
  });
  return {
    click(hit) {
      const index = items.findIndex((item) => item.getObjectById(hit?.id));
      document
        .querySelectorAll(".steps a")
        [index >= 0 && index !== stage ? index : (stage + 1) % 3].click();
    },
    animate(t, f) {
      turn += (stage - turn) * f;
      items.forEach((item, i) => {
        const a = ((i - turn) * Math.PI * 2) / 3;
        const depth = (Math.cos(a) + 0.5) / 1.5;
        item.position.set(
          Math.sin(a) * 2.34,
          0.33 - depth * 0.48 + 0.065 * Math.sin(t * 2 + i),
          Math.cos(a) * 1.78,
        );
        item.scale.setScalar(0.47 + 0.56 * depth);
        item.rotation.y = -0.23 + 0.14 * Math.sin(t + i);
      });
      packets.forEach((node, i) => {
        const a = t * 0.75 + (i * Math.PI) / 6;
        node.position.set(2.32 * Math.sin(a), -0.64, 2.32 * Math.cos(a));
        node.rotation.y = a;
      });
      lights.forEach((l, i) =>
        l.scale.setScalar(0.77 + 0.22 * Math.sin(t * 6 + i)),
      );
    },
  };
}

// Copy only visible views from a single WebGL context.
function start(renderer) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches,
    time = 0,
    previous = 0,
    frame;
  const ray = new T.Raycaster();
  const views = Array.from(document.querySelectorAll(".stage"), (host, i) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      (host.dataset.name ||
        host.parentElement.querySelector("h3").textContent) + " 3D",
    );
    canvas.setAttribute("aria-describedby", "help");
    host.append(canvas);
    const scene = new T.Scene(),
      root = group(scene);
    const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 60);
    camera.position.z = 15;
    const name = host.dataset.model;
    const game = name === "arena";
    const stack = name === "keyboard";
    const pipeline = name === "pipeline";
    const model = pipeline
      ? orderModel(root, schedule)
      : name === "phone"
        ? contactPhone(root, schedule)
        : stack
          ? keyboard(root, schedule)
          : game
            ? arena(root, canvas, camera, schedule)
            : name
              ? project(root, name)
              : computer(root);
    scene.add(new T.HemisphereLight(0xfff5ff, 0x8260d9, 1.78));
    add(scene, new T.DirectionalLight(0xffeadb, 2.4), 4, 6, 5);
    add(scene, new T.DirectionalLight(0xc7bdff, 3.4), -4, 3, -3);
    const home = pipeline
      ? 0
      : name === "phone"
        ? -0.27
        : game
          ? 0
          : stack
            ? -0.12
            : i
              ? -0.33
              : -0.47;
    root.rotation.set(game ? 1.03 : i ? 0.17 : 0.31, home, 0);
    let yaw = home,
      pitch = i ? 0.17 : 0.31,
      drag = null,
      hover = 0;
    const view = {
      visible: false,
      render(dt) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        if (!w || !h) return;
        const ratio = Math.min(devicePixelRatio, 1.6);
        const width = Math.round(w * ratio),
          height = Math.round(h * ratio);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          camera.top = Math.max(
            pipeline ? 2.52 : game ? 3.55 : stack ? 2.32 : i ? 2 : 3.25,
            ((pipeline
              ? 3.18
              : name === "phone"
                ? 3.38
                : game
                  ? 4.9
                  : stack
                    ? 3.28
                    : i
                      ? 2
                      : 3.98) *
              h) /
              w,
          );
          camera.right = (camera.top * w) / h;
          camera.left = -camera.right;
          camera.bottom = -camera.top;
          camera.updateProjectionMatrix();
        }
        const f = paused ? 1 : 1 - Math.exp(-dt * 9);

        let travel = 0;
        if (!game) {
          travel =
            !paused && !name
              ? Math.max(0, Math.min(1, -host.getBoundingClientRect().top / h))
              : 0;
          const entry =
            !paused && name && !pipeline
              ? Math.max(
                  0,
                  (host.getBoundingClientRect().top - innerHeight + h) / h,
                )
              : 0;
          root.rotation.y +=
            (yaw + hover + travel * 1.38 - entry * 0.72 - root.rotation.y) * f;
          root.scale.setScalar(1 - travel * 0.22 - entry * 0.09);
          root.rotation.x += (pitch - root.rotation.x) * f;
          root.position.y = (i ? 0 : 0.24) + Math.sin(time * 1.6 + i) * 0.075;
        }
        model.animate(time, f, travel);
        const surface = renderer.domElement;
        if (surface.width < width || surface.height < height)
          renderer.setSize(
            Math.max(surface.width, width),
            Math.max(surface.height, height),
            false,
          );
        renderer.setViewport(0, 0, width, height);
        renderer.render(scene, camera);
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(
          surface,
          0,
          surface.height - height,
          width,
          height,
          0,
          0,
          width,
          height,
        );
      },
    };
    if (!game) {
      function pick(e) {
        let hit;
        if (e) {
          const rect = canvas.getBoundingClientRect();
          ray.setFromCamera(
            {
              x: (2 * (e.clientX - rect.left)) / rect.width - 1,
              y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
            },
            camera,
          );
          hit = ray.intersectObject(root)[0]?.object;
        }
        return hit;
      }
      function interact(e) {
        model.click(pick(e));
        schedule();
      }
      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, yaw, pitch };
        hover = 0;
      };
      canvas.onpointermove = (e) => {
        if (stack && !paused) model.hover(drag ? null : pick(e));
        if (drag) {
          yaw = drag.yaw + (e.clientX - drag.x) * 0.012;
          pitch = T.MathUtils.clamp(
            drag.pitch + (e.clientY - drag.y) * 0.009,
            -0.8,
            0.8,
          );
        } else if (!paused)
          hover = (e.offsetX / canvas.clientWidth - 0.5) * 0.4;
        schedule();
      };
      canvas.onpointerleave = () => {
        if (stack) model.hover(null);
        hover = 0;
      };
      canvas.onpointercancel = () => {
        drag = null;
      };
      canvas.onpointerup = (e) => {
        if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6)
          interact(e);
        drag = null;
      };
      canvas.onkeydown = (e) => {
        switch (e.key) {
          case "ArrowLeft":
            yaw -= 0.3;
            break;
          case "ArrowRight":
            yaw += 0.3;
            break;
          case "ArrowUp":
            pitch = Math.max(-0.8, pitch - 0.2);
            break;
          case "ArrowDown":
            pitch = Math.min(0.8, pitch + 0.2);
            break;
          case "Home":
            yaw = home;
            pitch = i ? 0.17 : 0.31;
            break;
          case " ":
          case "Enter":
            interact();
            break;
          default:
            return;
        }
        e.preventDefault();
        schedule();
      };
    }
    new IntersectionObserver(([entry]) => {
      view.visible = entry.isIntersecting;
      schedule();
    }).observe(host);
    new ResizeObserver(schedule).observe(host);
    return view;
  });
  function schedule() {
    frame ??= requestAnimationFrame(render);
  }
  function render(now) {
    frame = null;
    const dt = Math.min(0.06, (now - previous) / 1000);
    previous = now;
    if (!paused) time += dt;
    for (const view of views) if (view.visible) view.render(dt);
    if (!paused && views.some((v) => v.visible)) schedule();
  }
  const pause = document.querySelector("#pause");
  function sync() {
    document.body.classList.toggle("paused", paused);
    pause.title = paused ? "Putar animasi" : "Jeda animasi";
    pause.setAttribute("aria-label", pause.title);
    pause.textContent = paused ? "▶" : "Ⅱ";
    schedule();
  }
  pause.onclick = () => {
    paused = !paused;
    sync();
  };
  reduced.onchange = () => {
    paused = reduced.matches;
    sync();
  };
  document.querySelector(".controls").addEventListener("click", schedule);
  document.body.classList.add("ready");
  sync();
}
const canvas = document.createElement("canvas");
const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
if (context)
  start(new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true }));
