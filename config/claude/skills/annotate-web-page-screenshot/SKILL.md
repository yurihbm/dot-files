---
name: annotate-web-page-screenshot
description: Captures an annotated screenshot of a web page (numbered boxes, arrows and a legend on specific elements) with a fixed visual style, so every image looks the same. Use when the user asks for "proof of work" on a UI change, a visual bug report, a design/QA callout, a before/after comparison, or wants elements on a page marked up and explained.
allowed-tools: mcp__playwright__browser_navigate mcp__playwright__browser_resize mcp__playwright__browser_snapshot mcp__playwright__browser_evaluate mcp__playwright__browser_take_screenshot mcp__playwright__browser_wait_for
---

# Annotate Web Page Screenshot

Requires the Playwright MCP server (`mcp__playwright__*` tools).

Annotations are DOM elements that `scripts/annotate.js` (in this skill's
directory) injects into the live page, then `browser_take_screenshot` captures.
Colors, sizes and placement live in that script: pass items to `apply` and leave
the visuals to it. Consistency across screenshots is the point.

A plain `browser_take_screenshot` is enough when an unannotated image answers the ask.

## Choose the capture mode

Viewport is the default. Use full page when the change spans the document.

| Situation | Mode |
| --- | --- |
| A component, state, bug, modal, dialog, toast or dropdown | viewport, scrolled to it |
| All targets fit in one screen | viewport |
| Layout or flow across the whole page, and the page is under about 3 screens tall | full page |
| Targets spread beyond the first screen of a taller page | several viewport shots, one per region |
| Content scrolls inside an `overflow: auto` container (app shell) | viewport, scrolling the container; full page equals the viewport here |
| Fixed or sticky header or footer is part of the change | viewport |
| Lazy-loaded or infinite-scroll content | viewport, or scroll through the page first, then full page |

Viewport size is 1280×800; use 390×844 when the change is about a mobile
breakpoint. Keep size, mode and scroll position identical across a before/after
pair.

## Workflow

1. `browser_resize`, then `browser_navigate` and drive the page into the target
   state. After HMR or an animation, `browser_wait_for` until the page settles.
   Apply only to a settled page (frameworks that hydrate `document` can warn about
   extra nodes).
2. Find selectors for the targets: `#id` or `[data-testid=...]`.
   `browser_snapshot({boxes: true})` shows element positions when needed.
3. Scroll the target into view for a viewport shot.
4. `Read` `scripts/annotate.js` and pass its contents verbatim as the `function`
   of one `browser_evaluate` call. It installs `window.__annotate`. Repeat after
   every navigation or reload.
5. Call `browser_evaluate` with `() => window.__annotate.apply(items, options)`:

   ```js
   () => window.__annotate.apply([
     { selector: "#cta", kind: "error", text: "Label is cut off", arrow: true },
     { selector: ".price", kind: "success", text: "Price renders correctly" },
     { selector: ".row", nth: 2, kind: "warning", text: "Misaligned" },
   ], { legend: "auto" })
   ```

   Item fields: `selector`, `kind` (`error` | `warning` | `success` | `info`),
   `text` (one short sentence in the user's language), `nth` (0-based match
   index, default 0), `arrow` (small targets such as icons). Keep to about 6
   annotations per image. A new `apply` replaces the previous annotations.

   Legend option: `"auto"` (default), `"bottom"` or `"top"` places it inside the
   viewport; `"page"` places it below the document, for full page shots; `false`
   omits it.
6. Read the returned report and fix what it flags, then `apply` again:
   - `skipped`: selectors that were invalid, missing, hidden or outside the document.
   - `warnings`: unknown kinds; targets that are fixed/sticky (keep the scroll
     unchanged until the screenshot), clipped by a scrolling ancestor (scroll it
     into view), or covered by another element such as a sticky header.
   - `overlaps`: annotation pairs whose badge sits on another annotation. Split
     the items across two screenshots, or give one an `arrow`.
   - `legendAt` and `legendCovers`: where the legend landed and which annotation
     numbers it hides. When `legendCovers` is not empty, take a second screenshot
     with the legend forced to the other spot (`"top"` after `"bottom"` or the
     reverse), so every hidden element shows up in one of the images.
     `legendAt: null` means nothing was in the viewport.
7. `browser_take_screenshot({scale: "css", filename})`, adding `fullPage: true`
   for the `"page"` legend. Then `Read` the PNG and check that nothing is cut off
   or unreadable.
8. Clean up, even if an earlier step failed: `browser_evaluate` with
   `() => window.__annotate?.cleanup()`. The result must be
   `{hostLeft: false, globalLeft: false}`. Do this before every navigation or
   state change in the app: a single-page app can change route without a reload,
   and the app's own observers or HMR can react to the extra node.

The skill touches no app element: the only footprint is the `<x-annotations>`
node on `<html>` and `window.__annotate`, both removed by `cleanup()`.

## Before / after

Pick the first row that fits:

1. Code not changed yet: capture the "before" first, then make the change.
2. Uncommitted changes: `git stash push -u`, wait for HMR, capture "before",
   `git stash pop`, check `git status` and `git stash list`, capture "after".
3. Committed changes (clean tree): `git switch --detach $(git merge-base HEAD
   origin/main)`, capture "before", `git switch -`, capture "after". The
   merge-base keeps unrelated changes from the base branch out of the "before".
   Uncommitted changes as well: stash first.
4. None of these fits (dependency or config changes that need a server restart,
   ignored files such as `.env`, a conflict on `stash pop`): add a `git worktree`
   for the merge-base in a temporary directory, run a second dev server on
   another port, capture both, then `git worktree remove` it and confirm with
   `git worktree list`.

Annotate "before" with `error`/`warning` and "after" with `success`.

## Conventions

| kind | use for |
| --- | --- |
| `error` | bug, wrong output, broken layout |
| `warning` | needs attention, risky, questionable |
| `success` | confirms something works |
| `info` | neutral note, context |

Each annotation is a numbered badge on a colored box with a glyph and the kind
name in the legend, so meaning never rests on color alone. List items in reading
order (top to bottom) to get matching numbers.

File names: `<feature>-<before|after|annotated>[-top|-bottom].png`, saved under
`.playwright-mcp/` or the workspace (the MCP server rejects other paths). To put
the images in a PR or issue, use the gh-file-attach skill.

## Gotchas

- `file:` URLs are blocked by the Playwright MCP server; serve local pages over HTTP.
- Overlays disappear on reload, so re-run step 4 after any navigation or reload.
- Shadow DOM and iframe contents cannot be targeted; annotate the host element or
  the `<iframe>` itself.
- Right-to-left documents are untested.
- Screenshots land in the repo or `.playwright-mcp/`. Check the project's
  `.gitignore` before leaving them there.
- Once the images have been uploaded (a GitHub PR or issue, cloud documentation,
  or any other upload) and the upload is confirmed, delete the local PNGs the skill
  created. Until then, keep them.
