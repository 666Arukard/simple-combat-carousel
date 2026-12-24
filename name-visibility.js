export const NAME_SCOPE = "rpg-suite-combat-carousel";
export function isNPC(combatant) {
  return combatant?.actor?.type === "npc" || (combatant?.isNPC === true && combatant?.actor?.type !== "character");
}
export function nameIsHidden(combatant, hideByDefault) {
  if (!isNPC(combatant)) return false;
  const revealed = combatant.getFlag?.(NAME_SCOPE, "nameRevealed") ?? combatant.flags?.[NAME_SCOPE]?.nameRevealed;
  return typeof revealed === "boolean" ? !revealed : Boolean(hideByDefault);
}
export function combatantDisplayName(combatant, user, hideByDefault, unknown) {
  return !user.isGM && nameIsHidden(combatant, hideByDefault) ? unknown : combatant?.name ?? unknown;
}

// Render hook is synchronous: scrub labels before the browser paints the tracker.
// This changes presentation only; document names and canvas/chat names are untouched.
export function maskTrackerNames(application, html, game, translate) {
  if (game.user.isGM) return;
  const root = html?.querySelectorAll ? html : html?.[0];
  const combat = application.viewed ?? game.combat;
  if (!root || !combat?.combatants) return;
  const defaultHidden = game.settings.get(NAME_SCOPE, "hideNPCNames");
  const unknown = translate("UnknownCreature");
  for (const row of root.querySelectorAll("[data-combatant-id], [data-entry-id]")) {
    const c = combat.combatants.get(row.dataset.combatantId ?? row.dataset.entryId);
    if (!nameIsHidden(c, defaultHidden)) continue;
    const names = [...new Set([c.name, c.token?.name, c.actor?.name].filter(Boolean))].sort((a,b) => b.length-a.length);
    const redact = text => names.reduce((s, name) => s.split(name).join(unknown), text);
    function scrub(node) {
      if (node.nodeType === 3) { node.textContent = redact(node.textContent); return; }
      for (const attribute of ["title", "aria-label", "alt", "data-tooltip", "data-name"]) {
        const value = node.getAttribute?.(attribute);
        if (value) node.setAttribute(attribute, redact(value));
      }
      for (const child of node.childNodes ?? []) scrub(child);
    }
    scrub(row);
  }
}
