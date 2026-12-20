import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampAudioTime,
  computeAudioProgress,
  findListeningSectionForQuestion,
  resolveListeningAudioUrl,
} from '../src/lib/listeningAudio.js';

test('prefers section audioUrl over test-level audioUrl and falls back cleanly', () => {
  const testData = { audioUrl: 'https://cdn.example.com/master.mp3' };
  const secWithAudio = { id: 1, audioUrl: 'https://cdn.example.com/sec1.mp3' };
  const secWithoutAudio = { id: 2, audioUrl: '' };

  assert.deepEqual(resolveListeningAudioUrl(testData, secWithAudio), {
    url: 'https://cdn.example.com/sec1.mp3',
    scope: 'section',
  });
  assert.deepEqual(resolveListeningAudioUrl(testData, secWithoutAudio), {
    url: 'https://cdn.example.com/master.mp3',
    scope: 'test',
  });
  assert.deepEqual(resolveListeningAudioUrl({ audio: ' https://cdn.example.com/a.mp3 ' }, null), {
    url: 'https://cdn.example.com/a.mp3',
    scope: 'test',
  });
  assert.deepEqual(resolveListeningAudioUrl({}, null), {
    url: '',
    scope: 'none',
  });
});

test('matches active section by numeric displayNum rather than question UUID', () => {
  const sections = [
    { id: 1, title: 'Section 1', questionRange: [1, 10] },
    { id: 2, title: 'Section 2', questionRange: [11, 20] },
  ];
  assert.equal(findListeningSectionForQuestion(sections, 14)?.id, 2);
  assert.equal(findListeningSectionForQuestion(sections, 'uuid-not-a-number')?.id, 1);
});

test('computes and clamps real audio progress safely for unloaded or edge durations', () => {
  assert.equal(computeAudioProgress(30, 120), 25);
  assert.equal(computeAudioProgress(150, 120), 100);
  assert.equal(computeAudioProgress(10, 0), 0);
  assert.equal(computeAudioProgress(10, Number.NaN), 0);
  assert.equal(clampAudioTime(-5, 120), 0);
  assert.equal(clampAudioTime(135, 120), 120);
});
