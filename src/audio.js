// All sounds are synthesised, so there are no audio files.
export function createAudio() {
  const ctx = new AudioContext();
  const motor = ctx.createOscillator(), filter = ctx.createBiquadFilter(), motorGain = ctx.createGain();
  motor.type = 'sawtooth';
  motor.frequency.value = 55;
  filter.frequency.value = 500;
  motorGain.gain.value = 0;
  motor.connect(filter).connect(motorGain).connect(ctx.destination);
  motor.start();

  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  buffer.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
  const noise = ctx.createBufferSource(), band = ctx.createBiquadFilter(), cutGain = ctx.createGain();
  noise.buffer = buffer;
  noise.loop = true;
  band.type = 'bandpass';
  band.frequency.value = 1800;
  cutGain.gain.value = 0;
  noise.connect(band).connect(cutGain).connect(ctx.destination);
  noise.start();

  const note = (freq, delay, length = 0.12, volume = 0.1, type = 'triangle') => {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  };
  let combo = 0, last = 0;

  return {
    thunder() {
      const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain(), t = ctx.currentTime;
      src.buffer = buffer;
      src.loop = true;
      low.type = 'lowpass';
      low.frequency.value = 130;
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      src.connect(low).connect(gain).connect(ctx.destination);
      src.start(t);
      src.stop(t + 1.8);
    },
    pickup() {
      const t = ctx.currentTime;
      if (t - last < 0.06) return;
      combo = t - last < 0.5 ? Math.min(combo + 1, 12) : 0;
      last = t;
      note(520 * 2 ** (combo / 12), 0, 0.1, 0.09, 'sine');
    },
    full() { note(220, 0, 0.18); note(165, 0.16, 0.25); },
    coins() { [988, 1319, 1568, 1976, 2637].forEach((f, i) => note(f, i * 0.07, 0.22, 0.08)); },
    step() {
      const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain();
      const t = ctx.currentTime;
      src.buffer = buffer;
      low.type = 'lowpass';
      low.frequency.value = 350 + Math.random() * 200;
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      src.connect(low).connect(gain).connect(ctx.destination);
      src.start(t, Math.random() * 0.8, 0.12);
    },
    resume: () => ctx.resume(),
    update(on, cutting) {
      const t = ctx.currentTime;
      motorGain.gain.setTargetAtTime(on ? 0.11 : 0, t, 0.08);
      motor.frequency.setTargetAtTime(cutting ? 74 : on ? 95 : 45, t, 0.12);
      cutGain.gain.setTargetAtTime(cutting ? 0.16 : 0, t, 0.05);
    },
  };
}
