/**
 * The rules of the game (ZimoGame.tsx), with nothing drawn: Zimo runs along the
 * line of a sales chart that never ends, jumps over the parcels sent back, the
 * breaks in the line and nothing else, and picks up orders on his way. One
 * button: a press jumps, a second one in the air jumps again.
 *
 * Lengths are the game's own units (the view scales them) and heights go up.
 * `random` is handed in, so a course can be run again in a test.
 */

export type Trouble = "box" | "stack" | "pair" | "gap" | "drone";

export interface Obstacle {
  kind: Trouble;
  /** Its left edge. */
  x: number;
  width: number;
  /** Of what stands on the line, or how high over it a drone flies. */
  height: number;
}

export interface Order {
  x: number;
  /** Over the line. */
  lift: number;
  taken: boolean;
}

/** What has just happened, for the sound and the sparks. */
export type Happening = "jump" | "land" | "order" | "level" | "crash";

export interface Course {
  /** Where Zimo's feet are. */
  x: number;
  y: number;
  /** Upward speed. */
  rise: number;
  grounded: boolean;
  jumps: number;
  /** Since he left the line without jumping. */
  falling: number;
  /** A press that came just before he landed is still good for this long. */
  pressed: number;
  speed: number;
  orders: number;
  score: number;
  level: number;
  over: boolean;
  obstacles: Obstacle[];
  goods: Order[];
  /** The course is laid out up to here. */
  laid: number;
  random: () => number;
}

export const BOX = 44;
/** The one on top of a stack. */
export const SMALL_BOX = 32;
/** Half of Zimo's width, and his height, as far as bumping goes: a little kinder than he is drawn. */
export const BODY = { half: 15, tall: 44 };
const GRAVITY = 2700;
const JUMP = 900;
const SECOND_JUMP = 780;
const START_SPEED = 330;
const TOP_SPEED = 780;
/** A jump pressed this long after running off an edge, or before landing, still counts. */
const GRACE = 0.09;
export const LEVEL_POINTS = 150;
const ORDER_POINTS = 5;
const UNITS_A_POINT = 45;
/** Seen ahead of him, more than the widest screen shows. */
const AHEAD = 2600;
const BEHIND = 900;

/** The chart's line: it wavers, and it always climbs. */
export const lineAt = (x: number): number => x * 0.06 + 32 * Math.sin(x / 320) + 17 * Math.sin(x / 141 + 1);

export const speedAt = (score: number): number => START_SPEED + (TOP_SPEED - START_SPEED) * (1 - Math.exp(-score / 520));

export const brokenAt = (course: Course, x: number): boolean => course.obstacles.some((o) => o.kind === "gap" && x > o.x && x < o.x + o.width);

export function startCourse(random: () => number = Math.random): Course {
  const course: Course = {
    x: 0,
    y: lineAt(0),
    rise: 0,
    grounded: true,
    jumps: 0,
    falling: 0,
    pressed: 0,
    speed: START_SPEED,
    orders: 0,
    score: 0,
    level: 0,
    over: false,
    obstacles: [],
    goods: [],
    laid: 620,
    random,
  };
  layAhead(course);
  return course;
}

/** What may come at this score: each new trouble is met after the one before it is known. */
function troubles(score: number): Trouble[] {
  const kinds: Trouble[] = ["box", "box"];
  if (score > 40) kinds.push("gap", "stack");
  if (score > 130) kinds.push("pair", "gap");
  if (score > 260) kinds.push("drone", "stack");
  return kinds;
}

