import { describe, expect, it } from "vitest";
import { BODY, brokenAt, lineAt, press, speedAt, startCourse, step, type Course, type Happening } from "./course";

const STEP = 1 / 120;

/** The same course for the same seed. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** How long before each trouble a careful player presses, in seconds. */
const EARLY = { box: 0.19, stack: 0.26, pair: 0.18, gap: 0.05, drone: 0 };

/** Presses once before what stands or breaks, again when that jump falls short, and never under a drone. */
function playWell(course: Course) {
  const next = course.obstacles.find((o) => o.x + o.width > course.x - BODY.half);
  if (!next || next.kind === "drone") return;
  const away = (next.x - BODY.half - course.x) / course.speed;
  if (course.grounded) {
    if (away < EARLY[next.kind]) press(course);
  } else if (course.jumps === 1 && course.rise < 0) {
    const high = course.y - lineAt(course.x);
    const short = next.kind === "gap" ? brokenAt(course, course.x) && high < 30 : away < 0.08 && high < next.height + 30;
    if (short) press(course);
  }
}

function run(course: Course, seconds: number, player: (course: Course) => void = () => {}) {
  const happened: Happening[] = [];
  for (let t = 0; t < seconds && !course.over; t += STEP) {
    player(course);
    step(course, STEP, (what) => happened.push(what));
  }
  return happened;
}

describe("the course", () => {
  it("lets a careful player go on, whatever was laid ahead", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const course = startCourse(seeded(seed));
      run(course, 120, playWell);
      expect(course.over, `seed ${seed}, at ${course.score}`).toBe(false);
      expect(course.score).toBeGreaterThan(900);
    }
  });

  it("ends for someone who never presses", () => {
    const course = startCourse(seeded(7));
    expect(run(course, 30)).toContain("crash");
    const { score } = course;
    step(course, STEP);
    expect(course.score).toBe(score);
  });

  it("jumps on a press, once more in the air, and no third time", () => {
    const course = startCourse(seeded(3));
    const happened: Happening[] = [];
    for (let i = 0; i < 4; i++) {
      press(course);
      for (let n = 0; n < 12; n++) step(course, STEP, (what) => happened.push(what));
    }
    expect(happened.filter((what) => what === "jump")).toHaveLength(2);
  });

  it("gets faster with the score, up to a limit", () => {
    expect(speedAt(300)).toBeGreaterThan(speedAt(0));
    expect(speedAt(900)).toBeGreaterThan(speedAt(300));
    expect(speedAt(100_000)).toBeLessThanOrEqual(780);
  });

  it("counts an order it runs through, once", () => {
    const course = startCourse(seeded(3));
    course.obstacles = [];
    course.goods = [{ x: 60, lift: 24, taken: false }];
    expect(run(course, 0.5).filter((what) => what === "order")).toHaveLength(1);
    expect(course.orders).toBe(1);
  });
});
