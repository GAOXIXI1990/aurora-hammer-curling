// Synthesized rink sound: granite clacks, brush hiss, crowd murmur swell.
// No audio files — everything is WebAudio oscillators and filtered noise.
let ctx = null, master = null, muted = false, brushGain = null;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const len = ctx.sampleRate * 1.2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2600;
    brushGain = ctx.createGain(); brushGain.gain.value = 0;
    src.connect(filter).connect(brushGain).connect(master); src.start();
  } catch (e) { ctx = null; }
}
export function setBrush(on) {
  if (!ctx || !brushGain) return;
  brushGain.gain.setTargetAtTime(on && !muted ? 0.16 : 0, ctx.currentTime, 0.05);
}
export function clack(strength) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, v = Math.min(0.6, strength / 420);
  for (const f of [1900, 2750, 340]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f * (0.94 + Math.random() * 0.12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.18);
  }
}
export function slideTone(on) { setBrush(on); }
export function chime(good) {
  if (!ctx || muted) return;
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.13;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.55);
  });
}
export function toggleMute() { muted = !muted; if (muted) setBrush(false); return muted; }
