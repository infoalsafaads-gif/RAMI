"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../experience.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "../corporate.css"), "utf8");
const start = source.indexOf("// Independent splash failsafe");
assert.ok(start >= 0);
function setup(present = true) {
  const handlers = {}, windowHandlers = {};
  const intro = { hidden: false, addEventListener: (name, fn) => { handlers[name] = fn; } };
  let timer;
  vm.runInNewContext(source.slice(start), {
    document: { querySelector: () => present ? intro : null },
    window: { addEventListener: (name, fn) => { windowHandlers[name] = fn; } },
    setTimeout: (fn, delay) => { timer = { fn, delay }; }
  });
  return { intro, handlers, windowHandlers, timer };
}
test("splash dismisses even when no animation event fires", () => {
  const h = setup();
  assert.equal(h.timer.delay, 3100);
  assert.equal(h.intro.hidden, false);
  h.timer.fn();
  assert.equal(h.intro.hidden, true);
});
test("only the outer splash animation ends the splash early", () => {
  const h = setup();
  h.handlers.animationend({ target: {} });
  assert.equal(h.intro.hidden, false);
  h.handlers.animationend({ target: h.intro });
  assert.equal(h.intro.hidden, true);
});
test("restoring a cached page cannot reopen the splash", () => {
  const h = setup();
  h.windowHandlers.pageshow({ persisted: true });
  assert.equal(h.intro.hidden, true);
});
test("no splash on secondary pages and reduced motion has a CSS fallback", () => {
  assert.equal(setup(false).timer, undefined);
  assert.match(css, /jg-intro-static 3s step-end both!important/);
  assert.match(css, /\.jg-intro\[hidden\]\{display:none!important\}/);
});
