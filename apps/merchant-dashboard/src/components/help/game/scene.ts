import { BOX, lineAt, SMALL_BOX, type Course, type Happening, type Obstacle } from "./course";

/**
 * How the game looks: a sales chart at night. The line Zimo runs along glows
 * and is filled under like the dashboard's own charts, the columns of older
 * charts pass behind it, and the colour turns with every level. Nothing here
 * decides anything: the rules are in course.ts.
 */

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  life: number;
  size: number;
  colour: string;
}

interface Word {
  x: number;
  y: number;
  left: number;
  text: string;
}

export interface Scene {
  width: number;
  height: number;
  /** Heights are drawn against this, which follows the line a little late. */
  eye: number;
  hue: number;
  shake: number;
  flash: number;
  tilt: number;
  squash: number;
  sparks: Spark[];
  words: Word[];
  trail: Array<{ x: number; y: number }>;
  calm: boolean;
}

/** Each level's colour; the danger red and the orders' gold stay out of it. */
const HUES = [192, 262, 158, 222, 292, 176];
const DANGER = "#ff4d6d";
const GOLD = "#ffd24a";
const ROBOT = 66;

export const newScene = (calm: boolean): Scene => ({
  width: 0,
  height: 0,
  eye: lineAt(0),
  hue: HUES[0],
  shake: 0,
  flash: 0,
  tilt: 0,
  squash: 0,
  sparks: [],
  words: [],
  trail: [],
  calm,
});

function burst(scene: Scene, x: number, y: number, count: number, speed: number, colour: string) {
  for (let i = 0; i < (scene.calm ? count / 4 : count); i++) {
    const angle = Math.random() * Math.PI * 2;
    const pace = speed * (0.3 + Math.random() * 0.7);
    const life = 0.35 + Math.random() * 0.4;
    scene.sparks.push({ x, y, vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace, left: life, life, size: 1.5 + Math.random() * 3, colour });
  }
}

/** Sparks, shaking and the rest, for what the rules say has happened. */
export function react(scene: Scene, course: Course, what: Happening) {
  const { x, y } = course;
  const colour = `hsl(${scene.hue} 100% 65%)`;
  if (what === "jump") {
    scene.squash = -0.22;
    burst(scene, x - 8, y, 8, 130, colour);
  } else if (what === "land") {
    scene.squash = 0.22;
    burst(scene, x, y, 6, 110, colour);
  } else if (what === "order") {
    burst(scene, x + 14, y + 26, 12, 210, GOLD);
    scene.words.push({ x: x + 20, y: y + 74, left: 0.7, text: "+5" });
  } else if (what === "level") {
    if (!scene.calm) scene.flash = 0.35;
  } else {
    burst(scene, x, y + 26, 60, 460, DANGER);
    burst(scene, x, y + 26, 30, 330, "#5fe6ff");
    if (!scene.calm) {
      scene.shake = 1;
      scene.flash = 0.5;
    }
  }
}

/** Moves what only decorates. */
export function drift(scene: Scene, course: Course, dt: number) {
  scene.eye += (lineAt(course.x + 60) - scene.eye) * Math.min(1, dt * 5);
  const hue = HUES[course.level % HUES.length];
  scene.hue += (hue - scene.hue) * Math.min(1, dt * 2);
  scene.shake = Math.max(0, scene.shake - dt * 2.4);
  scene.flash = Math.max(0, scene.flash - dt * 1.6);
  scene.squash *= Math.max(0, 1 - dt * 11);
  const slope = Math.atan2(lineAt(course.x + 8) - lineAt(course.x - 8), 16);
  const lean = course.grounded ? slope : course.rise / 3600;
  scene.tilt += (lean - scene.tilt) * Math.min(1, dt * 12);
  for (const spark of scene.sparks) {
    spark.left -= dt;
    spark.vy -= 620 * dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
  }
  scene.sparks = scene.sparks.filter((spark) => spark.left > 0);
  for (const word of scene.words) {
    word.left -= dt;
    word.y += 60 * dt;
  }
  scene.words = scene.words.filter((word) => word.left > 0);
  if (!course.over) {
    scene.trail.push({ x: course.x - 6, y: course.y + 24 });
    if (scene.trail.length > 26) scene.trail.shift();
  }
}

