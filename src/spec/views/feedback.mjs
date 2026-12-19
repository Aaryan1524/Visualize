// Reusable Engine A + Synchronized Step-Response Plot view for closed-loop feedback control
// (PID controllers, thermal regulation, cruise control).
import * as THREE from "three";
import { boxPlate, createStudioStage, shaft } from "../../studio/engine-a.ts";
import { enableInspection } from "./pick.mjs";
import { HORIZON_S, simulatePidResponse } from "./feedback-model.mjs";

const RAIL_LEFT = -3.4;
const RAIL_RIGHT = 3.4;
const MAX_POS = 2.0; // maps position [0..2] onto rail coordinates

const posToX = val => RAIL_LEFT + (Math.max(-0.2, Math.min(MAX_POS, val)) / MAX_POS) * (RAIL_RIGHT - RAIL_LEFT);

function satin(color, metalness = 0.45, roughness = 0.34) {
  const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  mat.userData.lockColor = true;
  return mat;
}

function mountResponsePlot(canvas) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 680 112");
  svg.setAttribute("role", "img");
  svg.setAttribute("data-feedback-plot", "");
  svg.style.cssText = "position:absolute;left:50%;top:60%;transform:translateX(-50%);width:min(82%,90vh,700px);pointer-events:none;font:12.5px var(--sans);color:var(--ink);overflow:visible";
  const ns = svg.namespaceURI;
  const mark = (tag, attrs, txt) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (txt != null) el.textContent = txt;
    svg.append(el);
    return el;
  };
  const mono = { "font-size": 11.5, "font-family": "var(--mono)" };
  mark("text", { x: 2, y: 15, fill: "currentColor", "font-size": 13.5, "font-weight": 600 }, "Closed-loop step response y(t)");
  const readout = mark("text", { x: 678, y: 15, fill: "currentColor", "text-anchor": "end", ...mono }, "");

  const left = 44, top = 28, width = 626, height = 56, bottom = top + height;
  mark("line", { x1: left, y1: bottom, x2: left + width, y2: bottom, stroke: "currentColor", opacity: 0.28 });
  mark("line", { x1: left, y1: top, x2: left + width, y2: top, stroke: "currentColor", opacity: 0.14 });
  const targetLine = mark("line", { x1: left, x2: left + width, stroke: "#157a59", "stroke-width": 1.4, "stroke-dasharray": "5 4" });
  const targetLbl = mark("text", { x: left - 6, fill: "#157a59", "text-anchor": "end", ...mono }, "SP");
  mark("text", { x: left - 6, y: bottom + 4, fill: "currentColor", "text-anchor": "end", ...mono }, "0");
  mark("text", { x: left, y: 102, fill: "currentColor", opacity: 0.7, ...mono }, "0 s");
  mark("text", { x: left + width / 2, y: 102, fill: "currentColor", opacity: 0.7, "text-anchor": "middle", ...mono }, "Time (0–6 s · constant load disturbance)");
  mark("text", { x: left + width, y: 102, fill: "currentColor", opacity: 0.7, "text-anchor": "end", ...mono }, HORIZON_S + " s");

  const path = mark("path", { fill: "none", "stroke-width": 2.4 });
  const dot = mark("circle", { r: 4.5, stroke: "var(--ink)", "stroke-width": 1.2 });
  canvas.parentElement.append(svg);

  let curveKey = "";
  let yMax = 2;
  return (simRes, target, tNow, yNow, damping, overshootPct, settlingS, dark) => {
    const key = [simRes.peak.toFixed(3), simRes.finalY.toFixed(3), target, dark].join("|");
    if (key !== curveKey) {
      curveKey = key;
      yMax = Math.max(target * 1.45, simRes.peak * 1.12, 1.2);
      const yMap = v => bottom - (Math.max(0, Math.min(yMax, v)) / yMax) * height;
      const xMap = t => left + (t / HORIZON_S) * width;
      const spY = yMap(target);
      targetLine.setAttribute("y1", String(spY));
      targetLine.setAttribute("y2", String(spY));
      targetLbl.setAttribute("y", String(spY + 4));
      const stroke = dark ? "#e56b50" : "#b83b28";
      path.setAttribute("stroke", stroke);
      path.setAttribute("d", simRes.samples.map((p, i) => `${i ? "L" : "M"}${xMap(p.t).toFixed(1)},${yMap(p.y).toFixed(1)}`).join(""));
      dot.setAttribute("fill", stroke);
      const settleTxt = settlingS == null ? "Oscillatory" : `Settles ~${settlingS.toFixed(1)} s`;
      readout.textContent = `ζ=${damping.toFixed(2)} · Overshoot ${overshootPct.toFixed(0)}% · ${settleTxt}`;
      svg.setAttribute("aria-label", `Closed-loop step response toward setpoint ${target}. ${readout.textContent}.`);
    }
    const cx = left + (Math.min(HORIZON_S, Math.max(0, tNow)) / HORIZON_S) * width;
    const cy = bottom - (Math.max(0, Math.min(yMax, yNow)) / yMax) * height;
    dot.setAttribute("cx", cx.toFixed(1));
    dot.setAttribute("cy", cy.toFixed(1));
  };
}

