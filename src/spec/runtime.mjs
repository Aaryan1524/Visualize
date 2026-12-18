// Browser runtime for declarative visualize.spec/1 scenes (bundled into offline HTML).
// Uses zero-eval constrained expressions and Engine C orthogonal edge routing.
import { routeOrthogonal } from "../engines/diagram/routing.ts";
import { createComponentRegistry } from "./components.mjs";
import { evaluateExpr, evaluateModelEquations } from "./expr.mjs";

const NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null) node.setAttribute(k, String(v));
  }
  if (text != null) node.textContent = text;
  return node;
}

function layoutEntities(entities, relationships, width, height) {
  const layer = new Map(entities.map(e => [e.id, 0]));
  for (let pass = 0; pass < entities.length; pass++) {
    let moved = false;
    for (const r of relationships) {
      const next = Math.min(3, (layer.get(r.from) ?? 0) + 1);
      if (next > (layer.get(r.to) ?? 0)) { layer.set(r.to, next); moved = true; }
    }
    if (!moved) break;
  }
  const cols = [...new Set(entities.map(e => layer.get(e.id) ?? 0))].sort((a, b) => a - b);
  const colIdx = new Map(cols.map((c, i) => [c, i]));
  const groups = new Map();
  for (const e of entities) {
    const col = colIdx.get(layer.get(e.id) ?? 0);
    if (!groups.has(col)) groups.set(col, []);
    groups.get(col).push(e);
  }
  const numCols = Math.max(1, cols.length);
  const padX = Math.max(48, width * 0.08);
  const padY = Math.max(110, height * 0.17);
  const usableW = Math.max(320, width - padX * 2);
  const usableH = Math.max(240, height - padY - 190);
  const gapX = numCols > 1 ? Math.min(84, usableW * 0.08) : 0;
  const cardW = Math.min(220, Math.max(132, Math.floor((usableW - gapX * (numCols - 1)) / numCols)));
  const totalW = cardW * numCols + gapX * (numCols - 1);
  const startX = (width - totalW) / 2;

  const boxes = new Map();
  for (const [col, list] of groups) {
    const rows = list.length;
    const cardH = Math.min(92, Math.max(62, Math.floor((usableH - (rows - 1) * 24) / Math.max(1, rows))));
    const totalH = cardH * rows + Math.max(0, rows - 1) * 24;
    const startY = padY + (usableH - totalH) / 2;
    list.forEach((entity, r) => {
      boxes.set(entity.id, {
        x: Math.round(startX + col * (cardW + gapX)),
        y: Math.round(startY + r * (cardH + 24)),
        w: cardW,
        h: cardH,
        col,
      });
    });
  }
  return boxes;
}

