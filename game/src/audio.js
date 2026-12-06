// AETHER DRIFT — audio: tiny WebAudio synth, no assets, no network.
// Everything is created lazily on the first user gesture; headless runs stay
// silent and the game never depends on sound.

let ctx = null;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ac();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone(freq, dur, type, vol, slideTo) {
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    // Sound is decoration; never let it break the game.
  }
}

export const sfx = {
  scan() { tone(880, 0.5, 'sine', 0.07, 1760); },
  discover() { tone(523, 0.18, 'triangle', 0.09); setTimeout(() => tone(784, 0.3, 'triangle', 0.09), 140); },
  coin() { tone(1046, 0.12, 'square', 0.05); },
  thud() { tone(140, 0.2, 'sawtooth', 0.09, 60); },
  click() { tone(660, 0.06, 'sine', 0.05); },
  complete() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.09), i * 130)); },
};
