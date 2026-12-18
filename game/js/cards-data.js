// Emberfall Duels — the 48-card pool: 4 suits, champions and the rival ladder.
// Card tuple: [name, cost, attack, health, kind, ability, amount, icon, rarity, rules text]
// kind: "creature" stays on the board, "spell" resolves at once. attack/health 0 for spells.
export const SUITS = {
  ember: { label: "Ember", mark: "▲", beats: "grove", color: "#ff7a33" },
  tide: { label: "Tide", mark: "●", beats: "ember", color: "#38b6e8" },
  grove: { label: "Grove", mark: "◆", beats: "storm", color: "#58c96b" },
  storm: { label: "Storm", mark: "✦", beats: "tide", color: "#b07fe8" },
};
export const suitBeats = (a, b) => SUITS[a] && SUITS[a].beats === b;

const RAW = {
  ember: [
    ["Cinder Imp", 1, 2, 1, "creature", "swift", 0, "👺", "common", "<b>Swift.</b> Attacks the turn it lands."],
    ["Coal Hound", 2, 3, 2, "creature", "none", 0, "🐺", "common", "It fetches sticks. The sticks are on fire."],
    ["Ember Acolyte", 2, 2, 3, "creature", "draw", 1, "🧙", "common", "When played, <b>draw a card</b>."],
    ["Magma Brute", 4, 5, 4, "creature", "none", 0, "🌋", "common", "Mostly lava, entirely rude."],
    ["Flame Lash", 2, 0, 0, "spell", "blast", 3, "🔥", "common", "Deal <b>3 damage</b> to any creature or hero."],
    ["Ash Warden", 3, 2, 5, "creature", "guard", 0, "🛡️", "rare", "<b>Guard.</b> Enemies must attack this first."],
    ["Pyre Phoenix", 5, 4, 4, "creature", "swift", 0, "🦅", "rare", "<b>Swift.</b> Reborn from every bad decision."],
    ["Kindle the Crowd", 3, 0, 0, "spell", "rally", 1, "📣", "rare", "Your creatures gain <b>+1 attack</b> this turn."],
    ["Dragon of Cinders", 7, 7, 6, "creature", "blastAll", 2, "🐉", "epic", "When played, deal <b>2 damage</b> to every enemy creature."],
    ["Sunfall", 6, 0, 0, "spell", "blastAll", 4, "☀️", "epic", "Deal <b>4 damage</b> to every enemy creature."],
    ["Forge Colossus", 8, 8, 8, "creature", "guard", 0, "🏭", "legend", "<b>Guard.</b> The forge walks. The forge is angry."],
    ["Spark Sprite", 1, 1, 2, "creature", "siphon", 0, "✨", "common", "<b>Siphon.</b> Its damage heals your hero."],
  ],
  tide: [
    ["Puddle Sprite", 1, 1, 3, "creature", "none", 0, "💧", "common", "Small pond, big opinions."],
    ["Tide Caller", 3, 3, 3, "creature", "draw", 1, "🧜", "common", "When played, <b>draw a card</b>."],
    ["Reef Turtle", 3, 1, 6, "creature", "guard", 0, "🐢", "common", "<b>Guard.</b> A wall with flippers."],
    ["Riptide Shark", 4, 4, 3, "creature", "swift", 0, "🦈", "rare", "<b>Swift.</b> The current has teeth now."],
    ["Frost Snap", 2, 0, 0, "spell", "freeze", 0, "❄️", "common", "<b>Freeze</b> an enemy creature: it skips its next attack."],
    ["Healing Rain", 3, 0, 0, "spell", "heal", 6, "🌧️", "common", "Restore <b>6 life</b> to your hero."],
    ["Wave Serpent", 5, 5, 5, "creature", "none", 0, "🐍", "rare", "It is the wave. The wave is it."],
    ["Deep Oracle", 4, 2, 5, "creature", "draw", 2, "🔮", "rare", "When played, <b>draw 2 cards</b>."],
    ["Tidal Wave", 5, 0, 0, "spell", "blastAll", 3, "🌊", "epic", "Deal <b>3 damage</b> to every enemy creature."],
    ["Kraken of the Ninth Deep", 8, 7, 9, "creature", "freezeAll", 0, "🦑", "legend", "When played, <b>freeze</b> every enemy creature."],
    ["Bubble Knight", 2, 2, 2, "creature", "shield", 3, "🫧", "common", "When played, gain <b>3 armor</b>."],
    ["Mirror Eel", 3, 3, 2, "creature", "venom", 0, "🐟", "rare", "<b>Venom.</b> Damaged creatures take 2 each turn."],
  ],
  grove: [
    ["Acorn Squire", 1, 1, 2, "creature", "none", 0, "🌰", "common", "Someday, a mighty oak. Today, a helmet."],
    ["Thorn Badger", 2, 2, 3, "creature", "thorns", 1, "🦡", "common", "<b>Thorns 1.</b> Attackers take 1 damage."],
    ["Moss Giant", 5, 4, 7, "creature", "guard", 0, "🌳", "rare", "<b>Guard.</b> It naps standing up, in the way."],
    ["Venomcap Shaman", 3, 2, 4, "creature", "venom", 0, "🍄", "rare", "<b>Venom.</b> Damaged creatures take 2 each turn."],
    ["Wild Growth", 2, 0, 0, "spell", "summon", 2, "🌱", "common", "Summon <b>two 1/1 Saplings</b>."],
    ["Briar Wolf", 3, 4, 2, "creature", "swift", 0, "🐗", "common", "<b>Swift.</b> Half wolf, half hedge."],
    ["Elder Stag", 6, 6, 6, "creature", "healHero", 4, "🦌", "epic", "When played, restore <b>4 life</b> to your hero."],
    ["Photosynthesis", 1, 0, 0, "spell", "draw", 2, "☀️", "rare", "<b>Draw 2 cards.</b> Sunlight, converted to options."],
    ["Ancient Treant", 7, 6, 9, "creature", "thorns", 2, "🌲", "epic", "<b>Thorns 2.</b> Attackers take 2 damage."],
    ["Queen of the Hollow", 6, 5, 5, "creature", "rallyAll", 1, "🦉", "legend", "Your other creatures gain <b>+1/+1</b>."],
    ["Firefly Swarm", 2, 2, 1, "creature", "swift", 0, "🪲", "common", "<b>Swift.</b> A hundred tiny lanterns, one bad idea."],
    ["Stonebark Bear", 4, 3, 6, "creature", "guard", 0, "🐻", "common", "<b>Guard.</b> Hibernation is just guarding slowly."],
  ],
  storm: [
    ["Static Kitten", 1, 2, 1, "creature", "swift", 0, "🐱", "common", "<b>Swift.</b> Do not pet. You will pet."],
    ["Gale Dancer", 3, 3, 3, "creature", "swift", 0, "💃", "rare", "<b>Swift.</b> The wind keeps her tempo."],
    ["Thunder Roc", 6, 6, 5, "creature", "none", 0, "🦅", "rare", "Its wingbeats file noise complaints."],
    ["Chain Lightning", 4, 0, 0, "spell", "blast", 5, "⚡", "rare", "Deal <b>5 damage</b> to any creature or hero."],
    ["Storm Herald", 4, 4, 4, "creature", "blastRandom", 2, "🌩️", "epic", "When played, deal <b>2 damage</b> to a random enemy."],
    ["Zephyr Thief", 2, 2, 2, "creature", "draw", 1, "🦊", "common", "When played, <b>draw a card</b>. It was yours. Was."],
    ["Cumulonimbus", 5, 3, 7, "creature", "guard", 0, "☁️", "common", "<b>Guard.</b> A cloud that refuses to move."],
    ["Tempest Djinn", 7, 7, 5, "creature", "swift", 0, "🧞", "epic", "<b>Swift.</b> Three wishes, all of them weather."],
    ["Eye of the Storm", 3, 0, 0, "spell", "shield", 6, "🌀", "rare", "Gain <b>6 armor</b>. Calm, briefly."],
    ["Sky Leviathan", 9, 9, 8, "creature", "none", 0, "🐋", "legend", "It swims above the argument entirely."],
    ["Volt Viper", 3, 3, 2, "creature", "venom", 0, "🐍", "common", "<b>Venom.</b> Damaged creatures take 2 each turn."],
    ["Second Wind", 2, 0, 0, "spell", "rally", 2, "🍃", "common", "Your creatures gain <b>+2 attack</b> this turn."],
  ],
};

