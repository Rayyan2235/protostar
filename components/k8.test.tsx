/**
 * K8 (plan-kiln, InkMark fit; Rayyan's walkthrough 2026-12-02). The final numbers come from the
 * K8.3 browser measurement; these tests pin the rules: the underline is placed from the text, not
 * the line box; the circle's room grows with the text and never drops below the old tokens; the
 * "≈" sits inside the circle.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import type { Blueprint } from "@/lib/types";
import { InkMark } from "./InkMark";
import { BlueprintView } from "./blueprint";

const svgClass = (html: string) => html.match(/<svg[^>]*class="([^"]*)"/)?.[1] ?? "";

test("K8.1 underline: placed from the text (em), not the bottom of the line box", () => {
  const cls = svgClass(renderToStaticMarkup(<InkMark kind="underline">student records</InkMark>));
  assert.doesNotMatch(cls, /\btop-full\b/, "top-full is the line box's bottom: the stroke landed in the next line");
  assert.match(cls, /\btop-\[calc\(50%\+[\d.]+em\)\]/, "top from the middle of the line plus a share of the font size");
  assert.match(cls, /\bh-\[[\d.]+em\]/, "height in em, so it scales with the type");
  // An absolute <svg> takes its width from the viewBox ratio and ignores `right`: it drew under "studen" only.
  assert.match(cls, /\bw-full\b/, "explicit full width");
});

test("K8.2 circle: room grows with the text and is never smaller than the old --space-2 / --space-1", () => {
  const cls = svgClass(renderToStaticMarkup(<InkMark kind="circle">≈ $112</InkMark>));
  assert.match(cls, /-left-\[max\([\d.]+%,var\(--space-[3-9]\)\)\]/);
  assert.match(cls, /-top-\[max\([\d.]+%,var\(--space-[2-9]\)\)\]/);
  // Insets alone don't stretch an <svg>: width and height are the text box plus the room on both sides.
  assert.match(cls, /\bw-\[calc\(100%\+2\*max\([\d.]+%,var\(--space-[3-9]\)\)\)\]/);
  assert.match(cls, /\bh-\[calc\(100%\+2\*max\([\d.]+%,var\(--space-[2-9]\)\)\)\]/);
});

test("K8.2 circle: the room is reserved in layout (margin), so the stroke can't cross a neighbour or an edge", () => {
  const html = renderToStaticMarkup(<InkMark kind="circle">Approved v1</InkMark>);
  assert.match(html, /<span[^>]*data-ink="circle"[^>]*class="[^"]*\bmx-\(--space-\d\)[^"]*\bmy-\(--space-\d\)/);
  assert.doesNotMatch(renderToStaticMarkup(<InkMark kind="underline">x</InkMark>), /\bm[xy]-/, "the underline sits in running text: no margin");
});

const bp = {
  version: 1, draft: false, builtAt: "2026-12-05T09:00:00.000Z", title: "T", idea: "T", spec: [],
  data: { maxLevel: 1, allowed: true, sources: [], summary: "All sources are Level 1–2." },
  scope: { key: "guided", label: "Guided", risk: "Medium", desc: "d", model: "Claude Sonnet 5", knobs: { studentsPerMonth: 1, convsPerStudent: 1 },
    estimate: { scope: "guided", model: "claude-sonnet-5", conversations: 1, inputMTok: 1, outputMTok: 1, monthlyDollars: 112, tokensPerStudent: 1, pricesAsOf: "2026-11-03" } },
  knowledge: [], instructions: { text: "x", draftedBy: "template" }, tests: { status: "not-run", note: "Not run yet." },
  log: [], costNote: "Estimate. Not a quote.",
} as unknown as Blueprint;

test("K8.2 blueprint: the '≈' sits inside the circle, so the stroke never crosses it", () => {
  const html = renderToStaticMarkup(<BlueprintView blueprint={bp} audience="reviewer" />);
  assert.match(html, /<span[^>]*data-ink="circle"[^>]*>≈ /);
});

test("K8.2 blueprint without the cost ink (approved stamp has it): the '≈' and figure still show, no mark", () => {
  const html = renderToStaticMarkup(<BlueprintView blueprint={bp} audience="reviewer" costInk={false} />);
  assert.doesNotMatch(html, /data-ink="circle"/);
  assert.match(html, /≈ <span class="font-semibold">/);
});
