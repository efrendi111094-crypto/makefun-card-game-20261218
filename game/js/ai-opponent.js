// Emberfall Duels — the rival brain: a readable intent, then honest counter-play.
import { attackCreature, attackHero, canPlay, guardsOf, legalTargets, needsTarget, playCard, say } from "./battle-engine.js";
import { suitBeats } from "./cards-data.js";

const boardPower = (hero) => hero.board.reduce((sum, c) => sum + c.atk + c.hp, 0);

// What the rival will do next turn, shown to the player before it happens.
export function planIntent(state) {
  const foe = state.foe, player = state.player;
  const nextMana = Math.min(10, foe.manaMax + 1);
  let budget = nextMana, plays = 0;
  const hand = [...foe.hand].sort((a, b) => b.cost - a.cost);
  for (const card of hand) {
    if (card.cost <= budget && (card.kind !== "creature" || foe.board.length + plays < 5)) {
      budget -= card.cost; plays += 1;
    }
  }
  const readyAtk = foe.board.filter((c) => !c.frozen).reduce((s, c) => s + c.atk, 0);
  const guards = guardsOf(player).length;
  let attackLine;
  if (readyAtk === 0) attackLine = "holds its creatures back";
  else if (guards > 0) attackLine = `must chew through your Guard (${readyAtk} attack ready)`;
  else if (readyAtk >= player.life + player.armor) attackLine = `⚠ has LETHAL: ${readyAtk} attack aimed at your hero`;
  else attackLine = `attacks with ${readyAtk} power — your hero is exposed`;
  const playLine = plays === 0 ? "plays no cards" : `plays ${plays} card${plays > 1 ? "s" : ""} (${nextMana} mana)`;
  return { plays, readyAtk, text: `👁 ${foe.name} next turn: <b>${playLine}</b> · <b>${attackLine}</b>` };
}

function scorePlay(state, card) {
  const foe = state.foe, player = state.player;
  let score = card.cost * 2 + (card.kind === "creature" ? card.atk + card.hp : 0);
  if (card.ability === "guard" && player.board.some((c) => c.ready || c.atk >= 4)) score += 6;
  if (card.ability === "blastAll") score += player.board.length * 4;
  if (card.ability === "heal" || card.ability === "healHero") score += foe.life < 14 ? 9 : -4;
  if (card.ability === "draw") score += 4;
  if (card.ability === "swift" && guardsOf(player).length === 0) score += 4;
  if (card.ability === "freeze") score += Math.max(0, ...player.board.map((c) => c.atk)) >= 4 ? 7 : 1;
  if (card.ability === "blast") score += 5;
  if (state.rival.skill === 1) score += state.rng() * 7; // novices misplay, on purpose
  if (state.rival.skill === 2) score += state.rng() * 3;
  return score;
}
function pickSpellTarget(state, card) {
  const player = state.player, foe = state.foe;
  const sorted = [...player.board].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp));
  if (card.ability === "freeze") {
    const threat = sorted.find((c) => c.atk >= 3) || sorted[0];
    return threat ? { creature: threat, owner: player } : null;
  }
  if (card.ability === "blast") {
    if (card.amount >= player.life + player.armor) return { hero: player };
    const kill = sorted.find((c) => c.hp <= card.amount && c.atk >= 3);
    if (kill) return { creature: kill, owner: player };
    if (foe.board.length === 0 && player.board.length === 0) return { hero: player };
    return sorted[0] ? { creature: sorted[0], owner: player } : { hero: player };
  }
  return null;
}
// One AI action per call so the UI can animate each beat. Returns a summary or null when done.
export function aiStep(state) {
  const foe = state.foe, player = state.player;
  if (state.over) return null;
  // 1) Play the best affordable card while mana lasts (creatures before burn, usually).
  const playable = foe.hand.filter((c) => canPlay(state, foe, c));
  if (playable.length) {
    playable.sort((a, b) => scorePlay(state, b) - scorePlay(state, a));
    const card = playable[0];
    const target = needsTarget(card) ? pickSpellTarget(state, card) : null;
    if (!needsTarget(card) || target) {
      const fx = playCard(state, foe, card, target);
      return { type: "play", card, fx };
    }
  }
  // 2) Attack with each ready creature: trade up, respect Guard, take lethal.
  const attacker = foe.board.find((c) => c.ready && c.atk + c.bonusAtk > 0);
  if (attacker) {
    const { creatures, hero } = legalTargets(state, foe);
    const totalReady = foe.board.filter((c) => c.ready).reduce((s, c) => s + c.atk + c.bonusAtk, 0);
    if (hero && totalReady >= player.life + player.armor) {
      const r = attackHero(state, foe, attacker, player);
      return { type: "attack-hero", attacker, ...r };
    }
    const goodTrade = creatures
      .filter((d) => attacker.atk + attacker.bonusAtk + (suitBeats(attacker.suit, d.suit) ? 1 : 0) >= d.hp
        && (d.atk >= 3 || d.ability === "guard" || attacker.hp > d.atk))
      .sort((a, b) => b.atk - a.atk)[0];
    if (goodTrade) {
      const r = attackCreature(state, foe, attacker, player, goodTrade);
      return { type: "attack-creature", attacker, defender: goodTrade, ...r };
    }
    if (hero && (state.rival.skill >= 2 || boardPower(foe) >= boardPower(player))) {
      const r = attackHero(state, foe, attacker, player);
      return { type: "attack-hero", attacker, ...r };
    }
    if (creatures.length) {
      const target = [...creatures].sort((a, b) => b.atk - a.atk)[0];
      const r = attackCreature(state, foe, attacker, player, target);
      return { type: "attack-creature", attacker, defender: target, ...r };
    }
    attacker.ready = false;
    return { type: "hold", attacker };
  }
  return null;
}
export function aiAnnounce(state) {
  say(state, `— ${state.foe.name}'s turn —`);
}
