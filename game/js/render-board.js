// Emberfall Duels — DOM rendering: card faces, heroes, boards, hands and the log.
import { SUITS } from "./cards-data.js";

export const $ = (sel) => document.querySelector(sel);
const RARITY_PIPS = { common: "◆", rare: "◆◆", epic: "◆◆◆", legend: "◆◆◆◆" };

export function cardElement(card, opts = {}) {
  const el = document.createElement("div");
  el.className = `card suit-${card.suit} rarity-${card.rarity}`;
  el.dataset.uid = card.uid ?? "";
  const atk = card.atk + (card.bonusAtk || 0);
  el.innerHTML = `
    <div class="cost-gem">${card.cost}</div>
    <div class="suit-mark" title="${SUITS[card.suit].label}">${SUITS[card.suit].mark}</div>
    <div class="card-art">${card.icon}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-kind">${SUITS[card.suit].label} ${card.kind}${card.rarity !== "common" ? " · " + card.rarity : ""}</div>
    <div class="card-text">${card.text}</div>
    <div class="rarity-pip">${RARITY_PIPS[card.rarity] || "◆"}</div>
    ${card.kind === "creature" ? `
      <div class="stat-orb atk-orb" title="Attack">${atk}</div>
      <div class="stat-orb hp-orb ${card.hp < card.maxHp ? "wounded" : ""}" title="Health">${card.hp}</div>` : ""}`;
  if (opts.keyHint) {
    const k = document.createElement("div");
    k.className = "key-hint"; k.textContent = opts.keyHint;
    el.appendChild(k);
  }
  return el;
}
export function renderHero(prefix, hero, sub) {
  $(`#${prefix}-portrait`).textContent = hero.face;
  $(`#${prefix}-name`).textContent = hero.name;
  $(`#${prefix}-sub`).textContent = sub;
  const pct = Math.max(0, Math.min(100, (hero.life / hero.maxLife) * 100));
  $(`#${prefix}-life-fill`).style.width = `${pct}%`;
  $(`#${prefix}-life-text`).textContent = `❤ ${Math.max(0, hero.life)} / ${hero.maxLife}${hero.armor ? ` · 🛡 ${hero.armor}` : ""}`;
  $(`#${prefix}-stats`).innerHTML = `
    <div class="stat-chip mana">${hero.mana}/${hero.manaMax}<small>MANA</small></div>
    <div class="stat-chip">${hero.deck.length}<small>DECK</small></div>
    <div class="stat-chip">${hero.hand.length}<small>HAND</small></div>`;
}
export function renderBoard(el, hero, decorate) {
  el.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const creature = hero.board[i];
    if (!creature) {
      const slot = document.createElement("div");
      slot.className = "board-slot"; slot.textContent = "✧";
      el.appendChild(slot);
      continue;
    }
    const card = cardElement(creature);
    if (creature.ability === "guard") card.classList.add("guard");
    if (creature.frozen) card.classList.add("frozen");
    if (creature.venomed) card.classList.add("venomed");
    if (creature.justPlayed) card.classList.add("landed");
    if (decorate) decorate(card, creature);
    el.appendChild(card);
  }
}
export function renderPlayerHand(el, hero, decorate) {
  el.innerHTML = "";
  const n = hero.hand.length;
  hero.hand.forEach((card, i) => {
    const elCard = cardElement(card, { keyHint: String(i + 1) });
    const tilt = n > 1 ? (i - (n - 1) / 2) * 3.4 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 5 : 0;
    elCard.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    if (decorate) decorate(elCard, card, i);
    el.appendChild(elCard);
  });
}
export function renderRivalHand(el, hero) {
  el.innerHTML = "";
  for (let i = 0; i < hero.hand.length; i++) {
    const back = document.createElement("div");
    back.className = "card-back"; back.textContent = "▲";
    el.appendChild(back);
  }
}
export function renderLog(el, entries) {
  el.innerHTML = entries.slice(-14).map((e, i, arr) =>
    `<li class="${e.tone} ${i === arr.length - 1 ? "fresh" : ""}">${e.text}</li>`).join("");
}
export function findCreatureEl(boardEl, uid) {
  return boardEl.querySelector(`[data-uid="${uid}"]`);
}
