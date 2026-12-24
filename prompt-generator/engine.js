"use strict";

/**
 * Master Prompt Bank dice engine.
 * Pure generation logic shared by standalone, host-control and OBS interfaces.
 * Inject rng for deterministic tests; production defaults to Math.random.
 */

const CATEGORY_ORDER = ["WHO", "WHAT", "WHEN", "WHERE", "WHY", "HOW"];

function rollDie(sides, rng = Math.random) {
  if (!Number.isInteger(sides) || sides < 1) {
    throw new RangeError("Die sides must be a positive integer.");
  }
  const value = rng();
  if (typeof value !== "number" || value < 0 || value >= 1) {
    throw new RangeError("rng must return a number in the range [0, 1).");
  }
  return Math.floor(value * sides) + 1;
}

function rollCategoryCount(rng = Math.random) {
  const roll = rollDie(6, rng);
  return { roll, count: roll <= 2 ? 2 : roll };
}

function rollCategories(count, rng = Math.random, categoryOrder = CATEGORY_ORDER) {
  if (!Number.isInteger(count) || count < 1 || count > categoryOrder.length) {
    throw new RangeError("Category count must be between 1 and " + categoryOrder.length + ".");
  }
  const selected = [];
  const rolls = [];
  while (selected.length < count) {
    const die = rollDie(6, rng);
    const category = categoryOrder[die - 1];
    const duplicate = selected.includes(category);
    rolls.push({ die, category, duplicate, accepted: !duplicate });
    if (!duplicate) selected.push(category);
  }
  return { selected, rolls };
}

function getCoreBank(promptBank, category) {
  const entries = promptBank && promptBank.categories && promptBank.categories[category];
  if (!Array.isArray(entries) || entries.length !== 100) {
    throw new Error("Missing or invalid Core 100 for category " + category + ".");
  }
  return entries;
}

function generateChallenge(options = {}) {
  const rng = options.rng || Math.random;
  const promptBank = options.promptBank;
  if (!promptBank || !promptBank.categories) {
    throw new TypeError("A promptBank with categories is required.");
  }

  const categoryRoll = rollCategoryCount(rng);
  const categoryResult = rollCategories(categoryRoll.count, rng, promptBank.categoryOrder || CATEGORY_ORDER);
  const categories = categoryResult.selected.map(category => {
    const countRoll = rollDie(4, rng);
    const count = countRoll;
    const bank = getCoreBank(promptBank, category);
    const prompts = [];
    const promptRolls = [];

    for (let index = 0; index < count; index += 1) {
      const number = rollDie(100, rng);
      const prompt = bank[number - 1];
      if (!prompt || prompt.number !== number || prompt.category !== category) {
        throw new Error("Prompt bank numbering mismatch for " + category + " #" + number + ".");
      }
      prompts.push({ ...prompt, kept: false, locked: false });
      promptRolls.push({ die: number, promptId: prompt.id });
    }

    return { category, countRoll, count, prompts, promptRolls };
  });

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    method: "dice",
    categoryCountRoll: categoryRoll.roll,
    categoryCount: categoryRoll.count,
    categoryRolls: categoryResult.rolls,
    selectedCategories: categoryResult.selected,
    categories
  };
}

function rerollPrompt(options = {}) {
  const rng = options.rng || Math.random;
  const promptBank = options.promptBank;
  const category = options.category;
  const excluded = new Set(options.excludeIds || []);
  const bank = getCoreBank(promptBank, category);
  const eligible = bank.filter(entry => !excluded.has(entry.id));
  if (!eligible.length) throw new Error("No unused prompts remain in " + category + ".");
  const rolls = [];
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const die = rollDie(100, rng);
    rolls.push(die);
    const prompt = bank[die - 1];
    if (prompt && !excluded.has(prompt.id)) {
      return { prompt: { ...prompt, kept: false, locked: false }, die, rolls };
    }
  }
  throw new Error("Could not draw a new prompt after 100 rerolls.");
}

function validatePromptBank(promptBank) {
  const errors = [];
  const order = promptBank && promptBank.categoryOrder;
  if (!Array.isArray(order) || order.length !== 6) {
    return ["Prompt bank must define six categories in categoryOrder."];
  }
  for (const category of order) {
    const entries = promptBank.categories && promptBank.categories[category];
    if (!Array.isArray(entries) || entries.length !== 100) {
      errors.push(category + " must contain exactly 100 Core prompts.");
      continue;
    }
    entries.forEach((entry, index) => {
      const expectedNumber = index + 1;
      const expectedId = category + "-" + String(expectedNumber).padStart(3, "0");
      if (entry.id !== expectedId || entry.number !== expectedNumber || entry.category !== category) {
        errors.push("Invalid prompt identity at " + expectedId + ".");
      }
    });
  }
  return errors;
}

const TLC_PROMPT_ENGINE = {
  CATEGORY_ORDER,
  rollDie,
  rollCategoryCount,
  rollCategories,
  generateChallenge,
  rerollPrompt,
  validatePromptBank
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = TLC_PROMPT_ENGINE;
}
if (typeof window !== "undefined") {
  window.TLC_PROMPT_ENGINE = TLC_PROMPT_ENGINE;
}
