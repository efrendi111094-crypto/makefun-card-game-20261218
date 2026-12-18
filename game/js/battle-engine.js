// Emberfall Duels — battle rules: decks, mana, combat, keywords and fatigue.
import { CARDS, SAPLING, cardById, cardsOfSuit, suitBeats } from "./cards-data.js";

let uid = 1;
export function makeRng(seed) {
  let s = (seed >>> 0) || 123456789;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// A 24-card duelling deck: mostly your suit, splashing the suit it beats and one neutral pair.
export function buildDeck(suit, rng, unlocked = []) {
  const main = cardsOfSuit(suit);
  const splashSuit = { ember: "grove", grove: "storm", storm: "tide", tide: "ember" }[suit];
  const splash = cardsOfSuit(splashSuit).filter((c) => c.cost <= 4);
  const picks = [];
  for (const c of main) picks.push(c.id, c.id);
  picks.length = 18;
  for (const c of shuffled(splash, rng).slice(0, 3)) picks.push(c.id, c.id);
  for (const id of unlocked.slice(-2)) if (cardById(id)) picks.push(id);
  return shuffled(picks.slice(0, 24), rng);
}
export function instance(cardId) {
  const base = cardId === SAPLING.id ? SAPLING : cardById(cardId);
  return {
    uid: uid++, cardId, suit: base.suit, name: base.name, cost: base.cost,
    atk: base.atk, hp: base.hp, maxHp: base.hp, kind: base.kind,
    ability: base.ability, amount: base.amount, icon: base.icon,
    rarity: base.rarity, text: base.text,
    ready: false, frozen: false, venomed: false, bonusAtk: 0, justPlayed: false,
  };
}
export function newHero(name, face, suit, life) {
  return {
    name, face, suit, life, maxLife: life, armor: 0, mana: 0, manaMax: 0,
    deck: [], hand: [], board: [], fatigue: 0, powerUsed: false,
  };
}
export function newBattle({ champion, rival, playerDeck, rivalDeck, rng }) {
  const player = newHero(champion.name, champion.face, champion.suit, 30);
  const foe = newHero(rival.name, rival.face, rival.suit, rival.life);
  player.deck = playerDeck.map(instance);
  foe.deck = rivalDeck.map(instance);
  const state = {
    player, foe, rival, champion, rng, turn: 1, active: "player",
    over: null, log: [], stats: { played: 0, damage: 0, kills: 0, turns: 1 },
    intent: null,
  };
  drawCards(state, player, 4);
  drawCards(state, foe, 4);
  startTurn(state, player);
  return state;
}
export function say(state, text, tone = "") {
  state.log.push({ text, tone });
  if (state.log.length > 40) state.log.shift();
}
export function drawCards(state, hero, n) {
  for (let i = 0; i < n; i++) {
    if (hero.deck.length === 0) {
      hero.fatigue += 1;
      hurtHero(state, hero, hero.fatigue, "fatigue");
      say(state, `${hero.name} is out of cards — fatigue burns for ${hero.fatigue}!`, "bad");
      continue;
    }
    if (hero.hand.length >= 8) { hero.deck.pop(); continue; }
    hero.hand.push(hero.deck.pop());
  }
}
export function startTurn(state, hero) {
  hero.manaMax = Math.min(10, hero.manaMax + 1);
  hero.mana = hero.manaMax;
  hero.powerUsed = false;
  for (const c of hero.board) {
    c.bonusAtk = 0;
    if (c.venomed) damageCreature(state, hero, c, 2, "venom");
    c.ready = !c.frozen;
    if (c.frozen) { c.frozen = false; say(state, `${c.name} thaws out, having skipped its attack.`); }
    c.justPlayed = false;
  }
  cleanup(state);
}
export function hurtHero(state, hero, amount, source = "") {
  if (amount <= 0 || state.over) return 0;
  const soaked = Math.min(hero.armor, amount);
  hero.armor -= soaked;
  const through = amount - soaked;
  hero.life -= through;
  if (hero === state.foe) state.stats.damage += through;
  if (hero.life <= 0) state.over = hero === state.foe ? "win" : "loss";
  return through;
}
export function damageCreature(state, owner, creature, amount, source = "") {
  creature.hp -= amount;
  if (source === "venom" && amount > 0) say(state, `☠ Venom ticks on ${creature.name} for ${amount}.`);
  if (creature.hp <= 0 && owner === state.foe) state.stats.kills += 1;
  return creature.hp <= 0;
}
export function cleanup(state) {
  for (const hero of [state.player, state.foe]) {
    const dead = hero.board.filter((c) => c.hp <= 0);
    for (const c of dead) say(state, `${c.icon} ${c.name} is destroyed.`, hero === state.foe ? "good" : "bad");
    hero.board = hero.board.filter((c) => c.hp > 0);
  }
}
export const guardsOf = (hero) => hero.board.filter((c) => c.ability === "guard" && c.hp > 0);
export function legalTargets(state, attackerHero) {
  const defender = attackerHero === state.player ? state.foe : state.player;
  const guards = guardsOf(defender);
  if (guards.length) return { creatures: guards, hero: false };
  return { creatures: defender.board.filter((c) => c.hp > 0), hero: true };
}
// Combat: attacker and defender creature trade damage; winning suit adds +1.
export function attackCreature(state, atkHero, attacker, defHero, defender) {
  const bonus = suitBeats(attacker.suit, defender.suit) ? 1 : 0;
  const dealt = attacker.atk + attacker.bonusAtk + bonus;
  const back = defender.atk + defender.bonusAtk + (suitBeats(defender.suit, attacker.suit) ? 1 : 0);
  attacker.ready = false;
  damageCreature(state, defHero, defender, dealt);
  damageCreature(state, atkHero, attacker, back);
  if (defender.ability === "thorns") damageCreature(state, atkHero, attacker, defender.amount);
  if (attacker.ability === "venom" && defender.hp > 0) defender.venomed = true;
  if (defender.ability === "venom" && attacker.hp > 0) attacker.venomed = true;
  if (attacker.ability === "siphon") healHero(state, atkHero, dealt);
  say(state, `${attacker.icon} ${attacker.name} hits ${defender.name} for ${dealt}${bonus ? " (suit advantage!)" : ""}, takes ${back} back.`,
    atkHero === state.player ? "good" : "bad");
  cleanup(state);
  return { dealt, back };
}
export function attackHero(state, atkHero, attacker, defHero) {
  const bonus = suitBeats(attacker.suit, defHero.suit) ? 1 : 0;
  const dealt = attacker.atk + attacker.bonusAtk + bonus;
  attacker.ready = false;
  hurtHero(state, defHero, dealt, "attack");
  if (attacker.ability === "siphon") healHero(state, atkHero, dealt);
  say(state, `${attacker.icon} ${attacker.name} strikes ${defHero.name} for ${dealt}${bonus ? " (suit advantage!)" : ""}!`,
    atkHero === state.player ? "good" : "bad");
  return { dealt };
}
export function healHero(state, hero, amount) {
  const before = hero.life;
  hero.life = Math.min(hero.maxLife, hero.life + amount);
  return hero.life - before;
}
// Playing a card. target: {creature, owner} | {hero} | null. Returns an effect summary for FX.
export function playCard(state, hero, card, target = null) {
  const foe = hero === state.player ? state.foe : state.player;
  hero.mana -= card.cost;
  hero.hand = hero.hand.filter((c) => c.uid !== card.uid);
  if (hero === state.player) state.stats.played += 1;
  const fx = { card, hits: [] };
  say(state, `${hero === state.player ? "You play" : `${hero.name} plays`} ${card.icon} ${card.name} (${card.cost} mana).`);
  if (card.kind === "creature") {
    card.ready = card.ability === "swift";
    card.justPlayed = true;
    if (hero.board.length < 5) hero.board.push(card);
    switch (card.ability) {
      case "draw": drawCards(state, hero, card.amount); break;
      case "healHero": fx.hits.push({ hero, amount: healHero(state, hero, card.amount), kind: "heal" }); break;
      case "shield": hero.armor += card.amount; fx.hits.push({ hero, amount: card.amount, kind: "info", label: `+${card.amount} armor` }); break;
      case "rallyAll": for (const c of hero.board) if (c !== card) { c.atk += card.amount; c.hp += card.amount; c.maxHp += card.amount; } break;
      case "blastAll":
        for (const c of [...foe.board]) { damageCreature(state, foe, c, card.amount); fx.hits.push({ creature: c, amount: card.amount, kind: "hurt" }); }
        break;
      case "freezeAll": for (const c of foe.board) c.frozen = true; say(state, "❄ Every enemy creature is frozen!"); break;
      case "blastRandom": {
        const pool = [...foe.board.map((c) => ({ creature: c })), { hero: foe }];
        const pick = pool[Math.floor(state.rng() * pool.length)];
        if (pick.creature) { damageCreature(state, foe, pick.creature, card.amount); fx.hits.push({ creature: pick.creature, amount: card.amount, kind: "hurt" }); }
        else { hurtHero(state, foe, card.amount, "spell"); fx.hits.push({ hero: foe, amount: card.amount, kind: "hurt" }); }
        break;
      }
    }
  } else {
    switch (card.ability) {
      case "blast":
        if (target && target.creature) { damageCreature(state, target.owner, target.creature, card.amount); fx.hits.push({ creature: target.creature, amount: card.amount, kind: "hurt" }); }
        else { hurtHero(state, foe, card.amount, "spell"); fx.hits.push({ hero: foe, amount: card.amount, kind: "hurt" }); }
        break;
      case "freeze":
        if (target && target.creature) { target.creature.frozen = true; target.creature.ready = false; fx.hits.push({ creature: target.creature, amount: 0, kind: "info", label: "FROZEN" }); }
        break;
      case "blastAll":
        for (const c of [...foe.board]) { damageCreature(state, foe, c, card.amount); fx.hits.push({ creature: c, amount: card.amount, kind: "hurt" }); }
        break;
      case "heal": fx.hits.push({ hero, amount: healHero(state, hero, card.amount), kind: "heal" }); break;
      case "shield": hero.armor += card.amount; fx.hits.push({ hero, amount: card.amount, kind: "info", label: `+${card.amount} armor` }); break;
      case "rally": for (const c of hero.board) c.bonusAtk += card.amount; fx.hits.push({ hero, amount: card.amount, kind: "info", label: `+${card.amount} attack!` }); break;
      case "draw": drawCards(state, hero, card.amount); break;
      case "summon":
        for (let i = 0; i < card.amount && hero.board.length < 5; i++) {
          const sap = instance(SAPLING.id); sap.justPlayed = true; hero.board.push(sap);
        }
        break;
    }
  }
  cleanup(state);
  return fx;
}
export function needsTarget(card) {
  return card.kind === "spell" && (card.ability === "blast" || card.ability === "freeze");
}
export function canPlay(state, hero, card) {
  if (card.cost > hero.mana) return false;
  if (card.kind === "creature" && hero.board.length >= 5) return false;
  if (card.ability === "freeze" && (hero === state.player ? state.foe : state.player).board.length === 0) return false;
  return true;
}
export function useHeroPower(state, hero, target = null) {
  const foe = hero === state.player ? state.foe : state.player;
  hero.mana -= 2; hero.powerUsed = true;
  const fx = { hits: [] };
  switch (state.champion.power) {
    case "ping":
      if (target && target.creature) { damageCreature(state, target.owner, target.creature, 1); fx.hits.push({ creature: target.creature, amount: 1, kind: "hurt" }); }
      else { hurtHero(state, foe, 1, "power"); fx.hits.push({ hero: foe, amount: 1, kind: "hurt" }); }
      break;
    case "mend": fx.hits.push({ hero, amount: healHero(state, hero, 3), kind: "heal" }); break;
    case "sprout": if (hero.board.length < 5) { const s = instance(SAPLING.id); s.justPlayed = true; hero.board.push(s); } break;
    case "gust": for (const c of hero.board) c.bonusAtk += 1; fx.hits.push({ hero, amount: 1, kind: "info", label: "+1 attack!" }); break;
  }
  say(state, `${hero.name} uses ${state.champion.powerName}.`);
  cleanup(state);
  return fx;
}
export { CARDS };
