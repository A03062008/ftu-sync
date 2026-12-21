import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePairCompatibility,
  computeDeterministicJitter,
  computeJaccardSimilarity,
  runBatchMatching,
} from '../api/_lib/matching.js';

const BATCH_ID = '11111111-1111-4111-8111-111111111111';

test('compatibility score (0-10) is symmetric and deterministic (FR-05)', () => {
  const a = {
    id: 'aaaa-1',
    profile_data: {
      interestTags: ['case', 'ielts', 'gym'],
      availableSlots: ['T4-2', 'T5-3'],
    },
  };
  const b = {
    id: 'bbbb-2',
    profile_data: {
      interestTags: ['case', 'ielts', 'chinese'],
      availableSlots: ['T4-2', 'T6-1'],
    },
  };

  const ab = calculatePairCompatibility(BATCH_ID, a, b);
  const ba = calculatePairCompatibility(BATCH_ID, b, a);

  assert.equal(ab.score, ba.score);
  assert.ok(ab.score >= 0 && ab.score <= 10);
  assert.equal(
    computeDeterministicJitter(BATCH_ID, a.id, b.id),
    computeDeterministicJitter(BATCH_ID, b.id, a.id)
  );
  assert.deepEqual(ab.breakdown.sharedTags, ['case', 'ielts']);
  assert.deepEqual(ab.breakdown.overlappingSlotKeys, ['T4-2']);
  assert.match(ab.breakdown.summary, /Trùng 2 chủ đề quan tâm & 1 khung giờ rảnh/);
});

test('when schedule data is missing, slot weight shifts to Similarity', () => {
  assert.equal(computeJaccardSimilarity(['case', 'ielts'], ['case', 'ielts']), 1);
  const a = { id: 'p1', profile_data: { interestTags: ['case', 'ielts'], availableSlots: [] } };
  const b = { id: 'p2', profile_data: { interestTags: ['case', 'ielts'], availableSlots: [] } };
  const res = calculatePairCompatibility(BATCH_ID, a, b);
  // 0.90 * 1.0 + 0.10 * jitter => score in [9.0, 10.0]
  assert.ok(res.score >= 9.0 && res.score <= 10.0);
});

test('runBatchMatching creates floor(N/2) 1-1 pairs, handles odd N (unpaired), and is deterministic', () => {
  const participants = [
    { id: 'u1', profile_data: { interestTags: ['case', 'ielts'], availableSlots: ['T4-2'] } },
    { id: 'u2', profile_data: { interestTags: ['case', 'ielts'], availableSlots: ['T4-2'] } },
    { id: 'u3', profile_data: { interestTags: ['gym', 'excel'], availableSlots: ['T3-3'] } },
    { id: 'u4', profile_data: { interestTags: ['gym', 'excel'], availableSlots: ['T3-3'] } },
    { id: 'u5', profile_data: { interestTags: ['chinese'], availableSlots: ['T7-4'] } },
  ];

  const run1 = runBatchMatching({ batchId: BATCH_ID, batchCode: 'FTU-B1', participants });
  const run2 = runBatchMatching({
    batchId: BATCH_ID,
    batchCode: 'FTU-B1',
    participants: [...participants].reverse(),
  });

  assert.equal(run1.matches.length, 2);
  assert.equal(run1.unpairedIds.length, 1);
  assert.deepEqual(run1.matches, run2.matches);
  assert.deepEqual(run1.unpairedIds, run2.unpairedIds);

  // Every participant appears at most once across matches + unpaired
  const seen = new Set();
  for (const m of run1.matches) {
    assert.notEqual(m.participant_a_id, m.participant_b_id);
    assert.equal(seen.has(m.participant_a_id), false);
    assert.equal(seen.has(m.participant_b_id), false);
    seen.add(m.participant_a_id);
    seen.add(m.participant_b_id);
    assert.match(m.recognition_code, /^FTU-B1-\d{2}$/);
  }
  for (const id of run1.unpairedIds) {
    assert.equal(seen.has(id), false);
    seen.add(id);
  }
  assert.equal(seen.size, 5);
});

test('runBatchMatching uses cross-class as soft preference and never hard-blocks into unpaired', () => {
  // 1) All participants in the same class (even with shield ON) -> still paired, 0 unpaired
  const sameClassBatch = [
    {
      id: 'p1',
      profile_data: {
        adminClass: 'Anh 01 - TCNH K65',
        shieldEnabled: true,
        hiddenClass: 'Anh 01 - TCNH K65',
        interestTags: ['case', 'ielts'],
        availableSlots: ['T4-2'],
      },
    },
    {
      id: 'p2',
      profile_data: {
        adminClass: 'Anh 01 - TCNH K65',
        shieldEnabled: false,
        hiddenClass: null,
        interestTags: ['case', 'ielts'],
        availableSlots: ['T4-2'],
      },
    },
  ];

  const fallbackResult = runBatchMatching({
    batchId: BATCH_ID,
    batchCode: 'FTU-B1',
    participants: sameClassBatch,
  });
  assert.equal(fallbackResult.matches.length, 1);
  assert.equal(fallbackResult.unpairedIds.length, 0);

  // 2) Mixed classes -> cross-class pairs are prioritized over same-class pairs even if same-class tags match 100%
  const mixedClassBatch = [
    {
      id: 'a1',
      profile_data: {
        adminClass: 'Anh 01 - TCNH K65',
        shieldEnabled: false,
        interestTags: ['case', 'ielts'],
        availableSlots: ['T4-2'],
      },
    },
    {
      id: 'a2',
      profile_data: {
        adminClass: 'Anh 01 - TCNH K65',
        shieldEnabled: false,
        interestTags: ['case', 'ielts'],
        availableSlots: ['T4-2'],
      },
    },
    {
      id: 'b1',
      profile_data: {
        adminClass: 'Anh 02 - KTĐN K65',
        shieldEnabled: false,
        interestTags: ['gym'],
        availableSlots: ['T5-3'],
      },
    },
    {
      id: 'b2',
      profile_data: {
        adminClass: 'Anh 02 - KTĐN K65',
        shieldEnabled: false,
        interestTags: ['gym'],
        availableSlots: ['T5-3'],
      },
    },
  ];

  const mixedResult = runBatchMatching({
    batchId: BATCH_ID,
    batchCode: 'FTU-B2',
    participants: mixedClassBatch,
  });
  assert.equal(mixedResult.matches.length, 2);
  assert.equal(mixedResult.unpairedIds.length, 0);
  for (const m of mixedResult.matches) {
    const classMap = new Map(mixedClassBatch.map((p) => [p.id, p.profile_data.adminClass]));
    assert.notEqual(classMap.get(m.participant_a_id), classMap.get(m.participant_b_id));
  }
});
