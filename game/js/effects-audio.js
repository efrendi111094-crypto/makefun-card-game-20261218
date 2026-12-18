// Emberfall Duels — synthesized sound (WebAudio, no files) and floating FX.
let ctx = null;
let enabled = true;
export const setSound = (on) => { enabled = on; };
export const soundOn = () => enabled;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (!enabled) return;
  const ac = audio(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  draw: () => tone(620, 0.09, "triangle", 0.06, 880),
  play: () => { tone(330, 0.12, "triangle", 0.12, 520); tone(660, 0.1, "sine", 0.07, null, 0.05); },
  attack: () => tone(180, 0.16, "sawtooth", 0.1, 70),
  hurt: () => tone(140, 0.2, "square", 0.08, 60),
  heal: () => { tone(523, 0.14, "sine", 0.09); tone(784, 0.18, "sine", 0.09, null, 0.09); },
  freeze: () => tone(1250, 0.22, "sine", 0.08, 1900),
  spell: () => tone(440, 0.24, "triangle", 0.11, 1180),
  turn: () => tone(494, 0.1, "triangle", 0.08, 659),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.13, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "triangle", 0.12, null, i * 0.16)),
  click: () => tone(740, 0.05, "triangle", 0.05),
  error: () => tone(160, 0.14, "square", 0.06, 120),
};
// Float a damage / heal number over an element inside the battle screen.
export function floatNumber(layer, anchorEl, text, kind = "hurt") {
  if (!layer || !anchorEl) return;
  const stage = layer.getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `fx-number ${kind}`;
  el.textContent = text;
  el.style.left = `${r.left - stage.left + r.width / 2}px`;
  el.style.top = `${r.top - stage.top + r.height / 2}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
export function shake(el) {
  if (!el) return;
  el.classList.remove("fx-shake");
  void el.offsetWidth;
  el.classList.add("fx-shake");
}
export function confetti(container, colors = ["#ffc95e", "#ff7a33", "#38b6e8", "#58c96b", "#b07fe8"]) {
  for (let i = 0; i < 46; i++) {
    const bit = document.createElement("div");
    bit.className = "confetti-bit";
    bit.style.left = `${Math.random() * 96}%`;
    bit.style.background = colors[i % colors.length];
    bit.style.animationDuration = `${1.6 + Math.random() * 1.6}s`;
    bit.style.animationDelay = `${Math.random() * 0.7}s`;
    container.appendChild(bit);
    setTimeout(() => bit.remove(), 4200);
  }
}
export function seedEmbers(container, count = 26) {
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("div");
    dot.className = "ember-dot";
    const size = 3 + Math.random() * 6;
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.animationDuration = `${7 + Math.random() * 9}s`;
    dot.style.animationDelay = `${-Math.random() * 14}s`;
    container.appendChild(dot);
  }
}