/** A repeatable number between 0 and 1 for the things in the background. */
const scatter = (n: number) => {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

export function draw(ctx: CanvasRenderingContext2D, scene: Scene, course: Course, robot: CanvasImageSource | null, time: number) {
  const { width: w, height: h, hue } = scene;
  if (!w || !h) return;
  const him = Math.max(96, Math.min(300, w * 0.24));
  const floor = h * 0.7;
  const sx = (x: number) => x - course.x + him;
  const sy = (y: number) => floor - (y - scene.eye);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#050617");
  sky.addColorStop(0.65, `hsl(${hue + 25} 70% 9%)`);
  sky.addColorStop(1, "#04050f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (scene.shake > 0) ctx.translate((Math.random() - 0.5) * 22 * scene.shake, (Math.random() - 0.5) * 22 * scene.shake);

  // Stars, then the chart's own grid.
  for (let i = 0; i < 60; i++) {
    const x = (((scatter(i) * 2400 - course.x * (0.02 + scatter(i + 90) * 0.05)) % (w + 40)) + w + 40) % (w + 40);
    ctx.fillStyle = `rgb(190 215 255 / ${0.15 + 0.45 * scatter(i + 7)})`;
    ctx.fillRect(x - 20, scatter(i + 30) * h * 0.6, 2, 2);
  }
  ctx.strokeStyle = `hsl(${hue} 90% 70% / 0.07)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -((course.x * 0.4) % 90); x < w; x += 90) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = floor % 90; y < h; y += 90) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Two rows of columns, the nearer the quicker.
  for (const [pace, wide, tall, light] of [
    [0.12, 46, 0.34, 0.07],
    [0.26, 64, 0.24, 0.12],
  ]) {
    const step = wide + 16;
    const moved = course.x * pace;
    for (let i = Math.floor(moved / step); i * step - moved < w; i++) {
      const top = floor - 10 - h * tall * (0.25 + 0.75 * scatter(i + pace * 1000));
      const fade = ctx.createLinearGradient(0, top, 0, floor + 40);
      fade.addColorStop(0, `hsl(${hue + 20} 90% 65% / ${light})`);
      fade.addColorStop(1, "transparent");
      ctx.fillStyle = fade;
      ctx.fillRect(i * step - moved, top, wide, floor + 40 - top);
    }
  }

  drawLine(ctx, scene, course, sx, sy, him);

  for (const good of course.goods) {
    const x = sx(good.x);
    if (good.taken || x < -30 || x > w + 30) continue;
    drawOrder(ctx, x, sy(lineAt(good.x) + good.lift + Math.sin(time * 4 + good.x) * 3));
  }
  for (const o of course.obstacles) {
    const x = sx(o.x);
    if (o.kind !== "gap" && x + o.width > -40 && x < w + 40) drawObstacle(ctx, o, sx, sy, time);
  }

  ctx.globalCompositeOperation = "lighter";
  scene.trail.forEach((point, i) => {
    const near = i / scene.trail.length;
    ctx.fillStyle = `hsl(${hue} 100% 60% / ${near * 0.2})`;
    ctx.beginPath();
    ctx.arc(sx(point.x), sy(point.y), 4 + near * 15, 0, Math.PI * 2);
    ctx.fill();
  });
  for (const spark of scene.sparks) {
    ctx.globalAlpha = spark.left / spark.life;
    ctx.fillStyle = spark.colour;
    ctx.fillRect(sx(spark.x) - spark.size / 2, sy(spark.y) - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  if (!course.over) {
    ctx.save();
    // Running, he bobs.
    ctx.translate(sx(course.x), sy(course.y) - (course.grounded ? 2 + Math.abs(Math.sin(course.x / 26)) * 4 : 2));
    ctx.rotate(-scene.tilt);
    ctx.scale(1 + scene.squash, 1 - scene.squash);
    if (robot) ctx.drawImage(robot, -ROBOT / 2, -ROBOT, ROBOT, ROBOT);
    else {
      ctx.fillStyle = "#0a6bff";
      ctx.beginPath();
      ctx.roundRect(-20, -46, 40, 44, 14);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.font = "700 20px system-ui, sans-serif";
  for (const word of scene.words) {
    ctx.fillStyle = `rgb(255 210 74 / ${Math.min(1, word.left * 2)})`;
    ctx.fillText(word.text, sx(word.x), sy(word.y));
  }
  ctx.restore();

  if (scene.flash > 0) {
    ctx.fillStyle = course.over ? `rgb(255 77 109 / ${scene.flash * 0.5})` : `hsl(${hue} 100% 70% / ${scene.flash * 0.4})`;
    ctx.fillRect(0, 0, w, h);
  }
}

type Place = (value: number) => number;

/** The chart's line, whole between its breaks, with the light under it. */
function drawLine(ctx: CanvasRenderingContext2D, scene: Scene, course: Course, sx: Place, sy: Place, him: number) {
  const { width: w, height: h, hue } = scene;
  const from = course.x - him - 20;
  const to = from + w + 40;
  const breaks = course.obstacles.filter((o) => o.kind === "gap" && o.x + o.width > from && o.x < to);
  const pieces: Array<[number, number]> = [];
  let at = from;
  for (const gap of breaks) {
    if (gap.x > at) pieces.push([at, gap.x]);
    at = Math.max(at, gap.x + gap.width);
  }
  if (at < to) pieces.push([at, to]);

  const fill = ctx.createLinearGradient(0, h * 0.55, 0, h);
  fill.addColorStop(0, `hsl(${hue} 100% 55% / 0.34)`);
  fill.addColorStop(1, `hsl(${hue} 100% 40% / 0.02)`);
  for (const [start, stop] of pieces) {
    const path = new Path2D();
    path.moveTo(sx(start), sy(lineAt(start)));
    for (let x = start + 12; x < stop; x += 12) path.lineTo(sx(x), sy(lineAt(x)));
    path.lineTo(sx(stop), sy(lineAt(stop)));
    const under = new Path2D(path);
    under.lineTo(sx(stop), h);
    under.lineTo(sx(start), h);
    under.closePath();
    ctx.fillStyle = fill;
    ctx.fill(under);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // The glow is wide faint strokes under a thin bright one: a canvas shadow costs a frame.
    for (const [wide, light, alpha] of [
      [20, 55, 0.1],
      [11, 60, 0.22],
      [5, 65, 0.9],
      [1.5, 92, 1],
    ]) {
      ctx.strokeStyle = `hsl(${hue} 100% ${light}% / ${alpha})`;
      ctx.lineWidth = wide;
      ctx.stroke(path);
    }
  }
  for (const gap of breaks) {
    for (const edge of [gap.x, gap.x + gap.width]) {
      ctx.fillStyle = "#ff4d6d40";
      dot(ctx, sx(edge), sy(lineAt(edge)), 13);
      ctx.fillStyle = DANGER;
      dot(ctx, sx(edge), sy(lineAt(edge)), 5);
    }
  }
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** An order: a gold coin with its tick. */
function drawOrder(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#ffd24a2e";
  dot(ctx, x, y, 19);
  ctx.fillStyle = GOLD;
  dot(ctx, x, y, 11);
  ctx.strokeStyle = "#5b3c00";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x - 4.5, y);
  ctx.lineTo(x - 1, y + 3.8);
  ctx.lineTo(x + 5, y - 3.8);
  ctx.stroke();
}

/** A parcel sent back: a red box with the arrow that turned it round. */
function drawBox(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = "#ff4d6d26";
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 6, size + 12, size + 12, 13);
  ctx.fill();
  ctx.fillStyle = "#3a0d1c";
  ctx.strokeStyle = DANGER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 1.5, y + 1.5, size - 3, size - 3, 7);
  ctx.fill();
  ctx.stroke();
  const [cx, cy, r] = [x + size / 2, y + size / 2, size * 0.17];
  ctx.strokeStyle = "#ffc2cd";
  ctx.lineWidth = size * 0.07;
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.3, cy - r * 0.6);
  ctx.lineTo(cx + r * 0.5, cy - r * 0.6);
  ctx.arc(cx + r * 0.5, cy + r * 0.3, r * 0.9, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(cx - r * 0.6, cy + r * 1.2);
  ctx.moveTo(cx - r * 0.5, cy - r * 1.4);
  ctx.lineTo(cx - r * 1.4, cy - r * 0.6);
  ctx.lineTo(cx - r * 0.5, cy + r * 0.2);
  ctx.stroke();
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, sx: Place, sy: Place, time: number) {
  const middle = o.x + o.width / 2;
  const slope = Math.atan2(lineAt(middle + 10) - lineAt(middle - 10), 20);
  ctx.save();
  ctx.translate(sx(middle), sy(lineAt(middle)));
  if (o.kind === "drone") {
    ctx.translate(0, -o.height - 14 + Math.sin(time * 5) * 2);
    ctx.fillStyle = "#ff4d6d26";
    ctx.beginPath();
    ctx.roundRect(-34, -20, 68, 40, 18);
    ctx.fill();
    ctx.strokeStyle = DANGER;
    ctx.fillStyle = "#3a0d1c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-17, -9, 34, 20, 9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(side * 16, -4);
      ctx.lineTo(side * 24, -11);
      const blade = 11 * Math.abs(Math.cos(time * 40 + side));
      ctx.moveTo(side * 24 - blade, -13);
      ctx.lineTo(side * 24 + blade, -13);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffc2cd";
    dot(ctx, 0, 1, 4);
  } else {
    ctx.rotate(-slope);
    drawBox(ctx, -o.width / 2, -BOX, BOX);
    if (o.kind === "pair") drawBox(ctx, 0, -BOX, BOX);
    if (o.kind === "stack") drawBox(ctx, -SMALL_BOX / 2, -BOX - SMALL_BOX, SMALL_BOX);
  }
  ctx.restore();
}
