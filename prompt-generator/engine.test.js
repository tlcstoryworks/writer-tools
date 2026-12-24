"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  rollDie,
  rollCategoryCount,
  rollCategories,
  generateChallenge,
  validatePromptBank
} = require("./engine");

const promptBank = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "prompts.json"), "utf8"));

function sequenceRng(values) {
  let index = 0;
  return () => {
    if (index >= values.length) throw new Error("Deterministic RNG sequence exhausted at value " + index);
    return values[index++];
  };
}

test("rollDie maps [0, 1) to the correct inclusive die range", () => {
  assert.equal(rollDie(6, () => 0), 1);
  assert.equal(rollDie(6, () => 0.5), 4);
  assert.equal(rollDie(100, () => 0.999), 100);
});

test("rollDie rejects invalid sides and RNG values", () => {
  assert.throws(() => rollDie(0, () => 0), RangeError);
  assert.throws(() => rollDie(6, () => 1), RangeError);
  assert.throws(() => rollDie(6, () => -0.1), RangeError);
});

test("category-count die maps 1 and 2 to two categories", () => {
  assert.deepEqual(rollCategoryCount(() => 0), { roll: 1, count: 2 });
  assert.deepEqual(rollCategoryCount(() => 1 / 6), { roll: 2, count: 2 });
  assert.deepEqual(rollCategoryCount(() => 2 / 6), { roll: 3, count: 3 });
  assert.deepEqual(rollCategoryCount(() => 5 / 6), { roll: 6, count: 6 });
});

test("duplicate category rolls are recorded and rerolled", () => {
  const result = rollCategories(3, sequenceRng([0, 0, 1 / 6, 2 / 6]));
  assert.deepEqual(result.selected, ["WHO", "WHAT", "WHEN"]);
  assert.equal(result.rolls.length, 4);
  assert.equal(result.rolls[1].duplicate, true);
  assert.equal(result.rolls[1].accepted, false);
});

test("full generation follows category, count, then individual d100 rolls", () => {
  // d6=1 -> two categories; WHO then WHAT; d4=1 and 2;
  // WHO #1; WHAT #100 and #51.
  const rng = sequenceRng([0, 0, 1 / 6, 0, 0, 0.25, 0.999, 0.5]);
  const result = generateChallenge({ promptBank, rng });
  assert.equal(result.categoryCountRoll, 1);
  assert.equal(result.categoryCount, 2);
  assert.deepEqual(result.selectedCategories, ["WHO", "WHAT"]);
  assert.equal(result.categories[0].count, 1);
  assert.equal(result.categories[0].prompts[0].id, "WHO-001");
  assert.equal(result.categories[1].count, 2);
  assert.deepEqual(result.categories[1].prompts.map(p => p.id), ["WHAT-100", "WHAT-051"]);
  assert.equal(result.categories[1].prompts.every(p => !p.kept && !p.locked), true);
});

test("all six categories can be selected without replacement", () => {
  const result = rollCategories(6, sequenceRng([0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6]));
  assert.deepEqual(result.selected, ["WHO", "WHAT", "WHEN", "WHERE", "WHY", "HOW"]);
});

test("prompt-bank validation accepts the current Core 100", () => {
  assert.deepEqual(validatePromptBank(promptBank), []);
});

test("generated prompts retain permanent category-specific IDs", () => {
  const rng = sequenceRng([5 / 6, 0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const result = generateChallenge({ promptBank, rng });
  assert.equal(result.categories.length, 6);
  result.categories.forEach(group => {
    group.prompts.forEach(prompt => {
      assert.match(prompt.id, new RegExp("^" + group.category + "-\\d{3}$"));
    });
  });
});

test("rerollPrompt avoids IDs already present in the same category", () => {
  const result = require("./engine").rerollPrompt({
    promptBank,
    category: "WHO",
    excludeIds: ["WHO-001"],
    rng: sequenceRng([0, 0.01])
  });
  assert.deepEqual(result.rolls, [1, 2]);
  assert.equal(result.die, 2);
  assert.equal(result.prompt.id, "WHO-002");
  assert.equal(result.prompt.kept, false);
  assert.equal(result.prompt.locked, false);
});

test("rerollPrompt fails safely when every d100 result is excluded", () => {
  assert.throws(() => require("./engine").rerollPrompt({
    promptBank,
    category: "WHO",
    excludeIds: Array.from({length:100}, (_,i) => "WHO-" + String(i+1).padStart(3,"0")),
    rng: () => 0
  }), /Could not draw a new prompt/);
});