export const CARDS = [];
for (const [suit, rows] of Object.entries(RAW)) {
  rows.forEach((r, i) => CARDS.push({
    id: `${suit}-${i}`, suit, name: r[0], cost: r[1], atk: r[2], hp: r[3],
    kind: r[4], ability: r[5], amount: r[6], icon: r[7], rarity: r[8], text: r[9],
  }));
}
export const cardById = (id) => CARDS.find((c) => c.id === id);
export const cardsOfSuit = (suit) => CARDS.filter((c) => c.suit === suit);
export const SAPLING = { id: "token-sapling", suit: "grove", name: "Sapling", cost: 0, atk: 1, hp: 1, kind: "creature", ability: "none", amount: 0, icon: "🌱", rarity: "common", text: "A very small tree with very big plans." };

export const CHAMPIONS = [
  { suit: "ember", name: "Kaia Emberhand", face: "🦊", powerName: "Kindle", powerText: "2 mana: deal 1 damage to any target.", power: "ping" },
  { suit: "tide", name: "Marin Deepcaller", face: "🧜", powerName: "Mend Tide", powerText: "2 mana: restore 3 life to your hero.", power: "mend" },
  { suit: "grove", name: "Bram Hollowkeeper", face: "🦉", powerName: "Sprout", powerText: "2 mana: summon a 1/1 Sapling.", power: "sprout" },
  { suit: "storm", name: "Vex Stormrider", face: "🦅", powerName: "Gust", powerText: "2 mana: your creatures gain +1 attack this turn.", power: "gust" },
];

