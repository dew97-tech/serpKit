import assert from "node:assert/strict";
import { test } from "node:test";
import { errorText, safeUrl, seconds, urlParts } from "./text.ts";
import { applyEvent, axisTicks, endTrace, newTrace, stageStatus, type Trace } from "./trace.ts";

const play = (events: [number, string, string, string?][]): Trace =>
  events.reduce((trace, [at, stage, state, detail]) => applyEvent(trace, { stage, state, detail }, at), newTrace(0));

test("a blocked page stays failed when the collector closes the stage", () => {
  const trace = play([[0, "organic", "running", "page 1 of 3"], [800, "organic", "error", "captcha_v2"], [801, "organic", "done", "0 results"]]);
  assert.equal(stageStatus(trace, "organic"), "failed");
  assert.equal(trace.rows.organic.detail, "captcha_v2");
});

test("a retry after a block adds a second span and can succeed", () => {
  const trace = play([[0, "organic", "running"], [500, "organic", "error", "captcha_v2"], [900, "organic", "running"], [1500, "organic", "done", "9 results"]]);
  assert.equal(stageStatus(trace, "organic"), "done");
  assert.deepEqual(trace.rows.organic.spans, [{ start: 0, end: 500, failed: true }, { start: 900, end: 1500, failed: false }]);
});

test("progress on an open stage does not start a new span", () => {
  const trace = play([[0, "organic", "running", "page 1 of 3"], [400, "organic", "running", "page 2 of 3"]]);
  assert.equal(trace.rows.organic.spans.length, 1);
  assert.equal(trace.rows.organic.detail, "page 2 of 3");
});

test("ending a run stops open stages and marks untouched ones as skipped", () => {
  const trace = endTrace(play([[0, "maps", "running"]]), 700);
  assert.equal(trace.rows.maps.spans[0].end, 700);
  assert.equal(stageStatus(trace, "maps"), "stopped");
  assert.equal(stageStatus(trace, "finalize"), "skipped");
});

test("notes and unknown stages are safe", () => {
  const trace = play([[100, "note", "note", "CAPTCHA detected"], [200, "surprise", "done"]]);
  assert.deepEqual(trace.notes, [{ at: 100, text: "CAPTCHA detected" }]);
});

test("the axis keeps to a few ticks from half a second to eleven minutes", () => {
  for (const total of [500, 2300, 10_000, 64_000, 660_000]) {
    const count = axisTicks(total).length;
    assert.ok(count >= 2 && count <= 7, `${total}: ${count}`);
  }
});

test("only http links become links", () => {
  assert.equal(safeUrl("javascript:alert(1)"), undefined);
  assert.equal(safeUrl("not a url"), undefined);
  assert.equal(safeUrl("https://example.com/a"), "https://example.com/a");
});

test("text helpers", () => {
  assert.deepEqual(urlParts("https://www.example.jp/%E6%96%B0%E5%AE%BF"), { host: "example.jp", path: "/新宿" });
  assert.equal(errorText("fetch_error", "fetch_error: boom"), "boom");
  assert.equal(errorText("fetch_error", "Page.goto: net::ERR_EMPTY_RESPONSE Call log: - navigating"), "Page.goto: net::ERR_EMPTY_RESPONSE");
  assert.equal(seconds(64_000), "1m 04s");
});
