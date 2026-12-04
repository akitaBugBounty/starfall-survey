// Starfall Survey: sound. One job: short WebAudio bleeps for scan,
// warp, hazard, discovery and clicks, with a mute toggle. No audio
// files, no network, and nothing plays before the first interaction.

export function createSoundBank() {
  const bank = {
    ctx: null,
    muted: false,
    ensure() {
      if (bank.ctx) {
        if (bank.ctx.state === 'suspended') bank.ctx.resume();
        return bank.ctx;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      bank.ctx = new AudioCtx();
      return bank.ctx;
    },
    tone(freq, dur, type, gain, slideTo) {
      if (bank.muted) return;
      const ctx = bank.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      amp.gain.setValueAtTime(gain || 0.08, now);
      amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    click() {
      bank.tone(660, 0.07, 'square', 0.05);
    },
    scan() {
      bank.tone(520, 0.16, 'sine', 0.09, 980);
    },
    warp() {
      bank.tone(180, 0.35, 'sawtooth', 0.06, 720);
    },
    hazard() {
      bank.tone(140, 0.3, 'sawtooth', 0.1, 70);
    },
    discovery() {
      bank.tone(523, 0.14, 'sine', 0.09);
      setTimeout(() => bank.tone(784, 0.2, 'sine', 0.09), 130);
      setTimeout(() => bank.tone(1046, 0.26, 'sine', 0.09), 270);
    },
    win() {
      bank.tone(392, 0.16, 'sine', 0.09);
      setTimeout(() => bank.tone(523, 0.16, 'sine', 0.09), 150);
      setTimeout(() => bank.tone(659, 0.16, 'sine', 0.09), 300);
      setTimeout(() => bank.tone(784, 0.3, 'sine', 0.09), 450);
    },
    toggleMute() {
      bank.muted = !bank.muted;
      return bank.muted;
    },
  };
  return bank;
}
