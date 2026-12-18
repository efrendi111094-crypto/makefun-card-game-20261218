// Emberfall Duels — screen flow, battle interaction, draft, campaign and shot scenes.
import { CARDS, CHAMPIONS, RIVALS, SUITS, cardById } from "./cards-data.js";
import {
  attackCreature, attackHero, buildDeck, canPlay, drawCards, instance, legalTargets,
  makeRng, needsTarget, newBattle, playCard, say, shuffled, startTurn, useHeroPower,
} from "./battle-engine.js";
import { aiAnnounce, aiStep, planIntent } from "./ai-opponent.js";
import { $, cardElement, findCreatureEl, renderBoard, renderHero, renderLog, renderPlayerHand, renderRivalHand } from "./render-board.js";
import { confetti, floatNumber, seedEmbers, setSound, shake, sfx, soundOn } from "./effects-audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || (Date.now() % 100000));
const rng = makeRng(seed);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
let champion = CHAMPIONS[0];
let beaten = store.get("emberfall-beaten", 0);
let unlocked = store.get("emberfall-unlocked", []);
let state = null;
let mode = "campaign";
let rivalIndex = 0;
let selectedCard = null;      // hand card awaiting a target
let selectedAttacker = null;  // board creature awaiting a target
let powerArmed = false;
let busy = false;
let draftPicks = [];
let draftDeck = null;

