import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeSpeakingWav, prepareSpeakingPartAudio } from '../src/components/magicpath/ielts-speaking-test-screen/speakingAudio.js';

test('writes a single playable PCM container containing each question recording in order', async () => {
  const blob = encodeSpeakingWav([
    new Float32Array([0, -1]),
    new Float32Array([1, 0.5]),
  ], 16000);
  assert.equal(blob.type, 'audio/wav');
  const bytes = Buffer.from(await blob.arrayBuffer());
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8);
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE');
  assert.equal(bytes.readUInt16LE(22), 1);
  assert.equal(bytes.readUInt32LE(24), 16000);
  assert.equal(bytes.readUInt32LE(40), 8);
  assert.deepEqual([44, 46, 48, 50].map((offset) => bytes.readInt16LE(offset)), [0, -32768, 32767, 16383]);
});

test('prepareSpeakingPartAudio passes single compressed webm/ogg clip straight through without WAV bloat', async () => {
  const webmBlob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/webm;codecs=opus' });
  const prepared = await prepareSpeakingPartAudio([webmBlob], 'part2');
  assert.equal(prepared.blob, webmBlob);
  assert.equal(prepared.filename, 'part2.webm');
});
