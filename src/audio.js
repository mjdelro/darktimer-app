let audioCtx = null;

function ensureContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function unlockAudio() {
  ensureContext();
}

function scheduleTone(ctx, type, freq, startTime, peakGain, decay, stop = decay + 0.02) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(peakGain, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + decay);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(startTime);
  osc.stop(startTime + stop);
}

export const playTick = () => {
  const ctx = ensureContext();
  if (ctx) scheduleTone(ctx, "sine", 920, ctx.currentTime, 0.04, 0.045, 0.05);
};

export const playDing = () => {
  const ctx = ensureContext();
  if (ctx) scheduleTone(ctx, "triangle", 1180, ctx.currentTime, 0.14, 0.22, 0.24);
};

export const playStepComplete = () => {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 1175, 1568].forEach((freq, i) => {
    scheduleTone(ctx, "triangle", freq, now + i * 0.14, 0.16, 0.25, 0.28);
  });
};
