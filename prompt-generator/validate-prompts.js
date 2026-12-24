#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const file = process.argv[2] || path.join(__dirname, "data", "prompts.json");
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const expected = ["WHO", "WHAT", "WHEN", "WHERE", "WHY", "HOW"];
const errors = [];
const ids = new Set();
if (data.schemaVersion !== 1) errors.push("Unsupported schemaVersion.");
if (JSON.stringify(data.categoryOrder) !== JSON.stringify(expected)) errors.push("Incorrect category order.");
for (const category of expected) {
  const entries = data.categories?.[category];
  if (!Array.isArray(entries) || entries.length !== 100) { errors.push(category + " must contain exactly 100 Core entries."); continue; }
  entries.forEach((entry, index) => {
    const number = index + 1, id = category + "-" + String(number).padStart(3, "0");
    if (entry.id !== id || entry.category !== category || entry.number !== number) errors.push("Invalid ID/category/number: " + id);
    if (ids.has(entry.id)) errors.push("Duplicate ID: " + entry.id);
    ids.add(entry.id);
    if (!entry.prompt || !entry.subcategory || !Array.isArray(entry.tags)) errors.push("Missing content fields: " + id);
    if (entry.pool !== "core" || entry.active !== true) errors.push("Incorrect Core status: " + id);
  });
}
for (const [category, entries] of Object.entries(data.reserve || {})) for (const entry of entries) {
  if (ids.has(entry.id)) errors.push("Duplicate ID: " + entry.id);
  ids.add(entry.id);
  if (entry.category !== category || entry.pool !== "reserve" || entry.active !== false) errors.push("Incorrect Reserve status: " + entry.id);
  if (!entry.prompt || !entry.subcategory || !Array.isArray(entry.tags)) errors.push("Missing content fields: " + entry.id);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
const coreTotal = expected.reduce((sum,c)=>sum+data.categories[c].length,0);
const reserveTotal = Object.values(data.reserve || {}).reduce((sum,entries)=>sum+entries.length,0);
console.log("Prompt bank valid: " + coreTotal + " Core prompts; " + reserveTotal + " Reserve prompts.");