function layAhead(course: Course) {
  const { random } = course;
  while (course.laid < course.x + AHEAD) {
    // Laid for the speed he will have there, so a gap is never wider than a jump.
    const score = course.score + (course.laid - course.x) / UNITS_A_POINT;
    const speed = speedAt(Math.max(0, score));
    const kinds = troubles(score);
    const kind = kinds[Math.floor(random() * kinds.length)];
    const x = course.laid;
    const width = kind === "gap" ? speed * (0.24 + random() * 0.16) : kind === "pair" ? BOX * 2 : kind === "drone" ? 58 : BOX;
    const height = kind === "gap" ? 0 : kind === "stack" ? BOX + SMALL_BOX : kind === "drone" ? 92 : BOX;
    course.obstacles.push({ kind, x, width, height });

    // Orders over a trouble follow the jump that clears it; under a drone they lie where he should stay.
    const middle = x + width / 2;
    if (random() < 0.6) {
      const step = speed * 0.13;
      const top = kind === "drone" ? 24 : kind === "stack" ? 158 : 128;
      for (const at of [-1, 0, 1]) course.goods.push({ x: middle + at * step, lift: kind === "drone" ? top : top - Math.abs(at) * 26, taken: false });
    }
    const rest = speed * (0.95 + random() * 0.75) + width;
    if (rest > speed * 1.35 && random() < 0.7) {
      for (const at of [0.5, 0.6, 0.7]) course.goods.push({ x: x + width + rest * at, lift: 26, taken: false });
    }
    course.laid = x + width + rest;
  }
}

/** The one button. */
export function press(course: Course) {
  course.pressed = GRACE;
}

/** Moves the game on by `dt` seconds (small and even: the view cuts a frame into steps). */
export function step(course: Course, dt: number, happened: (what: Happening) => void = () => {}) {
  if (course.over) return;
  course.x += course.speed * dt;

  if (course.pressed > 0) {
    course.pressed -= dt;
    const fromLine = course.grounded || (course.jumps === 0 && course.falling < GRACE);
    if (fromLine || course.jumps < 2) {
      // Having run off the edge with no jump, he has the one in the air left.
      course.jumps = fromLine ? 1 : 2;
      course.rise = fromLine ? JUMP : SECOND_JUMP;
      course.grounded = false;
      course.pressed = 0;
      happened("jump");
    }
  }

  const line = lineAt(course.x);
  const broken = brokenAt(course, course.x);
  if (course.grounded && broken) {
    course.grounded = false;
    course.rise = 0;
    course.jumps = 0;
    course.falling = 0;
  }
  if (course.grounded) {
    course.y = line;
  } else {
    course.falling += dt;
    course.rise -= GRAVITY * dt;
    course.y += course.rise * dt;
    if (!broken && course.y <= line) {
      // Deep under the line is the far wall of a break, not the ground.
      if (course.y < line - 30) return end(course, happened);
      if (course.rise <= 0) {
        course.y = line;
        course.rise = 0;
        course.grounded = true;
        course.jumps = 0;
        course.falling = 0;
        happened("land");
      }
    }
    if (course.y < line - 420) return end(course, happened);
  }

  const [left, right, feet, head] = [course.x - BODY.half, course.x + BODY.half, course.y, course.y + BODY.tall];
  for (const o of course.obstacles) {
    if (o.kind === "gap" || o.x > right || o.x + o.width < left) continue;
    const base = lineAt(o.x + o.width / 2);
    const hit = o.kind === "drone" ? head > base + o.height && feet < base + o.height + 30 : feet < base + o.height - 5;
    if (hit) return end(course, happened);
  }

  for (const good of course.goods) {
    if (good.taken || Math.abs(good.x - course.x) > 34) continue;
    const at = lineAt(good.x) + good.lift;
    if (at > feet - 20 && at < head + 20) {
      good.taken = true;
      course.orders += 1;
      happened("order");
    }
  }

  course.score = Math.floor(course.x / UNITS_A_POINT) + course.orders * ORDER_POINTS;
  course.speed = speedAt(course.score);
  const level = Math.floor(course.score / LEVEL_POINTS);
  if (level > course.level) {
    course.level = level;
    happened("level");
  }

  const gone = course.x - BEHIND;
  if (course.obstacles[0] && course.obstacles[0].x + course.obstacles[0].width < gone) course.obstacles.shift();
  if (course.goods[0] && course.goods[0].x < gone) course.goods.shift();
  layAhead(course);
}

function end(course: Course, happened: (what: Happening) => void) {
  course.over = true;
  happened("crash");
}
