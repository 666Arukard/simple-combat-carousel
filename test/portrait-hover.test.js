import { test } from "node:test";
import assert from "node:assert/strict";
import { createPortraitHover } from "../portrait-hover.js";

function fixture() {
  const calls = [];
  const token = { isVisible: true, _onHoverIn: (e, options) => calls.push(["in", e, options]),
    _onHoverOut: e => calls.push(["out", e]) };
  const c = { token: { parent: { id: "scene" }, object: token } };
  const game = { user: { isGM: false }, combat: { id: "combat", combatants: new Map([["a", c]]) } };
  const canvas = { ready: true, scene: { id: "scene" } };
  return { calls, token, c, game, canvas, hover: createPortraitHover(() => game, () => canvas) };
}

test("Porträt-Hover nutzt native Token-Hervorhebung und räumt beim Verlassen/Neuzeichnen auf", () => {
  const f = fixture(), event = { type: "mouseenter" };
  assert.equal(f.hover.enter("combat", "a", event), true);
  assert.deepEqual(f.calls[0], ["in", event, { hoverOutOthers: true }]);
  f.hover.clear(); f.hover.clear();
  assert.deepEqual(f.calls.map(c => c[0]), ["in", "out"]);
  f.token.hover = true;
  assert.equal(f.hover.enter("combat", "a", event), false);
  f.hover.clear(); assert.equal(f.calls.length, 2);
});

test("Hover verrät Spielern keine versteckten, unsichtbaren oder szenenfremden Tokens", () => {
  for (const change of [f => f.c.hidden = true, f => f.c.visible = false,
    f => f.c.token.hidden = true, f => f.token.isVisible = false,
    f => f.c.token.parent.id = "other", f => f.canvas.ready = false,
    f => f.game.combat.id = "other", f => f.game.combat.combatants.clear(),
    f => f.token.destroyed = true]) {
    const f = fixture(); change(f);
    assert.equal(f.hover.enter("combat", "a", {}), false);
    assert.deepEqual(f.calls, []);
  }
  const f = fixture(); f.game.user.isGM = true; f.c.hidden = true; f.token.isVisible = false;
  assert.equal(f.hover.enter("combat", "a", {}), true);
  f.hover.clear(); assert.equal(f.calls.length, 2);
});
