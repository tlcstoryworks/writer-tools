"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const event = require("./event-engine.js");

test("default session starts with a 25-minute timer", () => {
  const state = event.createDefaultState();
  assert.equal(state.timer.durationMs, 25 * 60_000);
  assert.equal(state.timer.running, false);
  assert.equal(state.event.roundNumber, 1);
});

test("timer start, pause, and reset preserve remaining time", () => {
  const timer = event.createDefaultState().timer;
  const started = event.startTimer(timer, 1000);
  assert.equal(started.endsAt, 25 * 60_000 + 1000);
  assert.equal(event.remainingMs(started, 6000), 25 * 60_000 - 5000);
  const paused = event.pauseTimer(started, 6000);
  assert.equal(paused.running, false);
  assert.equal(paused.remainingMs, 25 * 60_000 - 5000);
  assert.equal(event.formatTime(paused.remainingMs), "24:55");
  assert.equal(event.resetTimer(paused).remainingMs, 25 * 60_000);
});

test("timer formatting supports hours and rounds partial seconds up", () => {
  assert.equal(event.formatTime(3600_001), "01:01:01");
  assert.equal(event.formatTime(1), "00:01");
});

test("duration is bounded and rounded to whole minutes", () => {
  assert.equal(event.clampDuration(90_000), 120_000);
  assert.equal(event.clampDuration(0), 60_000);
  assert.equal(event.clampDuration(999 * 60_000), 180 * 60_000);
});

test("starting and advancing rounds starts a fresh timer", () => {
  const initial = event.createDefaultState();
  const first = event.startRound(initial, 100);
  assert.equal(first.event.active, true);
  assert.equal(first.timer.running, true);
  const next = event.nextRound(first, 200);
  assert.equal(next.event.roundNumber, 2);
  assert.equal(next.event.roundLabel, "Round 2");
  assert.equal(next.timer.remainingMs, 25 * 60_000);
  assert.equal(next.timer.endsAt, 25 * 60_000 + 200);
});

test("ending an event pauses the timer", () => {
  const running = event.startRound(event.createDefaultState(), 100);
  const ended = event.endEvent(running, 10_100);
  assert.equal(ended.event.active, false);
  assert.equal(ended.timer.running, false);
  assert.equal(ended.timer.remainingMs, 25 * 60_000 - 10_000);
});

test("normalization fills missing event fields for older Phase 5 state", () => {
  const state = event.normalizeState({ layout: "single", challenge: null });
  assert.equal(state.event.roundLabel, "Round 1");
  assert.equal(state.timer.durationMs, 25 * 60_000);
});
