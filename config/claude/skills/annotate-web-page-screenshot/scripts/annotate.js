() => {
  // Installs window.__annotate. Pass this whole arrow function, verbatim, as the
  // `function` argument of browser_evaluate. Re-run after every navigation.
  // All visual decisions (colors, sizes, placement) live here, so every
  // screenshot looks the same. Keep styling in this script.
  //
  // __annotate.apply(items, { legend })
  //   items:  [{ selector, kind, text, nth?, arrow? }]
  //   legend: "auto" (default) | "bottom" | "top"  inside the viewport, for viewport shots
  //           "page"                               below the document, for fullPage shots
  //           false                                no legend
  //   returns { drawn, skipped, warnings, overlaps, legendAt, legendCovers }
  // __annotate.clear()    removes the annotations
  // __annotate.cleanup()  removes the annotations and the global

  const KINDS = {
    error: { color: "#b91c1c", glyph: "✕", name: "Error" },
    warning: { color: "#b45309", glyph: "!", name: "Warning" },
    success: { color: "#15803d", glyph: "✓", name: "OK" },
    info: { color: "#1d4ed8", glyph: "i", name: "Note" },
  };

  // Boxes up to this area (px²) count as hit when anything lies on them; larger
  // boxes only count along their border, so a hero section never blocks a legend.
  const SMALL = 40000;

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; font: 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; }
    .box { position: absolute; border: 3px solid var(--c); border-radius: 4px;
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85); }
    .badge { position: absolute; width: 24px; height: 24px; border-radius: 50%;
      background: var(--c); color: #fff; border: 2px solid #fff;
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 13px; line-height: 1; }
    svg { position: absolute; top: 0; left: 0; overflow: visible; }
    .legend { position: absolute; left: 16px; width: min(720px, calc(100% - 32px));
      background: #fff; color: #111827; border: 1px solid #d1d5db; border-radius: 8px;
      padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
    .row { display: flex; gap: 10px; align-items: flex-start; }
    .row .badge { position: static; flex: none; }
    .row > div:last-child { min-width: 0; overflow-wrap: anywhere; }
    .row b { color: var(--c); }
  `;

  const clear = () => document.querySelector("x-annotations")?.remove();

  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // The parts of a box that matter for collisions: all of it when small, its border when large.
  function areas(rect) {
    if (rect.w * rect.h <= SMALL) return [rect];
    const t = 8;
    return [
      { x: rect.x, y: rect.y, w: rect.w, h: t },
      { x: rect.x, y: rect.y + rect.h - t, w: rect.w, h: t },
      { x: rect.x, y: rect.y, w: t, h: rect.h },
      { x: rect.x + rect.w - t, y: rect.y, w: t, h: rect.h },
    ];
  }

  // A modal <dialog> is fixed by the browser; that is not worth a warning.
  const isModalDialog = (a) => {
    try { return a.localName === "dialog" && a.matches(":modal"); } catch { return false; }
  };

  // Is the element fixed/sticky (or inside such an element), and does an ancestor clip it?
  function inspect(el, r) {
    let pinned = false;
    let clipped = false;
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if ((cs.position === "fixed" || cs.position === "sticky") && !isModalDialog(a)) pinned = true;
      if (a !== el && a !== document.body && (cs.overflowX !== "visible" || cs.overflowY !== "visible")) {
        const c = a.getBoundingClientRect();
        if (r.left < c.left || r.right > c.right || r.top < c.top || r.bottom > c.bottom) clipped = true;
      }
    }
    return { pinned, clipped };
  }

  // Is another element (sticky header, overlay) on top of the target's visible center?
  function obscured(el, r) {
    const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, innerWidth);
    const y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, innerHeight);
    if (x0 >= x1 || y0 >= y1) return false;
    const top = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2);
    return !!top && !el.contains(top) && !top.contains(el);
  }

  function apply(items, { legend = "auto" } = {}) {
    clear();
    const report = { drawn: [], skipped: [], warnings: [], overlaps: [] };
    if (!items.length) return report;

    const docW = document.documentElement.scrollWidth;
    const docH = document.documentElement.scrollHeight;

    const host = document.createElement("x-annotations");
    const hostStyle = {
      display: "block", inset: "auto", top: "0", left: "0",
      width: docW + "px", height: docH + "px", margin: "0", padding: "0", border: "0",
      background: "none", overflow: "visible", "max-width": "none", "max-height": "none",
      position: "absolute", "z-index": "2147483647", "pointer-events": "none",
    };
    for (const [k, v] of Object.entries(hostStyle)) host.style.setProperty(k, v, "important");
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>`;
    document.documentElement.appendChild(host);
    // Top layer, so annotations also show above <dialog> and popover UI.
    try { host.popover = "manual"; host.showPopover(); } catch {}

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", docW);
    svg.setAttribute("height", docH);
    root.appendChild(svg);

    const inViewport = (a) => a.x < scrollX + innerWidth && a.x + a.w > scrollX && a.y < scrollY + innerHeight && a.y + a.h > scrollY;
    let n = 0;

    for (const item of items) {
      const kind = KINDS[item.kind] ? item.kind : "info";
      if (kind !== item.kind) report.warnings.push(`${item.selector}: unknown kind "${item.kind}", drew it as info`);
      const { color } = KINDS[kind];

      let el;
      try { el = document.querySelectorAll(item.selector)[item.nth ?? 0]; }
      catch { report.skipped.push({ selector: item.selector, reason: "invalid selector" }); continue; }
      if (!el) { report.skipped.push({ selector: item.selector, reason: "not found (shadow DOM and iframe contents are not reachable)" }); continue; }
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true })) {
        report.skipped.push({ selector: item.selector, reason: "hidden (display, visibility or opacity)" }); continue;
      }
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) { report.skipped.push({ selector: item.selector, reason: "zero size" }); continue; }

      const pad = 4;
      const x0 = Math.max(0, r.left + scrollX - pad);
      const y0 = Math.max(0, r.top + scrollY - pad);
      const x1 = Math.min(docW, r.right + scrollX + pad);
      const rect = { x: x0, y: y0, w: x1 - x0, h: r.bottom + scrollY + pad - y0 };
      if (rect.w <= 0 || rect.h <= 0) { report.skipped.push({ selector: item.selector, reason: "outside the document" }); continue; }

      n += 1;
      const { pinned, clipped } = inspect(el, r);
      if (pinned) report.warnings.push(`${item.selector}: fixed or sticky, keep the scroll position unchanged until the screenshot`);
      if (clipped) report.warnings.push(`${item.selector}: clipped by a scrolling or overflow ancestor, scroll it into view first`);
      if (obscured(el, r)) report.warnings.push(`${item.selector}: another element covers it (sticky header or overlay?)`);

      const box = document.createElement("div");
      box.className = "box";
      box.style.cssText = `--c:${color};left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px`;
      root.appendChild(box);

      // Badge sits on the box's top-left corner; arrows start from it.
      let bx = Math.max(0, rect.x - 12);
      let by = Math.max(0, rect.y - 12);
      if (item.arrow) {
        // Arrow comes in from the upper left (or lower left near the page top).
        const down = rect.y < 70;
        bx = Math.max(0, rect.x - 70);
        by = Math.max(0, Math.min(down ? rect.y + rect.h + 40 : rect.y - 60, docH - 28));
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", bx + 12); line.setAttribute("y1", by + 12);
        line.setAttribute("x2", rect.x + 6); line.setAttribute("y2", down ? rect.y + rect.h - 2 : rect.y + 2);
        line.setAttribute("stroke", color); line.setAttribute("stroke-width", 3);
        line.setAttribute("stroke-linecap", "round");
        line.setAttribute("marker-end", `url(#arrow-${kind})`);
        if (!svg.querySelector(`#arrow-${kind}`)) {
          svg.insertAdjacentHTML("afterbegin", `<defs><marker id="arrow-${kind}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" markerUnits="strokeWidth" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${color}"/></marker></defs>`);
        }
        svg.appendChild(line);
      }

      const badge = { x: bx, y: by, w: 24, h: 24 };
      const badgeEl = document.createElement("div");
      badgeEl.className = "badge";
      badgeEl.style.cssText = `--c:${color};left:${bx}px;top:${by}px`;
      badgeEl.textContent = n;
      root.appendChild(badgeEl);

      report.drawn.push({ n, selector: item.selector, kind, text: item.text, rect, badge, inView: inViewport(rect) || inViewport(badge) });
    }

    for (let i = 0; i < report.drawn.length; i++)
      for (let j = i + 1; j < report.drawn.length; j++) {
        const a = report.drawn[i], b = report.drawn[j];
        if (hit(a.badge, b.badge) || areas(b.rect).some((s) => hit(a.badge, s)) || areas(a.rect).some((s) => hit(b.badge, s)))
          report.overlaps.push([a.n, b.n]);
      }

    if (legend && report.drawn.length) {
      const rows = legend === "page" ? report.drawn : report.drawn.filter((d) => d.inView);
      if (!rows.length) {
        report.legendAt = null;
        report.warnings.push("no annotation is inside the viewport, scroll to the targets first");
        return report;
      }
      const lg = document.createElement("div");
      lg.className = "legend";
      lg.innerHTML = rows.map((d) => {
        const k = KINDS[d.kind];
        const text = document.createElement("span");
        text.textContent = d.text || "";
        return `<div class="row" style="--c:${k.color}"><div class="badge" style="--c:${k.color}">${d.n}</div><div><b>${k.glyph} ${k.name}</b> — ${text.innerHTML}</div></div>`;
      }).join("");
      root.appendChild(lg);

      if (legend === "page") {
        // Below the page content, so it never covers anything.
        lg.style.top = docH + 16 + "px";
        host.style.setProperty("height", docH + lg.offsetHeight + 32 + "px", "important");
        svg.setAttribute("height", docH);
        report.legendAt = "page";
      } else {
        // Inside the viewport: try the requested spot(s) and report what it covers.
        const lw = Math.min(720, innerWidth - 32);
        const lx = scrollX + 16;
        lg.style.left = lx + "px";
        lg.style.width = lw + "px";
        const lh = lg.offsetHeight;
        const spots = { bottom: scrollY + innerHeight - lh - 16, top: scrollY + 16 };
        const targets = rows.flatMap((d) => [
          ...areas(d.rect).map((s) => ({ n: d.n, ...s })),
          { n: d.n, ...d.badge },
        ]);
        const coversAt = (y) => [...new Set(targets
          .filter((t) => hit(t, { x: lx, y, w: lw, h: lh }))
          .map((t) => t.n))];
        const order = legend === "auto" ? ["bottom", "top"] : [legend];
        const picked = order.find((p) => !coversAt(spots[p]).length) ?? order[0];
        lg.style.top = spots[picked] + "px";
        report.legendAt = picked;
        report.legendCovers = coversAt(spots[picked]);
      }
    }

    return report;
  }

  // The only footprint on the page is one <x-annotations> node on <html> plus
  // window.__annotate. cleanup() removes both and reports anything left behind.
  function cleanup() {
    clear();
    delete window.__annotate;
    return {
      hostLeft: !!document.querySelector("x-annotations"),
      globalLeft: "__annotate" in window,
    };
  }

  window.__annotate = { apply, clear, cleanup, KINDS };
  return "annotate ready";
}
