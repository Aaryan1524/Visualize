import test from "node:test";
import assert from "node:assert/strict";
import puppeteer from "puppeteer-core";
import { launch } from "./browser.mjs";

test("CI only forces SwiftShader for WebGL consumers", async t => {
  t.mock.method(puppeteer, "launch", async ({args}) => args);
  const saved = process.env.CI;
  process.env.CI = "true";
  try {
    const svg = await launch();
    assert.deepEqual(svg, ["--allow-file-access-from-files", "--font-render-hinting=none"]);
    const webgl = await launch({webgl:true});
    assert.ok(webgl.includes("--use-angle=swiftshader"));
    assert.ok(webgl.includes("--enable-unsafe-swiftshader"));
  } finally {
    if (saved === undefined) delete process.env.CI;
    else process.env.CI = saved;
  }
});
