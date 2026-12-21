import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { pointsToSpans, Timeline, type TimelineSpan } from "./Timeline";

describe("pointsToSpans", () => {
  it("marks a long interval as a gap, not an observed span", () => {
    const spans = pointsToSpans(
      [
        { ms: 0, observed: true },
        { ms: 1000, observed: true },
        { ms: 20000, observed: true }, // 19s jump -> gap
        { ms: 21000, observed: true },
      ],
      5000,
    );
    const kinds = spans.map((s) => s.kind);
    expect(kinds).toEqual(["observed", "gap", "observed"]);
  });

  it("marks a non-observed point's span as stale", () => {
    const spans = pointsToSpans(
      [
        { ms: 0, observed: false },
        { ms: 1000, observed: true },
      ],
      5000,
    );
    expect(spans[0].kind).toBe("stale");
  });

  it("carries the source label through", () => {
    const spans = pointsToSpans(
      [
        { ms: 0, observed: true, source: "rx" },
        { ms: 1000, observed: true, source: "rx" },
      ],
      5000,
    );
    expect(spans[0].source).toBe("rx");
  });
});

describe("Timeline", () => {
  const render = (spans: TimelineSpan[], windowStartMs = 100, windowEndMs = 200) =>
    renderToStaticMarkup(createElement(Timeline, { spans, windowStartMs, windowEndMs }));

  it("clips spans at both window edges and retains the gap style", () => {
    const html = render([
      { startMs: 75, endMs: 125, kind: "observed", source: "left" },
      { startMs: 175, endMs: 225, kind: "gap" },
    ]);
    expect(html).toContain('title="observed (left)" style="left:0%;width:25%;');
    expect(html).toContain('title="gap" style="left:75%;width:25%;');
    expect(html).toContain("border:1px dashed");
  });

  it("ignores off-screen, zero-duration, backwards, and non-finite spans", () => {
    const html = render([
      { startMs: 50, endMs: 100, kind: "observed" },
      { startMs: 200, endMs: 250, kind: "observed" },
      { startMs: 145, endMs: 145, kind: "stale" },
      { startMs: 150, endMs: 140, kind: "stale" },
      { startMs: Number.NaN, endMs: 150, kind: "gap" },
      { startMs: 150, endMs: Number.POSITIVE_INFINITY, kind: "gap" },
    ]);
    expect(html).not.toContain("timeline-span");
  });

  it("names only visible observation kinds for screen readers", () => {
    const html = render([
      { startMs: 90, endMs: 115, kind: "observed" },
      { startMs: 140, endMs: 155, kind: "interpolated" },
      { startMs: 190, endMs: 230, kind: "gap" },
      { startMs: 300, endMs: 400, kind: "stale" },
    ]);
    expect(html).toContain('aria-label="Observation timeline: 1 observed, 1 interpolated, 1 gap (no data)"');
  });

  it("announces that an empty window has no visible observations", () => {
    expect(render([])).toContain('aria-label="Observation timeline: no visible spans"');
  });

  it("does not draw spans in an invalid time window", () => {
    const spans: TimelineSpan[] = [{ startMs: 100, endMs: 200, kind: "observed" }];
    for (const [start, end] of [[150, 150], [200, 100], [100, Infinity]]) {
      expect(render(spans, start, end)).not.toContain("timeline-span");
    }
  });
});
