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

test("mixed legacy runs keep SVG and Unfold in distinct reusable browsers", async t => {
  const { sceneBrowsers } = await import("./browser.mjs");
  const closed = [];
  const create = t.mock.fn(async ({webgl}) => ({webgl, close: async () => closed.push(webgl)}));
  const pool = sceneBrowsers(create);
  const svg = await pool.forScene({});
  const unfold = await pool.forScene({look:"paper"});
  assert.equal(svg.webgl,false);
  assert.equal(unfold.webgl,true);
  assert.equal(await pool.forScene({look:"ink"}),unfold);
  assert.equal(await pool.forScene({}),svg);
  assert.equal(create.mock.callCount(),2);
  await pool.close();
  assert.deepEqual(closed,[false,true]);
});
