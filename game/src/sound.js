// KESTREL REACH — sound, synthesised in the browser with WebAudio: no
// audio files ship with the game. A soft thrust hum while the engines
// burn, a rising ping while a scan fills, a chime when a discovery lands,
// a low alarm when the hull is critical, and a clunk at the dock. M mutes.
export function createSound() {
  let context = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; if (!muted) ensure(); return muted; },
    unlock() { ensure(); },
    /** A continuous engine hum while thrusting; call every frame. */
    thrust(on) {
      if (muted) on = false;
      const ctx = on ? ensure() : context;
      if (!ctx) return;
      if (on && thrustNodes === null) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.value = 52;
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        gain.gain.value = 0.05;
        osc.connect(filter).connect(gain).connect(ctx.destination);
        osc.start();
        thrustNodes = { osc, gain };
      } else if (!on && thrustNodes !== null) {
        const nodes = thrustNodes;
        thrustNodes = null;
        nodes.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        nodes.osc.stop(ctx.currentTime + 0.3);
      }
    },
    scanTick(progress) { tone(660 + progress * 520, 0.07, 'sine', 0.05); },
    discovered() { tone(523, 0.16, 'sine', 0.09); setTimeout(() => tone(784, 0.28, 'sine', 0.09), 110); setTimeout(() => tone(1046, 0.4, 'sine', 0.07), 240); },
    revealed() { tone(392, 0.2, 'triangle', 0.08); setTimeout(() => tone(587, 0.3, 'triangle', 0.08), 140); },
    mined() { tone(880, 0.05, 'square', 0.03); },
    docked() { tone(180, 0.18, 'triangle', 0.1, 90); },
    bought() { tone(740, 0.1, 'sine', 0.08); setTimeout(() => tone(988, 0.16, 'sine', 0.08), 90); },
    alarm() { tone(220, 0.22, 'square', 0.05, 160); },
    denied() { tone(140, 0.15, 'square', 0.06); },
  };
}
