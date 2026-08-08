// One-off generator for the habit-completion reward sounds — a family of short ascending bell
// arpeggios, one per root note, so each habit can get a genuinely distinct audio file rather than
// a single sound played back at runtime-shifted pitch (which isn't reliably supported across every
// Expo Go / native audio build). Regenerate/tweak by re-running: node scripts/generate-success-chime.js
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION_SECONDS = 1.4;
const FADE_OUT_SECONDS = 0.45;
const totalSamples = Math.ceil(SAMPLE_RATE * DURATION_SECONDS);

// Bell-like timbre: fundamental + a couple of slightly detuned/quiet overtones.
const BELL_HARMONICS = [
  [1, 1],
  [2, 0.35],
  [3.01, 0.18],
  [4.2, 0.08],
];

function synthesize(rootFreq) {
  const buffer = new Float64Array(totalSamples);

  function addNote(startTime, freq, amplitude, decay, harmonics) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    for (let i = startSample; i < totalSamples; i++) {
      const t = (i - startSample) / SAMPLE_RATE;
      const envelope = Math.exp(-t * decay);
      let sample = 0;
      for (const [mult, weight] of harmonics) {
        sample += Math.sin(2 * Math.PI * freq * mult * t) * weight;
      }
      buffer[i] += sample * amplitude * envelope;
    }
  }

  // A short broadband "tick" (fast-decaying pseudo-noise) for percussive attack/crack.
  function addTick(startTime, amplitude, decay) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    let seed = 42;
    for (let i = startSample; i < totalSamples; i++) {
      const t = (i - startSample) / SAMPLE_RATE;
      if (t > 0.05) break;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = (seed / 0x7fffffff) * 2 - 1;
      buffer[i] += noise * amplitude * Math.exp(-t * decay);
    }
  }

  // The actual "pop": a tone whose own frequency sweeps rapidly upward while its amplitude
  // collapses just as fast — the classic bubble/cork-pop synthesis trick (frequency envelope +
  // matching amplitude envelope), not just a struck note.
  function addPop(startTime, startFreq, endFreq, amplitude, duration) {
    const startSample = Math.floor(startTime * SAMPLE_RATE);
    const durSamples = Math.floor(duration * SAMPLE_RATE);
    let phase = 0;
    for (let i = 0; i < durSamples; i++) {
      const idx = startSample + i;
      if (idx >= totalSamples) break;
      const progress = i / durSamples;
      const freq = startFreq + (endFreq - startFreq) * Math.pow(progress, 0.6);
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const envelope = Math.pow(1 - progress, 2.2);
      buffer[idx] += Math.sin(phase) * amplitude * envelope;
    }
  }

  const third = rootFreq * Math.pow(2, 4 / 12);
  const fifth = rootFreq * Math.pow(2, 7 / 12);
  const octave = rootFreq * 2;

  // DRAMATIC POP up front — this is the headline sound now, the chime after it is just the
  // release. Louder/longer than before and given a clear beat of silence before the chime enters
  // so the pop reads as its own moment rather than just an attack transient on a chime.
  addTick(0.0, 0.55, 22);
  addNote(0.0, rootFreq / 5, 0.75, 7, [[1, 1]]);
  addPop(0.0, rootFreq * 1.6, rootFreq * 6.5, 0.95, 0.13);

  // The rewarding chime bloom follows after a beat, so the pop reads as an attack rather than the
  // whole sound — energetic ascending arpeggio into a full chord "bloom" plus a bright shimmer tail.
  addNote(0.14, rootFreq, 0.38, 3.4, BELL_HARMONICS);
  addNote(0.2, third, 0.4, 3.2, BELL_HARMONICS);
  addNote(0.26, fifth, 0.43, 2.8, BELL_HARMONICS);
  addNote(0.32, octave, 0.58, 2.0, BELL_HARMONICS);
  addNote(0.32, rootFreq, 0.18, 2.4, BELL_HARMONICS);
  addNote(0.32, third, 0.2, 2.4, BELL_HARMONICS);
  addNote(0.32, fifth, 0.22, 2.4, BELL_HARMONICS);
  addNote(0.34, octave * 2, 0.14, 5.0, [[1, 1]]);
  addNote(0.38, octave * 2.52, 0.11, 5.3, [[1, 1]]);
  addNote(0.42, octave * 3, 0.09, 5.6, [[1, 1]]);
  addNote(0.47, octave * 4, 0.06, 6.2, [[1, 1]]);

  // The exponential decays above never fully reach silence by the end of the buffer — without
  // this, the file just stops mid-amplitude, which is audible as an abrupt cutoff rather than a
  // fade. Force a smooth ease-out to exact zero over the last FADE_OUT_SECONDS.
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

// Major pentatonic roots (C4 D4 E4 G4 A4 C5) — any pair of these still sounds harmonious.
const ROOT_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

const outDir = path.join(__dirname, '..', 'assets', 'sounds');
ROOT_NOTES.forEach((freq, index) => {
  const pcm = synthesize(freq);
  const outPath = path.join(outDir, `success-chime-${index}.wav`);
  writeWavFile(outPath, pcm, SAMPLE_RATE);
  console.log('Wrote', outPath);
});