export const RIVALS = [
  { name: "Pip the Puddle", title: "Tide apprentice", face: "🐸", suit: "tide", life: 22, skill: 1, reward: "tide-10", taunt: "Mind the splash, champion!", loseLine: "Pip shakes the water off and grins: “Again! Again!”" },
  { name: "Bramblina", title: "Thorn duelist", face: "🦔", suit: "grove", life: 24, skill: 1, reward: "grove-5", taunt: "Every rose here has opinions.", loseLine: "Bramblina bows so low her thorns comb the felt." },
  { name: "Captain Cinder", title: "Ember corsair", face: "🦜", suit: "ember", life: 26, skill: 2, reward: "ember-6", taunt: "Ye'll be ash before the tide turns!", loseLine: "The Captain salutes with a smoking feather." },
  { name: "Sister Static", title: "Storm acolyte", face: "🐱", suit: "storm", life: 27, skill: 2, reward: "storm-4", taunt: "Feel that? The air is deciding.", loseLine: "Sister Static's hair settles. “The storm… approves of you.”" },
  { name: "Old Mossback", title: "Grove ancient", face: "🐢", suit: "grove", life: 30, skill: 2, reward: "grove-8", taunt: "I have outwaited mountains, child.", loseLine: "Old Mossback chuckles like settling earth." },
  { name: "The Drowned Duchess", title: "Tide sovereign", face: "🦑", suit: "tide", life: 30, skill: 3, reward: "tide-7", taunt: "The deep always collects its debts.", loseLine: "The Duchess sinks, applauding, into her own shadow." },
  { name: "General Pyre", title: "Ember warlord", face: "🐉", suit: "ember", life: 32, skill: 3, reward: "ember-8", taunt: "Armies break. Fire does not.", loseLine: "General Pyre sheathes his flame. “Well burned.”" },
  { name: "AURELIA, SKY TYRANT", title: "Storm incarnate", face: "🐋", suit: "storm", life: 34, skill: 3, reward: "storm-9", taunt: "Kneel, or be weather.", loseLine: "The sky itself applauds. Aurelia laughs like thunder." },
];
