// One-off generator for the "you finished your whole day" streak sound. Deliberately a different
// *synthesis technique* from generate-success-chime.js's ascending-arpeggio-of-bells-plus-pop, not
// just a longer version of it — a rising anticipation swell into one unified chord hit (all notes
// struck together, not staggered) plus a brief, restrained shimmer tail. The habit chime is
// plucky/percussive; this is meant to feel like a single warm, premium "achievement" moment.
// Regenerate/tweak by re-running: node scripts/generate-streak-fanfare.js
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION_SECONDS = 2.0;
const FADE_OUT_SECONDS = 0.55;
const totalSamples = Math.ceil(SAMPLE_RATE * DURATION_SECONDS);

function synthesize(rootFreq) {
  const buffer = new Float64Array(totalSamples);

  // A rising filtered-noise + tone swell, like a soft "whoosh" building anticipation into the hit
  // — a deterministic PRNG so the output is reproducible.
  function addRiser(startTime, duration, amplitude) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    const durSamples = Math.floor(duration * SAMPLE_RATE);
    let seed = 7;
    let lp = 0; // one-pole low-pass state, sweeps brighter as it rises
    for (let i = 0; i < durSamples; i++) {
      const idx = startSample + i;
      if (idx >= totalSamples) break;
      const progress = i / durSamples;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = (seed / 0x7fffffff) * 2 - 1;
      const cutoff = 0.02 + progress * 0.5;
      lp += (noise - lp) * cutoff;
      const tone = Math.sin(2 * Math.PI * (rootFreq * 0.5 + progress * rootFreq * 1.5) * (i / SAMPLE_RATE));
      const envelope = Math.pow(progress, 1.6);
      buffer[idx] += (lp * 0.6 + tone * 0.4) * amplitude * envelope;
    }
  }

  // Warm blend (sine + soft triangle-ish 3rd harmonic) rather than the chime's bright bell
  // harmonics — every note in the chord starts at the exact same instant for a unified "hit"
  // instead of an arpeggiated run.
  function addChordHit(startTime, freqs, amplitude, decay) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    for (let i = startSample; i < totalSamples; i++) {
      const t = (i - startSample) / SAMPLE_RATE;
      // Quick attack so the hit still has a clear onset, not a fade-in.
      const attack = Math.min(1, t / 0.012);
      const envelope = attack * Math.exp(-t * decay);
      let sample = 0;
      for (const freq of freqs) {
        sample += Math.sin(2 * Math.PI * freq * t);
        sample += Math.sin(2 * Math.PI * freq * 3 * t) * 0.08;
      }
      buffer[i] += (sample / freqs.length) * amplitude * envelope;
    }
  }

  // A soft low sub-thump under the hit for weight, separate from the chord tones themselves.
  function addSubThump(startTime, freq, amplitude, decay) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    for (let i = startSample; i < totalSamples; i++) {
      const t = (i - startSample) / SAMPLE_RATE;
      const envelope = Math.exp(-t * decay);
      buffer[i] += Math.sin(2 * Math.PI * freq * t) * amplitude * envelope;
    }
  }

  // Restrained shimmer — a couple of high partials, quieter and shorter than the chime's own
  // shimmer tail, so it reads as a light sparkle rather than a second musical phrase.
  function addShimmer(startTime, freq, amplitude, decay) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    for (let i = startSample; i < totalSamples; i++) {
      const t = (i - startSample) / SAMPLE_RATE;
      const envelope = Math.exp(-t * decay);
      buffer[i] += Math.sin(2 * Math.PI * freq * t) * amplitude * envelope;
    }
  }

  const third = rootFreq * Math.pow(2, 4 / 12);
  const fifth = rootFreq * Math.pow(2, 7 / 12);
  const octave = rootFreq * 2;
  const ninth = rootFreq * Math.pow(2, 26 / 12);

  addRiser(0.0, 0.42, 0.5);
  const hitTime = 0.4;
  addSubThump(hitTime, rootFreq / 4, 0.5, 5);
  addChordHit(hitTime, [rootFreq, third, fifth, octave], 0.55, 2.6);
  addShimmer(hitTime + 0.03, ninth, 0.08, 4.2);
  addShimmer(hitTime + 0.09, octave * 2, 0.06, 4.8);

  const fadeStartSample = totalSamples - Math.floor(FADE_OUT_SECONDS * SAMPLE_RATE);
  for (let i = fadeStartSample; i < totalSamples; i++) {
    const progress = (i - fadeStartSample) / (totalSamples - fadeStartSample);
    const fadeGain = 0.5 * (1 + Math.cos(Math.PI * progress));
    buffer[i] *= fadeGain;
  }

  let peak = 0;
  for (let i = 0; i < totalSamples; i++) peak = Math.max(peak, Math.abs(buffer[i]));
  const normalizeGain = peak > 0 ? 0.9 / peak : 1;

  const pcm = new Int16Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    const sample = Math.max(-1, Math.min(1, buffer[i] * normalizeGain));
    pcm[i] = Math.round(sample * 32767);
  }
  return pcm;
}

function writeWavFile(filePath, samples, sampleRate) {
  const blockAlign = 2; // mono, 16-bit
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * 2;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  const dataBuffer = Buffer.alloc(dataSize);
  for (let i = 0; i < samples.length; i++) {
    dataBuffer.writeInt16LE(samples[i], i * 2);
  }

  fs.writeFileSync(filePath, Buffer.concat([header, dataBuffer]));
}

// E4 root — brighter/warmer than any single habit-chime root (C4 D4 E4 G4 A4 C5 pentatonic) so it
// doesn't land on the exact same pitch as a habit that happens to ring E4.
const ROOT_FREQ = 329.63;

const outDir = path.join(__dirname, '..', 'assets', 'sounds');
const pcm = synthesize(ROOT_FREQ);
const outPath = path.join(outDir, 'streak-fanfare.wav');
writeWavFile(outPath, pcm, SAMPLE_RATE);
console.log('Wrote', outPath);
