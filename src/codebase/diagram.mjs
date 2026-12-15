import { changed, directCallers, pathsToSymbol, unit } from "./browse.mjs";

const leaf = path => path.split("/").at(-1);
const key = (path, name) => JSON.stringify([path, name]);
const distinct = values => [...new Set(values)];

// Use the opposite side only as a placement guide. Every drawn arrow needs
// independent support in the displayed revision, including a matching caller.
export function callDiagram(active, other, focus, entries, selected) {
  if (!focus.symbol) return null;
  const current = pathsToSymbol(active, focus.path, focus.symbol);
  const alternate = pathsToSymbol(other, focus.path, focus.symbol);
  const paths = new Map([...alternate, ...current]);
  const all = [...paths.keys()].filter(p => p !== focus.path);
  const order = path => (active.files.get(path).test ? 0 : 10) + (changed(active.files.get(path)) ? 2 : 0)
    + Math.min(3, paths.get(path).length);
  all.sort((a, b) => order(b) - order(a));
  const recorded = entries.filter(e => all.includes(e.path));
  const starts = distinct([...(selected && all.includes(selected) ? [selected] : []),
    ...(recorded.length ? recorded.map(e => e.path) : all)]).slice(0, 3);
  if (!starts.length) return null;

  const depth = Math.min(3, Math.max(...starts.map(path => paths.get(path).length)));
  const nodes = new Map();
  const edges = new Map();
  function node(path, name, column, row, role) {
    const k = JSON.stringify([column, path, name]);
    if (!nodes.has(k)) {
      const definition = name ? active.definitions.get(key(path, name)) : null;
      const file = unit(active.graph, active.files.get(path), active.side);
      const title = role === "entry" ? entries.find(e => e.path === path)?.label : undefined;
      const present = name ? !!definition?.length : !!file;
      nodes.set(k, {
        key: k, column, rows: [], path, name, role, present,
        title: title || name || leaf(path), line: definition?.[0]?.line,
      });
    }
    const item = nodes.get(k);
    item.rows.push(row);
    return item;
  }
  let clipped = 0;
  starts.forEach((path, row) => {
    const full = paths.get(path);
    const steps = full.slice(-depth);
    if (steps.length < full.length) clipped++;
    let prev = node(steps[0].path, steps.length < full.length ? steps[0].within : null, 0, row,
      steps.length < full.length ? "truncated" : "entry");
    steps.forEach((step, i) => {
      const column = depth - steps.length + i + 1;
      const next = node(step.target, step.name, column, row, column === depth ? "focus" : "symbol");
      const site = directCallers(active, step.target, step.name).find(s =>
        s.path === step.path && s.within === step.within && !!s.nested === !!step.nested);
      if (site && prev.present && next.present) {
        if (!i && !prev.name) prev.line = site.line;
        edges.set(prev.key + next.key, { from: prev.key, to: next.key, site, candidate: site.resolution === "candidate" });
      }
      prev = next;
    });
  });
  return {
    nodes: [...nodes.values()], edges: [...edges.values()], columns: depth + 1, rows: starts.length, clipped,
    shown: starts.filter(p => current.has(p)).length, total: [...current.keys()].filter(p => p !== focus.path).length,
  };
}

export function importDiagram(index, path, includeTypes, selected) {
  const data = unit(index.graph, index.files.get(path), index.side);
  const nodes = [];
  const edges = [];
  const center = { key: "center", path, title: leaf(path), column: 1, rows: [], role: "focus", present: !!data };
  nodes.push(center);
  const rank = p => (p === selected ? 10 : 0) + (changed(index.files.get(p)) ? 2 : 0) + (index.files.get(p).test ? 0 : 1);
  let total = 0;
  let rows = 1;
  function add(refs, incoming) {
    const links = new Map();
    for (const ref of refs) {
      if (!ref.target || (ref.typeOnly && !includeTypes)) continue;
      const p = incoming ? ref.path : ref.target;
      if (!links.has(p) || links.get(p).typeOnly) links.set(p, ref);
    }
    const items = [...links.keys()].sort((a, b) => rank(b) - rank(a));
    total += items.length;
    rows = Math.max(rows, Math.min(3, items.length));
    items.slice(0, 3).forEach((p, i) => {
      const site = links.get(p);
      const k = (incoming ? "in" : "out") + i;
      nodes.push({
        key: k, path: p, column: incoming ? 0 : 2, rows: [i], present: true,
        title: leaf(p), line: incoming ? site.line : null, role: incoming ? "importer" : "dependency",
      });
      edges.push({
        from: incoming ? k : center.key, to: incoming ? center.key : k,
        site: { ...site, path: incoming ? p : path }, candidate: site.resolution === "candidate", typeOnly: site.typeOnly,
      });
    });
  }
  add(index.incoming.get(path) ?? [], true);
  add(data?.references ?? [], false);
  center.rows = Array.from({ length: rows }, (_, i) => i);
  return { nodes, edges, columns: 3, rows, total, shown: edges.length, clipped: 0 };
}

export function positionNodes(diagram, width, height) {
  const { nodes, rows, columns } = diagram;
  const gap = columns === 4 ? 32 : 45;
  const w = Math.min(230, Math.floor((width - (columns - 1) * gap - 32) / columns));
  const h = Math.min(74, Math.floor(height / rows) - 10);
  const inset = Math.max(16, Math.min(width * 0.065, (width - w * columns - (columns - 1) * gap) / 2));
  const boxes = new Map();
  for (let col = 0; col < columns; col++) {
    const group = nodes.filter(n => n.column === col);
    const x = Math.round(inset + col * (width - w - 2 * inset) / (columns - 1));
    const slots = group.map(item => {
      const row = item.rows.reduce((a, b) => a + b, 0) / item.rows.length;
      return { key: item.key, y: Math.round((row + 0.5) * height / rows - h / 2) };
    }).sort((a, b) => a.y - b.y);
    // A shared node for the outer two rows can land exactly on row two.
    // Redistribute that column only, keeping the other anchors stationary.
    const collision = slots.some((s, i) => i && s.y - slots[i - 1].y < h + 6);
    slots.forEach((slot, i) => {
      const y = collision ? Math.round((i + 0.5) * height / slots.length - h / 2) : slot.y;
      boxes.set(slot.key, { x, y, w, h });
    });
  }
  return boxes;
}