export function mount(canvas, opts, spec) {
  const b = spec.visual.bindings;
  const stage = createStudioStage(canvas, {
    theme: opts.theme,
    frustumSize: 7.2,
    pixelRatioCap: 2,
    initialCamera: "hero",
    cameraPresets: { hero: { position: [-2.4, 5.8, 12.6], target: [0, -0.7, 0], zoom: 1 } },
  });

  const setpointGroup = new THREE.Group();
  const controllerGroup = new THREE.Group();
  const actuatorGroup = new THREE.Group();
  const sensorGroup = new THREE.Group();

  // Machined guide rail + end blocks (controller housing)
  const basePlate = boxPlate({ w: 7.6, h: 0.22, d: 1.35, bevel: 0.05, tintHex: 0xd8d5cb, metalness: 0.25, roughness: 0.5, lockColor: true });
  basePlate.position.set(0, -0.58, 0);
  controllerGroup.add(basePlate);
  for (const z of [-0.36, 0.36]) {
    const rail = shaft({ length: 7.2, r: 0.06, collars: 0, tone: "titanium", metalness: 0.78 });
    rail.position.set(0, -0.22, z);
    controllerGroup.add(rail);
  }
  for (const x of [RAIL_LEFT - 0.3, RAIL_RIGHT + 0.3]) {
    const cap = boxPlate({ w: 0.26, h: 0.72, d: 1.15, bevel: 0.04, tintHex: 0x262930, metalness: 0.5, roughness: 0.35, lockColor: true });
    cap.position.set(x, -0.22, 0);
    controllerGroup.add(cap);
  }

  // Setpoint target ring mounted cleanly over the rail
  const ringMat = satin(0x157a59, 0.25, 0.32);
  const targetRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 16, 64), ringMat);
  targetRing.rotation.y = Math.PI / 2;
  setpointGroup.add(targetRing);

  // Moving actuator carriage + effort collar
  const carriage = boxPlate({ w: 0.86, h: 0.62, d: 0.96, bevel: 0.07, tintHex: 0x353b47, metalness: 0.55, roughness: 0.32, lockColor: true });
  actuatorGroup.add(carriage);
  const effortCollar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 14, 48), satin(0xb83b28, 0.25, 0.3));
  effortCollar.rotation.y = Math.PI / 2;
  actuatorGroup.add(effortCollar);

  // Optical feedback sensor arm behind the rail
  const sensorBar = boxPlate({ w: 7.0, h: 0.08, d: 0.14, bevel: 0.02, tintHex: 0x5c6675, metalness: 0.5, roughness: 0.38, lockColor: true });
  sensorBar.position.set(0, -0.1, -0.68);
  const sensorHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), satin(0x157a59, 0.2, 0.3));
  sensorHead.position.set(0, -0.1, -0.58);
  sensorGroup.add(sensorBar, sensorHead);

  for (const [id, obj, anchor, accent] of [
    [b.setpoint, setpointGroup, [0, 0.72, 0], "teal"],
    [b.controller, controllerGroup, [RAIL_LEFT, -0.1, 0.5], "cobalt"],
    [b.actuator, actuatorGroup, [0, 0.52, 0], "orange"],
    [b.sensor, sensorGroup, [0, -0.1, -0.68], "teal"],
  ]) {
    obj.userData.entity = id;
    stage.registerPart(id, obj, { anchor, accent, inferred: Boolean(spec.entities.find(e => e.id === id)?.inferred) });
  }

  enableInspection(canvas, stage);
  canvas.dataset.visual = "feedback";
  const plot = mountResponsePlot(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let lastParamKey = "";
  let simRes = null;
  let elapsed = 0;
  let dark = opts.theme === "dark";
  let snapshot = null;

  return {
    engineKind: "A",
    getRegisteredIds: stage.getRegisteredIds,
    getInferredIds: stage.getInferredIds,
    getCameraPresets: stage.getCameraPresets,
    getCalloutPos: stage.projectAnchor,
    setFocus: stage.setFocus,
    setReveal: ids => stage.setReveal(ids ?? null),
    setCamera: stage.goToCamera,
    resetCamera: stage.resetCamera,
    resize: stage.resize,
    setTheme(t) {
      dark = t === "dark";
      stage.setTheme(t);
      if (snapshot && simRes) {
        plot(simRes, snapshot.target, snapshot.t, snapshot.position, snapshot.damping, snapshot.overshootPct, snapshot.settlingS, dark);
      }
    },
    inspectVisual: () => (snapshot ? { ...snapshot } : null),
    update(dt, sim, params) {
      const kp = params[b.kp], ki = params[b.ki], kd = params[b.kd], target = params[b.target];
      const key = `${kp}|${ki}|${kd}|${target}`;
      if (key !== lastParamKey) {
        lastParamKey = key;
        simRes = simulatePidResponse(kp, ki, kd, target);
        elapsed = reduced.matches ? HORIZON_S * 0.5 : 0;
      }
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
      if (!reduced.matches) elapsed = (elapsed + safeDt) % (HORIZON_S + 0.8);
      const tNow = Math.min(HORIZON_S, elapsed);
      const idx = Math.min(simRes.samples.length - 1, Math.round((tNow / HORIZON_S) * (simRes.samples.length - 1)));
      const sample = simRes.samples[idx];

      setpointGroup.position.set(posToX(target), 0, 0);
      actuatorGroup.position.set(posToX(sample.y), 0, 0);
      sensorHead.position.x = posToX(sample.y);
      const effortScale = Math.min(1.35, 0.75 + Math.abs(sample.u) * 0.06);
      effortCollar.scale.set(1, effortScale, effortScale);

      const damping = sim[b.damping];
      const overshootPct = sim[b.overshootPct];
      const steadyError = sim[b.steadyError];
      const settlingS = sim[b.settlingS];
      plot(simRes, target, tNow, sample.y, damping, overshootPct, settlingS, dark);

      snapshot = {
        kind: "feedback",
        kp, ki, kd, target,
        t: tNow,
        position: sample.y,
        damping,
        overshootPct,
        steadyError,
        settlingS,
        simulatedOvershootPct: Number(simRes.overshootPct.toFixed(1)),
      };
      stage.render(safeDt);
    },
  };
}
