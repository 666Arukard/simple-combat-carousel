// Use the token's native hover presentation without controlling or targeting it.
export function createPortraitHover(getGame, getCanvas) {
  let hovered;
  function clear(event) {
    const token = hovered;
    hovered = undefined;
    if (token && !token.destroyed) token._onHoverOut(event, {});
  }
  function enter(combatId, combatantId, event) {
    clear(event);
    const game = getGame(), canvas = getCanvas();
    if (!canvas?.ready || game.combat?.id !== combatId) return false;
    const c = game.combat.combatants.get(combatantId);
    const token = c?.token?.object;
    if (!token || token.destroyed || c.token.parent?.id !== canvas.scene?.id
      || (!game.user.isGM && (c.hidden || c.visible === false || c.token.hidden || !token.isVisible))
      || typeof token._onHoverIn !== "function" || typeof token._onHoverOut !== "function") return false;
    // Do not remove a highlight that was already present from the canvas itself.
    if (token.hover) return false;
    if (token._onHoverIn(event, { hoverOutOthers: true }) === false) return false;
    hovered = token;
    return true;
  }
  return { enter, clear };
}
