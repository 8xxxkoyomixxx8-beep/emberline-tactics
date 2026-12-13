// Emberline Tactics — tiny synthesised sounds (WebAudio, no assets):
// a click for selection, a thud for a hit, a chime for a fall, a low
// bell for the turn change. Silent until the first user gesture.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, when = 0) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.value = freq;
    const t = c.currentTime + when;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    select() { tone(660, 0.06, 'square', 0.05); },
    move() { tone(330, 0.07, 'triangle', 0.06); tone(392, 0.07, 'triangle', 0.05, 0.05); },
    hit() { tone(140, 0.12, 'sawtooth', 0.09); tone(90, 0.14, 'square', 0.06, 0.02); },
    miss() { tone(880, 0.05, 'sine', 0.04); },
    fall() { tone(523, 0.12, 'triangle', 0.07); tone(784, 0.18, 'triangle', 0.07, 0.09); },
    turn() { tone(262, 0.16, 'sine', 0.07); tone(196, 0.2, 'sine', 0.06, 0.12); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.11)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.11)); },
  };
}
