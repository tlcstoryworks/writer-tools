"use strict";

/* Pure event and sprint-timer helpers shared by host and OBS views. */
const MIN_DURATION_MS = 60_000;
const MAX_DURATION_MS = 180 * 60_000;

function clampDuration(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 25 * 60_000;
  return Math.min(MAX_DURATION_MS, Math.max(MIN_DURATION_MS, Math.round(n / 60_000) * 60_000));
}

function createDefaultState() {
  const durationMs = 25 * 60_000;
  return {
    event: { title: "TLC Storyworks Writing Session", roundLabel: "Round 1", roundNumber: 1, active: false },
    timer: { durationMs, remainingMs: durationMs, running: false, endsAt: null }
  };
}

function remainingMs(timer, now = Date.now()) {
  if (!timer) return 0;
  return Math.max(0, Math.round(timer.running && Number.isFinite(timer.endsAt)
    ? timer.endsAt - now
    : timer.remainingMs));
}

function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = n => String(n).padStart(2, "0");
  return hours ? pad(hours) + ":" + pad(minutes) + ":" + pad(seconds) : pad(minutes) + ":" + pad(seconds);
}

function startTimer(timer, now = Date.now()) {
  const durationMs = clampDuration(timer.durationMs);
  const left = remainingMs(timer, now);
  const remaining = left > 0 ? left : durationMs;
  return { durationMs, remainingMs: remaining, running: true, endsAt: now + remaining };
}

function pauseTimer(timer, now = Date.now()) {
  return { ...timer, remainingMs: remainingMs(timer, now), running: false, endsAt: null };
}

function resetTimer(timer, durationMs = timer.durationMs) {
  const duration = clampDuration(durationMs);
  return { durationMs: duration, remainingMs: duration, running: false, endsAt: null };
}

function startRound(state, now = Date.now()) {
  const event = { ...state.event, active: true };
  if (!event.roundLabel) event.roundLabel = "Round " + event.roundNumber;
  return { event, timer: startTimer(state.timer, now) };
}

function nextRound(state, now = Date.now()) {
  const roundNumber = Math.max(0, Number(state.event.roundNumber) || 0) + 1;
  const event = { ...state.event, roundNumber, roundLabel: "Round " + roundNumber, active: true };
  const timer = startTimer(resetTimer(state.timer), now);
  return { event, timer };
}

function endEvent(state, now = Date.now()) {
  return { event: { ...state.event, active: false }, timer: pauseTimer(state.timer, now) };
}

function normalizeState(state) {
  const defaults = createDefaultState();
  return {
    event: { ...defaults.event, ...(state && state.event || {}) },
    timer: { ...defaults.timer, ...(state && state.timer || {}) }
  };
}

const TLC_STREAM_EVENT = {
  MIN_DURATION_MS, MAX_DURATION_MS, clampDuration, createDefaultState,
  remainingMs, formatTime, startTimer, pauseTimer, resetTimer,
  startRound, nextRound, endEvent, normalizeState
};

if (typeof module !== "undefined" && module.exports) module.exports = TLC_STREAM_EVENT;
if (typeof window !== "undefined") window.TLC_STREAM_EVENT = TLC_STREAM_EVENT;
