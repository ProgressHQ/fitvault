#!/usr/bin/env node
// Checks data/popular-exercises-100.json against the exercise catalogue.
//
//   node scripts/check-popular-exercises.mjs [path/to/trainely_exercises.json]
//
// The default catalogue path is ../excercises-blob/trainely_exercises.json.
// It checks structure only: every id is a catalogue entry, no id repeats,
// the English name and instructions match the catalogue, and each Polish
// instruction list has as many steps as the English one.
//
// It is not the Polish editorial review. A pass says nothing about whether
// the proposed Polish names or instructions are right. That sign-off is
// recorded separately, in the file's polish_review and in czarymary#527.
import { readFileSync } from "node:fs";

const listPath = new URL("../data/popular-exercises-100.json", import.meta.url);
const catalogPath =
  process.argv[2] ??
  new URL("../../excercises-blob/trainely_exercises.json", import.meta.url);

const list = JSON.parse(readFileSync(listPath, "utf8"));
const catalog = new Map(
  JSON.parse(readFileSync(catalogPath, "utf8")).map((e) => [e.id, e]),
);

const problems = [];
const seen = new Set();
for (const [i, e] of list.exercises.entries()) {
  const where = `exercises[${i}] (${e.id})`;
  if (seen.has(e.id)) problems.push(`${where}: id repeated`);
  seen.add(e.id);
  const c = catalog.get(e.id);
  if (!c) {
    problems.push(`${where}: not in the catalogue`);
    continue;
  }
  if (e.name_en !== c.name)
    problems.push(`${where}: name_en differs from the catalogue name`);
  if (
    e.instructions_source === undefined &&
    JSON.stringify(e.instructions_en) !==
      JSON.stringify(c.instructions?.en ?? c.instructions)
  ) {
    problems.push(`${where}: instructions_en differs from the catalogue text`);
  }
  if (
    !Array.isArray(e.instructions_pl) ||
    e.instructions_pl.length !== e.instructions_en.length
  ) {
    problems.push(`${where}: instructions_pl has a different number of steps`);
  }
  for (const field of ["name_pl", "group", "level"]) {
    if (typeof e[field] !== "string" || !e[field].trim())
      problems.push(`${where}: ${field} missing`);
  }
}

console.log(
  `catalogue: ${catalog.size} exercises; list: ${list.exercises.length} entries`,
);
if (problems.length) {
  for (const p of problems) console.error(p);
  console.error(`id check: FAIL (${problems.length} problem(s))`);
  process.exit(1);
}
console.log("id check: pass (structure only, not the Polish review)");
console.log(
  `polish review: ${list.polish_review?.status ?? "missing"} (recorded separately, not checked here)`,
);