const screens = ["title", "howto", "draft", "battle", "end"];
function show(name) {
  for (const s of screens) $(`#screen-${s}`).classList.toggle("hidden", s !== name);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- title screen ---------------- */
function renderTitle() {
  const row = $("#champion-row");
  row.innerHTML = "";
  for (const champ of CHAMPIONS) {
    const btn = document.createElement("button");
    btn.className = "champion-btn" + (champ === champion ? ` picked-${champ.suit}` : "");
    btn.innerHTML = `<span class="champ-face">${champ.face}</span>${champ.name.split(" ")[0]}
      <small>${SUITS[champ.suit].mark} ${SUITS[champ.suit].label} · ${champ.powerName}</small>`;
    btn.onclick = () => { champion = champ; sfx.click(); renderTitle(); };
    row.appendChild(btn);
  }
  $("#champion-power").innerHTML =
    `<b>${champion.name}</b> — hero power <b>${champion.powerName}</b>: ${champion.powerText}`;
  const ladder = $("#rival-ladder");
  ladder.innerHTML = RIVALS.map((r, i) => `
    <li class="${i < beaten ? "beaten" : i === beaten ? "next" : "locked"}">
      <span class="rival-face">${r.face}</span>
      <span class="rival-who">${r.name}<small>${SUITS[r.suit].mark} ${r.title} · ❤ ${r.life}</small></span>
      <span class="rival-state">${i < beaten ? "✓ BEATEN" : i === beaten ? "▶ NEXT" : "🔒"}</span>
    </li>`).join("");
  $("#ladder-progress").textContent = beaten >= RIVALS.length
    ? "🏆 Campaign complete — every rival beaten. Rematch anyone in Quick Duel!"
    : `Campaign: ${beaten} of ${RIVALS.length} rivals beaten · ${unlocked.length} bonus cards unlocked`;
  const gallery = $("#title-gallery");
  gallery.innerHTML = "";
  const featured = ["ember-8", "tide-9", "grove-9", "storm-9", "ember-10", "grove-6"];
  featured.forEach((id, i) => {
    const card = cardElement(instance(id));
    card.style.setProperty("--tilt", `${(i - 2.5) * 2.6}deg`);
    gallery.appendChild(card);
  });
}

/* ---------------- draft ---------------- */
function startDraft() {
  mode = "draft"; draftPicks = []; draftDeck = null;
  show("draft"); renderDraft();
}
function draftChoices() {
  const pool = CARDS.filter((c) => !draftPicks.includes(c.id));
  const weighted = [];
  for (const c of pool) weighted.push(c, ...(c.suit === champion.suit ? [c, c] : []));
  const picks = [];
  while (picks.length < 3) {
    const c = weighted[Math.floor(rng() * weighted.length)];
    if (!picks.includes(c)) picks.push(c);
  }
  return picks;
}
function renderDraft() {
  $("#draft-status").textContent = draftPicks.length >= 12
    ? "Your 12-card arena deck is ready — good hunting!"
    : `Pick 1 of 3 — card ${draftPicks.length + 1} of 12 for ${champion.name}`;
  $("#draft-pips").textContent = "◆".repeat(draftPicks.length) + "◇".repeat(12 - draftPicks.length);
  const box = $("#draft-choices");
  box.innerHTML = "";
  if (draftPicks.length < 12) {
    for (const choice of draftChoices()) {
      const el = cardElement(instance(choice.id));
      el.onclick = () => { draftPicks.push(choice.id); sfx.play(); renderDraft(); };
      box.appendChild(el);
    }
  }
  $("#draft-deck-strip").innerHTML = draftPicks.map((id) => {
    const c = cardById(id);
    return `<div class="draft-mini" style="background:${SUITS[c.suit].color}" title="${c.name}"><small>${c.cost}</small>${c.icon}</div>`;
  }).join("");
  $("#btn-draft-duel").classList.toggle("hidden", draftPicks.length < 12);
}

/* ---------------- battle setup ---------------- */
function startBattle(nextMode, nextRivalIndex) {
  mode = nextMode; rivalIndex = nextRivalIndex;
  const rival = RIVALS[rivalIndex];
  const playerDeck = mode === "draft" && draftDeck
    ? shuffled([...draftDeck, ...draftDeck], rng)
    : buildDeck(champion.suit, rng, unlocked);
  const rivalDeck = buildDeck(rival.suit, rng, []);
  state = newBattle({ champion, rival, playerDeck, rivalDeck, rng });
  selectedCard = selectedAttacker = null; powerArmed = false; busy = false;
  say(state, `⚔ ${champion.name} vs ${rival.name}, ${rival.title}.`);
  say(state, `“${rival.taunt}”`);
  state.intent = planIntent(state);
  $("#rail-mode").innerHTML = mode === "campaign"
    ? `<b>Campaign ${rivalIndex + 1} / ${RIVALS.length}</b><br>Beat ${rival.name} to unlock ${cardById(rival.reward).icon} ${cardById(rival.reward).name}.`
    : mode === "draft"
      ? `<b>Arena Draft</b><br>Your 12 drafted cards, doubled. Beat ${rival.name}!`
      : `<b>Quick Duel</b><br>One duel vs ${rival.name}. No stakes, all glory.`;
  show("battle");
  renderBattle("Your turn — play a glowing card, or click a ready creature to attack.");
  sfx.turn();
}
function hint(text) { $("#hint-line").textContent = text; }

function renderBattle(hintText) {
  if (!state) return;
  const { player, foe } = state;
  renderHero("rival", foe, `${SUITS[foe.suit].mark} ${state.rival.title} · skill ${"★".repeat(state.rival.skill)}${"☆".repeat(3 - state.rival.skill)}`);
  renderHero("player", player, `${SUITS[player.suit].mark} ${SUITS[player.suit].label} champion · turn ${state.turn}`);
  renderRivalHand($("#rival-hand"), foe);
  const myTurn = state.active === "player" && !state.over && !busy;
  const targets = (selectedAttacker || (selectedCard && needsTarget(selectedCard)) || powerArmed)
    ? legalTargets(state, player) : null;
  const spellTargeting = selectedCard && needsTarget(selectedCard) || (powerArmed && champion.power === "ping");
  renderBoard($("#rival-board"), foe, (el, creature) => {
    if (targets && (spellTargeting || targets.creatures.includes(creature))) {
      el.classList.add("targetable");
      el.onclick = () => chooseCreatureTarget(creature, foe);
    }
  });
  renderBoard($("#player-board"), player, (el, creature) => {
    if (creature.ready && myTurn) el.classList.add("ready");
    else if (!creature.ready) el.classList.add("spent");
    if (selectedAttacker === creature) el.classList.add("attacker-picked");
    if (spellTargeting && selectedCard && selectedCard.ability === "blast") {
      el.classList.add("targetable");
      el.onclick = () => chooseCreatureTarget(creature, player);
    } else if (myTurn && creature.ready) {
      el.onclick = () => pickAttacker(creature);
    }
  });
  renderPlayerHand($("#player-hand"), player, (el, card) => {
    const playable = myTurn && canPlay(state, player, card);
    el.classList.add(playable ? "playable" : "unplayable");
    if (selectedCard === card) el.classList.add("selected");
    el.onclick = () => pickHandCard(card);
  });
  $("#intent-banner").innerHTML = state.intent ? state.intent.text : "";
  $("#turn-banner").textContent = state.over
    ? (state.over === "win" ? "🏆 Victory!" : "💀 Defeat")
    : state.active === "player" ? `⚔ Your turn · ${state.turn}` : `${foe.face} ${foe.name} is thinking…`;
  const powerBtn = $("#hero-power-btn");
  powerBtn.innerHTML = `${champion.face} ${champion.powerName} · 2 mana<small>${champion.powerText.replace(/^2 mana: /, "")}</small>`;
  powerBtn.disabled = !myTurn || player.powerUsed || player.mana < 2
    || (champion.power === "sprout" && player.board.length >= 5);
  $("#end-turn-btn").disabled = !myTurn;
  const portrait = $("#rival-portrait");
  portrait.classList.toggle("targetable", Boolean(targets && (spellTargeting || targets.hero)));
  portrait.onclick = targets && (spellTargeting || targets.hero) ? () => chooseHeroTarget() : null;
  renderLog($("#battle-log"), state.log);
  if (hintText) hint(hintText);
}
function fxForHits(hits) {
  const layer = $("#fx-layer");
  for (const hit of hits || []) {
    if (hit.creature) {
      const el = findCreatureEl($("#rival-board"), hit.creature.uid)
        || findCreatureEl($("#player-board"), hit.creature.uid);
      floatNumber(layer, el, hit.label || `-${hit.amount}`, hit.kind);
      if (hit.kind === "hurt") shake(el);
    } else if (hit.hero) {
      const el = hit.hero === state.foe ? $("#rival-portrait") : $("#player-portrait");
      const label = hit.label || (hit.kind === "heal" ? `+${hit.amount}` : `-${hit.amount}`);
      floatNumber(layer, el, label, hit.kind);
      if (hit.kind === "hurt") shake(el);
    }
  }
}
function afterAction(hintText) {
  state.intent = planIntent(state);
  renderBattle(hintText);
  if (state.over) setTimeout(showEnd, 900);
}

/* ---------------- player actions ---------------- */
function pickHandCard(card) {
  if (busy || state.active !== "player" || state.over) return;
  if (!canPlay(state, state.player, card)) {
    sfx.error();
    hint(card.cost > state.player.mana
      ? `Not enough mana — ${card.name} costs ${card.cost}, you have ${state.player.mana}.`
      : `Cannot play ${card.name} right now (board full or no target).`);
    return;
  }
  selectedAttacker = null; powerArmed = false;
  if (needsTarget(card)) {
    selectedCard = selectedCard === card ? null : card;
    sfx.click();
    renderBattle(selectedCard
      ? `${card.icon} ${card.name}: click a glowing target (Esc to cancel).`
      : "Pick a card or a ready creature.");
    return;
  }
  selectedCard = null;
  const fx = playCard(state, state.player, card);
  sfx[card.kind === "spell" ? "spell" : "play"]();
  renderBattle();
  fxForHits(fx.hits);
  afterAction(card.kind === "creature" && card.ability === "swift"
    ? `${card.name} lands ready — click it to attack!`
    : "Keep going, or end your turn (Space).");
}
function pickAttacker(creature) {
  if (busy || state.active !== "player" || state.over) return;
  selectedCard = null; powerArmed = false;
  selectedAttacker = selectedAttacker === creature ? null : creature;
  sfx.click();
  const { creatures, hero } = legalTargets(state, state.player);
  renderBattle(selectedAttacker
    ? hero
      ? `${creature.icon} ${creature.name} (${creature.atk + creature.bonusAtk} attack): click an enemy creature or the rival hero.`
      : `🛡 A Guard blocks the way — ${creature.name} must attack ${creatures.map((c) => c.name).join(" or ")}.`
    : "Pick a card or a ready creature.");
}
async function chooseCreatureTarget(creature, owner) {
  if (busy) return;
  if (selectedCard) {
    const card = selectedCard; selectedCard = null;
    const fx = playCard(state, state.player, card, { creature, owner });
    sfx.spell(); renderBattle(); fxForHits(fx.hits);
    afterAction("Spell resolved. Anything else?");
    return;
  }
  if (powerArmed) {
    powerArmed = false;
    const fx = useHeroPower(state, state.player, { creature, owner });
    sfx.spell(); renderBattle(); fxForHits(fx.hits);
    afterAction("Hero power spent.");
    return;
  }
  if (selectedAttacker) {
    const attacker = selectedAttacker; selectedAttacker = null;
    busy = true; renderBattle();
    const atkEl = findCreatureEl($("#player-board"), attacker.uid);
    if (atkEl) { atkEl.style.setProperty("--lunge", "-38px"); atkEl.classList.add("lunging"); }
    sfx.attack();
    await wait(300);
    const result = attackCreature(state, state.player, attacker, state.foe, creature);
    busy = false;
    renderBattle();
    fxForHits([
      { creature, amount: result.dealt, kind: "hurt" },
      { creature: attacker, amount: result.back, kind: "hurt" },
    ]);
    afterAction("Nice trade. Next move?");
  }
}
async function chooseHeroTarget() {
  if (busy) return;
  if (selectedCard) {
    const card = selectedCard; selectedCard = null;
    const fx = playCard(state, state.player, card, { hero: state.foe });
    sfx.spell(); renderBattle(); fxForHits(fx.hits);
    afterAction("Direct hit!");
    return;
  }
  if (powerArmed) {
    powerArmed = false;
    const fx = useHeroPower(state, state.player, { hero: state.foe });
    sfx.spell(); renderBattle(); fxForHits(fx.hits);
    afterAction("Hero power spent.");
    return;
  }
  if (selectedAttacker) {
    const attacker = selectedAttacker; selectedAttacker = null;
    busy = true; renderBattle();
    const atkEl = findCreatureEl($("#player-board"), attacker.uid);
    if (atkEl) { atkEl.style.setProperty("--lunge", "-52px"); atkEl.classList.add("lunging"); }
    sfx.attack();
    await wait(300);
    const result = attackHero(state, state.player, attacker, state.foe);
    busy = false;
    renderBattle();
    fxForHits([{ hero: state.foe, amount: result.dealt, kind: "hurt" }]);
    sfx.hurt();
    afterAction(state.over ? "" : "The rival reels! Press the advantage.");
  }
}
function usePower() {
  if (busy || state.active !== "player" || state.over) return;
  if (champion.power === "ping") {
    powerArmed = !powerArmed; selectedCard = null; selectedAttacker = null;
    sfx.click();
    renderBattle(powerArmed ? "Kindle: click any creature or the rival hero for 1 damage." : "Hero power holstered.");
    return;
  }
  const fx = useHeroPower(state, state.player);
  sfx.heal(); renderBattle(); fxForHits(fx.hits);
  afterAction(`${champion.powerName} done.`);
}
async function endTurn() {
  if (busy || state.active !== "player" || state.over) return;
  selectedCard = selectedAttacker = null; powerArmed = false;
  state.active = "foe"; busy = true;
  say(state, "— You end your turn —");
  aiAnnounce(state);
  startTurn(state, state.foe);
  drawCards(state, state.foe, 1);
  renderBattle(`${state.foe.name} acts on the intent you read…`);
  await wait(650);
  let step;
  while (!state.over && (step = aiStep(state)) !== null) {
    renderBattle();
    if (step.type === "play") {
      sfx[step.card.kind === "spell" ? "spell" : "play"]();
      fxForHits(step.fx.hits);
    } else if (step.type.startsWith("attack")) {
      const el = findCreatureEl($("#rival-board"), step.attacker.uid);
      if (el) { el.style.setProperty("--lunge", "38px"); el.classList.add("lunging"); }
      sfx.attack();
      await wait(280);
      renderBattle();
      if (step.defender) fxForHits([
        { creature: step.defender, amount: step.dealt, kind: "hurt" },
        { creature: step.attacker, amount: step.back, kind: "hurt" },
      ]);
      else { fxForHits([{ hero: state.player, amount: step.dealt, kind: "hurt" }]); sfx.hurt(); }
    }
    await wait(620);
  }
  busy = false;
  if (state.over) { renderBattle(); setTimeout(showEnd, 800); return; }
  state.active = "player";
  state.turn += 1; state.stats.turns = state.turn;
  startTurn(state, state.player);
  drawCards(state, state.player, 1);
  sfx.draw();
  afterAction(`Turn ${state.turn}. Read the new intent, then counter it.`);
}

/* ---------------- end screens ---------------- */
function showEnd() {
  const won = state.over === "win";
  const rival = state.rival;
  const card = $("#end-card");
  card.classList.toggle("defeat", !won);
  $("#end-emblem").textContent = won ? "🏆" : "💀";
  $("#end-title").textContent = won ? "VICTORY!" : "DEFEAT";
  $("#end-line").textContent = won
    ? rival.loseLine
    : `${rival.name} wins this time. “${rival.taunt}” Study the intent banner and strike back.`;
  const s = state.stats;
  $("#end-stats").innerHTML = `
    <div class="stat-chip">${s.turns}<small>TURNS</small></div>
    <div class="stat-chip">${s.played}<small>CARDS PLAYED</small></div>
    <div class="stat-chip">${s.damage}<small>HERO DAMAGE</small></div>
    <div class="stat-chip">${s.kills}<small>CREATURES SLAIN</small></div>`;
  const rewardBox = $("#end-reward");
  rewardBox.innerHTML = "";
  let isNewUnlock = false;
  if (won && mode === "campaign") {
    if (rivalIndex >= beaten) { beaten = rivalIndex + 1; store.set("emberfall-beaten", beaten); }
    if (!unlocked.includes(rival.reward)) {
      unlocked.push(rival.reward); store.set("emberfall-unlocked", unlocked); isNewUnlock = true;
    }
    const reward = cardById(rival.reward);
    rewardBox.appendChild(cardElement(instance(reward.id)));
    const p = document.createElement("p");
    p.innerHTML = isNewUnlock
      ? `<b>New card unlocked!</b><br>${reward.icon} <b>${reward.name}</b> joins your future decks. Campaign: ${beaten} / ${RIVALS.length} rivals beaten.`
      : `<b>Campaign progress:</b> ${beaten} / ${RIVALS.length} rivals beaten. ${reward.name} was already in your collection.`;
    rewardBox.appendChild(p);
  } else if (won) {
    rewardBox.innerHTML = `<p><b>${mode === "draft" ? "Arena champion!" : "Quick Duel won!"}</b><br>Your read of the intent banner was flawless.</p>`;
  } else {
    rewardBox.innerHTML = `<p><b>Tip:</b> Guard and Freeze answer a big intent number; Swift and Rally punish a rival who only plays cards.</p>`;
  }
  const nextBtn = $("#btn-end-next");
  const hasNext = won && mode === "campaign" && rivalIndex + 1 < RIVALS.length;
  nextBtn.classList.toggle("hidden", !hasNext);
  if (hasNext) nextBtn.textContent = `Next rival: ${RIVALS[rivalIndex + 1].face} ${RIVALS[rivalIndex + 1].name} ▸`;
  show("end");
  if (won) { sfx.win(); confetti(card); } else sfx.lose();
}

/* ---------------- shot scenes (real renders for screenshots) ---------------- */
function shotBattle() {
  champion = CHAMPIONS[0];
  startBattle("campaign", 6); // General Pyre, mid-ladder
  const p = state.player, f = state.foe;
  const put = (hero, id, ready, hp) => {
    const c = instance(id); c.ready = ready; if (hp) c.hp = hp; hero.board.push(c); return c;
  };
  p.board = []; f.board = [];
  put(f, "ember-5", false);            // Ash Warden (Guard)
  put(f, "ember-3", true, 3);          // Magma Brute, wounded
  put(f, "storm-1", true);             // Gale Dancer
  const dragon = put(f, "ember-8", false, 5);
  put(p, "ember-6", true);             // Pyre Phoenix ready
  const hound = put(p, "ember-1", true);
  put(p, "grove-2", false);            // Moss Giant guard
  put(p, "ember-11", true);            // Spark Sprite
  p.hand = ["ember-4", "ember-0", "grove-4", "ember-7", "tide-4", "ember-2"].map(instance);
  f.hand = ["ember-9", "storm-3", "ember-1", "grove-5"].map(instance);
  p.life = 24; f.life = 17; f.armor = 3;
  p.mana = 5; p.manaMax = 7; f.mana = 0; f.manaMax = 7;
  state.turn = 7; state.stats = { played: 11, damage: 16, kills: 4, turns: 7 };
  state.log = [
    { text: "⚔ Kaia Emberhand vs General Pyre, Ember warlord.", tone: "" },
    { text: "🐉 Dragon of Cinders scorches your board for 2.", tone: "bad" },
    { text: "🦅 Pyre Phoenix strikes General Pyre for 4!", tone: "good" },
    { text: "🛡️ Ash Warden steps in front — Guard!", tone: "bad" },
    { text: "✨ Spark Sprite siphons 1 life back to you.", tone: "good" },
    { text: "— Turn 7: your move, champion —", tone: "" },
  ];
  selectedAttacker = hound;
  state.intent = { text: "👁 General Pyre next turn: <b>plays 2 cards (8 mana)</b> · <b>attacks with 11 power — your hero is exposed</b>" };
  renderBattle("🐺 Coal Hound picked — 🛡 Guard blocks your hero: trade into Ash Warden, or Flame Lash it first?");
}
function shotEnd(won) {
  champion = CHAMPIONS[0];
  startBattle("campaign", won ? 7 : 5);
  state.stats = { played: 17, damage: won ? 34 : 19, kills: won ? 9 : 5, turns: 11 };
  state.over = won ? "win" : "loss";
  if (won) { beaten = Math.max(beaten, 7); }
  showEnd();
}

/* ---------------- wiring ---------------- */
function init() {
  seedEmbers($("#embers"));
  renderTitle();
  $("#btn-campaign").onclick = () => { sfx.click(); startBattle("campaign", Math.min(beaten, RIVALS.length - 1)); };
  $("#btn-quick").onclick = () => { sfx.click(); startBattle("quick", Math.floor(rng() * RIVALS.length)); };
  $("#btn-draft").onclick = () => { sfx.click(); startDraft(); };
  $("#btn-howto").onclick = () => { sfx.click(); show("howto"); };
  $("#btn-howto-back").onclick = () => { sfx.click(); show("title"); };
  $("#btn-draft-duel").onclick = () => {
    draftDeck = [...draftPicks];
    sfx.click();
    startBattle("draft", Math.floor(rng() * RIVALS.length));
  };
  $("#end-turn-btn").onclick = endTurn;
  $("#hero-power-btn").onclick = usePower;
  $("#btn-concede").onclick = () => {
    if (!state || state.over) return;
    state.over = "loss";
    say(state, "You concede the duel.", "bad");
    renderBattle(); setTimeout(showEnd, 500);
  };
  $("#btn-sound").onclick = (e) => {
    setSound(!soundOn());
    e.target.textContent = soundOn() ? "🔊 Sound on" : "🔇 Sound off";
    if (soundOn()) sfx.click();
  };
  $("#btn-end-next").onclick = () => startBattle("campaign", Math.min(rivalIndex + 1, RIVALS.length - 1));
  $("#btn-end-rematch").onclick = () => startBattle(mode, rivalIndex);
  $("#btn-end-title").onclick = () => { renderTitle(); show("title"); };
  document.addEventListener("keydown", (e) => {
    if ($("#screen-battle").classList.contains("hidden") || !state) return;
    if (e.key === "Escape") {
      selectedCard = selectedAttacker = null; powerArmed = false;
      renderBattle("Selection cancelled.");
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault(); endTurn();
    } else if (e.key.toLowerCase() === "h") {
      usePower();
    } else if (/^[1-8]$/.test(e.key)) {
      const card = state.player.hand[Number(e.key) - 1];
      if (card) pickHandCard(card);
    }
  });
  const shot = params.get("shot");
  if (shot === "battle") shotBattle();
  else if (shot === "win") shotEnd(true);
  else if (shot === "loss") shotEnd(false);
  else if (shot === "draft") { startDraft(); draftPicks = ["ember-6", "ember-4", "grove-2", "ember-1", "tide-4"]; renderDraft(); }
  else show("title");
}
init();
