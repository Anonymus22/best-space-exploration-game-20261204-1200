// Synthesized sound: every effect is built with the Web Audio API, no audio files.
// The context starts on the first user gesture (browsers block audio before that),
// so screenshot staging stays silent and real play gets the full soundscape.
export function createAudio() {
  let context = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds + 0.02);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  function scanPing() {
    tone(880, 0.18, 'sine', 0.12, 1320);
  }

  function chartedFanfare() {
    tone(523, 0.16, 'triangle', 0.16);
    setTimeout(() => tone(659, 0.16, 'triangle', 0.16), 110);
    setTimeout(() => tone(784, 0.3, 'triangle', 0.18), 220);
  }

  function pickupChime() {
    tone(1046, 0.12, 'sine', 0.12, 1568);
  }

  function refuelHum() {
    tone(220, 0.4, 'sine', 0.08, 440);
  }

  function lowFuelAlarm() {
    tone(196, 0.25, 'square', 0.06, 147);
  }

  function winJingle() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      setTimeout(() => tone(freq, 0.28, 'triangle', 0.16), i * 140);
    });
  }

  function failDrone() {
    tone(220, 0.9, 'sawtooth', 0.07, 110);
  }

  function setThrust(on) {
    if (muted) on = false;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (on && !hum) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(70, ctx.currentTime);
        gain.gain.setValueAtTime(0.035, ctx.currentTime);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        hum = { osc, gain };
      } else if (!on && hum) {
        hum.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        const old = hum;
        hum = null;
        setTimeout(() => { try { old.osc.stop(); } catch { /* already stopped */ } }, 200);
      }
    } catch {
      hum = null;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (muted) setThrust(false);
    return muted;
  }

  return {
    unlock,
    scanPing,
    chartedFanfare,
    pickupChime,
    refuelHum,
    lowFuelAlarm,
    winJingle,
    failDrone,
    setThrust,
    toggleMute,
    isMuted: () => muted,
  };
}
