#!/usr/bin/env node
// Standalone HTML Studio builder for "tesla-roadster-thrusters" (3D Physical CAD Studio).
//
//   node build.mjs [--out <page.html>]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../src/studio/director.mjs";
import { VARIANTS } from "./model.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "../..");
const { buildSync } = createRequire(new URL("../../package.json", import.meta.url))("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "tesla-roadster-thrusters.html");

const voicePath = join(HERE, "voice.json");
const VOICE = existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8");

const bundleRes = buildSync({
  entryPoints: [join(HERE, "scene.mjs")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  nodePaths: [join(REPO_ROOT, "node_modules")],
});
const engineBundle = bundleRes.outputFiles[0].text;

const ALL_PARTS = ["test_track", "chassis_body", "suction_skirt", "suction_fans", "copv_tanks", "cold_thrusters"];

const STEPS = [
  {
    step: 0,
    tab: "Overview",
    title: "Suction downforce and cold-gas thrusters in one chassis",
    narration:
      "How did the Tesla Roadster prototype cling upside down at zero miles per hour and hop into mid-air? Inside the cutaway body sit two aerospace systems: twin electric suction fans that pull a vacuum under a sealed skirt, and high-pressure SpaceX cold-gas thrusters fed by composite tanks.",
    camera: { preset: "hero", zoom: 0.8 },
    focus: null,
    reveal: ALL_PARTS,
    sim: {},
    callouts: [
      { target: "suction_skirt", label: "Sealed underbody vacuum skirt", place: "top" },
      { target: "copv_tanks", label: "SpaceX COPV gas tanks", place: "bottom" },
    ],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Ground seal",
    title: "A flexible perimeter skirt traps low-pressure air",
    narration:
      "Ordinary wings need high speed to make downforce, so they fail at a standstill. Here, a flexible perimeter skirt drops close to the track, enclosing the underbody floorpan so electric fans can pump out air and create a pressure drop below ambient atmosphere.",
    camera: { preset: "ceiling_suction", zoom: 1.14 },
    focus: ["suction_skirt", "test_track"],
    accents: { suction_skirt: "cobalt", test_track: "cobalt" },
    reveal: ["test_track", "chassis_body", "suction_skirt"],
    sim: {},
    callouts: [
      { target: "suction_skirt", label: "F = ΔP × skirt area", place: "top" },
      { target: "test_track", label: "Inverted steel test deck", place: "left" },
    ],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Suction fans",
    title: "Twin electric fans sustain vacuum at zero speed",
    narration:
      "Mounted right above the rear plenum sit twin vertical-axis electric suction impellers that continuously evacuate air from the underbody chamber and vent it out the upper deck. As long as steady fan flow balances skirt leakage at a high enough pressure drop, static suction exceeds the car's weight and pins all four tires upside down.",
    camera: { preset: "fan_bay", zoom: 1.32 },
    focus: ["suction_fans", "suction_skirt"],
    accents: { suction_fans: "teal", suction_skirt: "cobalt" },
    reveal: ["test_track", "chassis_body", "suction_skirt", "suction_fans"],
    sim: {},
    callouts: [
      { target: "suction_fans", label: "Twin vertical suction impellers", place: "bottom" },
      { target: "suction_skirt", label: "Negative-pressure plenum", place: "top" },
    ],
    tryOut: null,
  },
  {
    step: 3,
    tab: "COPV tanks",
    title: "Composite pressure vessels store high-pressure gas",
    narration:
      "Right behind the driver sit aerospace Composite Overwrapped Pressure Vessels—lightweight carbon-wrapped cylinders storing compressed nitrogen gas at extreme pressure. High-pressure stainless manifolds and electric solenoid valves meter that stored gas cleanly to the four outboard rocker hop nozzles.",
    camera: { preset: "copv_manifold", zoom: 1.32 },
    focus: ["copv_tanks", "cold_thrusters", "chassis_body"],
    accents: { copv_tanks: "orange", cold_thrusters: "ember", chassis_body: "gold" },
    reveal: ALL_PARTS,
    sim: {},
    callouts: [
      { target: "copv_tanks", label: "High-pressure COPV array", place: "bottom" },
      { target: "chassis_body", label: "Cutaway carbon monocoque", place: "right" },
    ],
    tryOut: null,
  },
  {
    step: 4,
    tab: "Cold thrusters",
    title: "Supersonic nitrogen jets lift the car without combustion",
    narration:
      "Unlike burning rocket engines, cold-gas thrusters expand compressed nitrogen through supersonic De Laval nozzles. To hop vertically off the deck, four outboard downward nozzles must beat both gravity and any downward suction—and at roughly sixty-eight seconds specific impulse, full hop thrust empties the modeled tanks in about one-and-a-half seconds.",
    camera: { preset: "thruster_overview", zoom: 0.84 },
    focus: ["cold_thrusters", "copv_tanks"],
    accents: { cold_thrusters: "ember", copv_tanks: "orange" },
    reveal: ALL_PARTS,
    sim: {},
    callouts: [
      { target: "cold_thrusters", label: "Outboard N2 De Laval hop nozzles", place: "bottom" },
      { target: "copv_tanks", label: "Finite ~1.5 s full-thrust supply", place: "top" },
    ],
    tryOut: null,
  },
  {
    step: 5,
    tab: "Break & hop",
    title: "Break the ceiling seal or fire the Rocket hop",
    narration:
      "Test both physical limits live. In Inverted Ceiling mode, open Tune and widen Skirt gap to six millimeters to watch underbody vacuum collapse and gravity drop the car to the lower deck—or switch to Rocket Thruster Hop below to shut off suction and lift airborne on cold-gas jets.",
    camera: { preset: "compare", zoom: 0.72 },
    focus: null,
    reveal: ALL_PARTS,
    sim: {},
    callouts: [
      { target: "suction_skirt", label: "Widen gap to 6 mm to drop", place: "top" },
      { target: "cold_thrusters", label: "Cold-gas De Laval nozzles", place: "bottom" },
    ],
    tryOut: {
      prompt:
        "Switch to Rocket Thruster Hop below — watch suction shut off, the Roadster flip upright, and over 24 kN of cold-gas thrust lift it airborne.",
      checkSrc: "(sim) => !sim.isInverted && sim.thrusterPct >= 95 && sim.hopHeightM > 0.35",
      successText:
        "Verified! With suction off and at least 1.4 g of cold-gas nitrogen thrust (>24 kN), net upward acceleration lifts the Roadster cleanly off the deck during its finite ~1.5 s burst.",
    },
  },
];

const html = studioPage({
  title: "How Tesla Roadster Sticks Upside Down & Hops",
  about: "Suction fan & cold-gas thrusters · 3D CAD",
  hint: "Drag to orbit · Scroll to zoom",
  sceneId: "tesla-roadster-thrusters",
  themeDefault: "light",
  variants: [
    {
      name: "ceiling",
      label: VARIANTS.ceiling.label,
      defaults: VARIANTS.ceiling.defaults,
    },
    {
      name: "rocket",
      label: VARIANTS.rocket.label,
      defaults: VARIANTS.rocket.defaults,
    },
  ],
  controls: [
    { id: "skirtGapMm", label: "Skirt gap", min: 2, max: 25, step: 0.5, unit: " mm" },
    { id: "fanPowerPct", label: "Suction fan", min: 0, max: 100, step: 1, unit: "%" },
    { id: "thrusterPct", label: "Cold thrusters", min: 0, max: 100, step: 1, unit: "%" },
  ],
  telemetry: [
    { id: "suctionG", label: "Suction", formatSrc: "(s) => `${s.suctionG.toFixed(2)} g`" },
    { id: "deltaPKpa", label: "ΔP", formatSrc: "(s) => `${s.deltaPKpa.toFixed(1)} kPa`" },
    { id: "thrusterKn", label: "Thrust", formatSrc: "(s) => `${s.thrusterKn.toFixed(1)} kN`" },
    { id: "burnTimeS", label: "Burn", formatSrc: "(s) => s.burnTimeS === 0 ? 'Standby' : `${s.burnTimeS.toFixed(1)} s`" },
  ],
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
