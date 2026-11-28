// Tiny WebAudio sound effects, synthesized on the spot — no audio files, no network.
// The context is created lazily on the first user gesture (browsers block audio before
// that) and every effect is a short oscillator envelope. M toggles mute.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        context = new AC();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    jump() {
      tone(280, 0.16, 'square', 0.08, 560);
    },
    coin() {
      tone(880, 0.09, 'sine', 0.1);
      setTimeout(() => tone(1318, 0.12, 'sine', 0.1), 70);
    },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.14, 60);
    },
    shield() {
      tone(523, 0.1, 'sine', 0.1);
      setTimeout(() => tone(784, 0.14, 'sine', 0.1), 80);
    },
    level() {
      tone(523, 0.1, 'square', 0.07);
      setTimeout(() => tone(659, 0.1, 'square', 0.07), 90);
      setTimeout(() => tone(784, 0.16, 'square', 0.07), 180);
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.12), i * 130));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => setTimeout(() => tone(freq, 0.24, 'sawtooth', 0.08), i * 150));
    },
  };
}