function installDeclarativeSpecRuntime(spec) {
  const registry = createComponentRegistry(spec.customComponents ?? []);
  globalThis.__specEvalModel = params => evaluateModelEquations(spec.model?.equations ?? [], params, spec.model?.constants ?? []);
  globalThis.__specEvalExpr = (expr, sim) => Boolean(evaluateExpr(expr, sim));

  globalThis.STUDIO_SCENE = {
    engineKind: "C",
    mount(canvas, opts) {
      const stage = canvas.parentElement;
      canvas.style.display = "none";
      const svg = svgEl("svg", { class: "ec-svg sd-spec-svg", role: "img", "aria-label": spec.title });
      svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
      const world = svgEl("g", { class: "ec-world" });
      const edgeLayer = svgEl("g", { class: "spec-edges" });
      const nodeLayer = svgEl("g", { class: "spec-nodes" });
      const defs = svgEl("defs");
      const marker = svgEl("marker", { id: "spec-arrow", markerWidth: 7, markerHeight: 7, refX: 6, refY: 3.5, orient: "auto" });
      marker.append(svgEl("path", { d: "M0 0L6.5 3.5L0 7Z", fill: "var(--ink-2)" }));
      defs.append(marker);
      world.append(edgeLayer, nodeLayer);
      svg.append(defs, world);
      stage.append(svg);

      let theme = opts.theme || "light";
      let focusIds = null;
      let latestSim = opts.simModel ? opts.simModel(opts.params, opts.variant, 0) : {};
      let boxes = new Map();

      function render() {
        const w = stage.clientWidth || window.innerWidth || 1280;
        const h = stage.clientHeight || window.innerHeight || 720;
        svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
        boxes = layoutEntities(spec.entities, spec.relationships, w, h);
        const allBoxes = [...boxes.values()];
        const dark = theme === "dark";
        const cardFill = dark ? "#1d202b" : "#ffffff";
        const cardStroke = dark ? "#3b4259" : "#d0d5e2";
        const textInk = dark ? "#f3f5fa" : "#181c27";
        const subInk = dark ? "#a8b1c7" : "#555e73";

        edgeLayer.replaceChildren();
        for (const rel of spec.relationships) {
          const from = boxes.get(rel.from);
          const to = boxes.get(rel.to);
          if (!from || !to) continue;
          const forward = from.col <= to.col;
          const route = routeOrthogonal(from, to, allBoxes, {
            fromSide: forward ? "right" : "left",
            toSide: forward ? "left" : "right",
            radius: 10, padding: 6, stub: 12,
          });
          const highlighted = !focusIds || focusIds.includes(rel.from) || focusIds.includes(rel.to);
          edgeLayer.append(svgEl("path", {
            d: route.path,
            fill: "none",
            stroke: highlighted ? (dark ? "#8b97c2" : "#646f8d") : (dark ? "#2c3142" : "#dde1ec"),
            "stroke-width": highlighted ? 2 : 1.3,
            "stroke-dasharray": rel.optional ? "5 4" : "none",
            "marker-end": "url(#spec-arrow)",
            opacity: highlighted ? 1 : 0.45,
          }));
          if (rel.label && route.points?.length >= 2) {
            const mid = route.points[Math.floor(route.points.length / 2)];
            edgeLayer.append(svgEl("text", {
              x: mid.x, y: mid.y - 6, "text-anchor": "middle",
              fill: subInk, "font-size": 11, "font-family": "var(--sans)",
            }, rel.label));
          }
        }

        nodeLayer.replaceChildren();
        for (const entity of spec.entities) {
          const box = boxes.get(entity.id);
          if (!box) continue;
          const comp = registry.get(entity.kind) ?? { shape: "card", accent: "#4f46e5" };
          const focused = !focusIds || focusIds.includes(entity.id);
          const g = svgEl("g", {
            class: "spec-entity", "data-id": entity.id,
            opacity: focused ? 1 : 0.42,
            style: "cursor:pointer",
          });
          const rx = comp.shape === "pill" ? Math.min(28, box.h / 2) : comp.shape === "ring" ? 18 : 12;
          g.append(svgEl("rect", {
            x: box.x, y: box.y, width: box.w, height: box.h, rx,
            fill: cardFill,
            stroke: focused && focusIds?.includes(entity.id) ? comp.accent : cardStroke,
            "stroke-width": focused && focusIds?.includes(entity.id) ? 2.4 : 1.4,
            "stroke-dasharray": entity.inferred ? "5 3" : "none",
          }));
          // Accent stripe
          g.append(svgEl("rect", {
            x: box.x + 10, y: box.y + 10, width: 4, height: box.h - 20, rx: 2, fill: comp.accent,
          }));
          g.append(svgEl("text", {
            x: box.x + 22, y: box.y + 28, fill: textInk,
            "font-size": 13.5, "font-weight": 700, "font-family": "var(--sans)",
          }, entity.label));

          const metricKey = entity.props?.metric;
          const eq = metricKey ? (spec.model?.equations ?? []).find(e => e.id === metricKey) : null;
          const liveVal = metricKey && latestSim && Object.hasOwn(latestSim, metricKey)
            ? `${eq?.label || metricKey}: ${latestSim[metricKey]}${eq?.unit || ""}`
            : entity.kind;
          g.append(svgEl("text", {
            x: box.x + 22, y: box.y + 50, fill: metricKey ? comp.accent : subInk,
            "font-size": 12, "font-weight": metricKey ? 650 : 500, "font-family": "var(--mono)",
          }, liveVal));

          g.addEventListener("click", () => {
            const sess = globalThis.__studio?.session;
            if (!sess) return;
            try { sess.edit({ op: "set_view", focusEntity: entity.id }); } catch {}
            sess.open();
          });
          nodeLayer.append(g);
        }
      }

      render();
      return {
        engineKind: "C",
        setTheme(t) { theme = t; render(); },
        setFocus(ids) { focusIds = Array.isArray(ids) && ids.length ? ids : null; render(); },
        setReveal() {},
        setCamera() {},
        resetCamera() { render(); },
        resize() { render(); },
        update(_dt, sim) { latestSim = sim || {}; render(); },
        getRegisteredIds: () => spec.entities.map(e => e.id),
        getInferredIds: () => spec.entities.filter(e => e.inferred).map(e => e.id),
        getCalloutPos(target) {
          const b = boxes.get(target);
          return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2, visible: true } : null;
        },
      };
    },
  };
}

if (typeof globalThis.STUDIO_SPEC === "object" && globalThis.STUDIO_SPEC) {
  installDeclarativeSpecRuntime(globalThis.STUDIO_SPEC);
}
