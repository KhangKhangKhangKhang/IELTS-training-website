const SAMPLE_RATE = 16000;
const HEADER_LENGTH = 44;

export function encodeSpeakingWav(samples, sampleRate) {
  const sampleCount = samples.reduce((count, clip) => count + clip.length, 0);
  const dataLength = sampleCount * 2;
  const buffer = new ArrayBuffer(HEADER_LENGTH + dataLength);
  const view = new DataView(buffer);

  for (const [offset, label] of [[0, 'RIFF'], [8, 'WAVE'], [12, 'fmt '], [36, 'data']]) {
    for (let i = 0; i < label.length; i++) view.setUint8(offset + i, label.charCodeAt(i));
  }
  view.setUint32(4, buffer.byteLength - 8, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(40, dataLength, true);

  let offset = HEADER_LENGTH;
  for (const clip of samples) {
    for (const raw of clip) {
      const sample = Math.max(-1, Math.min(1, raw));
      view.setInt16(offset, sample * (sample < 0 ? 32768 : 32767), true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function mergeSpeakingRecordings(recordings) {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  try {
    const samples = [];
    for (const recording of recordings) {
      const decoded = await context.decodeAudioData(await recording.arrayBuffer());
      const mono = new Float32Array(decoded.length);
      for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
        const input = decoded.getChannelData(channel);
        for (let i = 0; i < input.length; i++) mono[i] += input[i] / decoded.numberOfChannels;
      }
      samples.push(mono);
    }
    return encodeSpeakingWav(samples, context.sampleRate);
  } finally {
    await context.close();
  }
}

const DIRECT_UPLOAD_MIME_EXT = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
};

export async function prepareSpeakingPartAudio(recordings, part) {
  if (recordings.length === 1) {
    const single = recordings[0];
    const baseMime = String(single?.type || '').split(';')[0].trim().toLowerCase();
    const ext = DIRECT_UPLOAD_MIME_EXT[baseMime];
    if (ext) {
      return { blob: single, filename: `${part}.${ext}` };
    }
  }
  const merged = await mergeSpeakingRecordings(recordings);
  return { blob: merged, filename: `${part}.wav` };
}
