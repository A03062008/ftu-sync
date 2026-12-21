import crypto from 'node:crypto';
import { CURIOSITY_TAGS, formatSlotKey } from '../../src/data/demoData.js';

const TAG_LABEL_MAP = new Map(CURIOSITY_TAGS.map((t) => [t.id, t.label]));

/**
 * Jaccard similarity between two arrays of unique strings (0..1).
 */
export function computeJaccardSimilarity(listA = [], listB = []) {
  const setA = new Set(Array.isArray(listA) ? listA.filter(Boolean) : []);
  const setB = new Set(Array.isArray(listB) ? listB.filter(Boolean) : []);

  if (setA.size === 0 && setB.size === 0) return 0;

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * Deterministic pseudo-random jitter in [0, 1] keyed strictly on (batchId, minId, maxId).
 * Guarantees symmetry: jitter(A, B) === jitter(B, A), and never uses email/name/photo.
 */
export function computeDeterministicJitter(batchId, idA, idB) {
  const [minId, maxId] = String(idA) < String(idB) ? [String(idA), String(idB)] : [String(idB), String(idA)];
  const digest = crypto
    .createHash('sha256')
    .update(`${String(batchId)}:${minId}:${maxId}`)
    .digest();
  // Read first 32-bit unsigned int and normalize to [0, 1]
  const intVal = digest.readUInt32BE(0);
  return intVal / 0xffffffff;
}

/**
 * Checks whether two participants have a two-way Privacy Shield conflict.
 * Used as a soft preference penalty (never a hard block that creates artificial unpaired users).
 */
export function isBlockedByPrivacyShield(profileA = {}, profileB = {}) {
  const classA = (profileA.adminClass || '').trim().toLowerCase();
  const classB = (profileB.adminClass || '').trim().toLowerCase();
  const hiddenA = profileA.shieldEnabled
    ? (profileA.hiddenClass || '').trim().toLowerCase()
    : '';
  const hiddenB = profileB.shieldEnabled
    ? (profileB.hiddenClass || '').trim().toLowerCase()
    : '';

  if (hiddenA && classB && hiddenA === classB) return true;
  if (hiddenB && classA && hiddenB === classA) return true;
  return false;
}

/**
 * Checks whether both participants explicitly specified the same administrative class.
 */
export function isSameAdminClass(profileA = {}, profileB = {}) {
  const classA = (profileA.adminClass || '').trim().toLowerCase();
  const classB = (profileB.adminClass || '').trim().toLowerCase();
  return Boolean(classA && classB && classA === classB);
}

/**
 * Soft class-diversity preference tier (lower is preferred):
 * - 0: Different administrative class (or unspecified) and no Privacy Shield conflict
 * - 1: Same administrative class, without explicit Privacy Shield conflict
 * - 2: Privacy Shield conflict (fallback only when no non-conflicting partner remains)
 */
export function getClassPreferenceTier(profileA = {}, profileB = {}) {
  if (isBlockedByPrivacyShield(profileA, profileB)) return 2;
  if (isSameAdminClass(profileA, profileB)) return 1;
  return 0;
}

/**
 * Symmetric compatibility scoring (0.0 - 10.0) per FTU Sync V2.0 FR-05:
 * Score = 10 * (0.70 * Similarity + 0.20 * SlotOverlap + 0.10 * DeterministicJitter)
 * When either participant has no schedule slots, slot weight shifts to Similarity (0.90).
 */
export function calculatePairCompatibility(batchId, participantA, participantB) {
  const profileA = participantA?.profile_data || {};
  const profileB = participantB?.profile_data || {};

  const tagsA = Array.isArray(profileA.interestTags) ? profileA.interestTags : [];
  const tagsB = Array.isArray(profileB.interestTags) ? profileB.interestTags : [];
  const slotsA = Array.isArray(profileA.availableSlots) ? profileA.availableSlots : [];
  const slotsB = Array.isArray(profileB.availableSlots) ? profileB.availableSlots : [];

  const similarity = computeJaccardSimilarity(tagsA, tagsB);
  const hasScheduleData = slotsA.length > 0 && slotsB.length > 0;
  const slotOverlap = hasScheduleData ? computeJaccardSimilarity(slotsA, slotsB) : 0;
  const jitter = computeDeterministicJitter(batchId, participantA.id, participantB.id);

  const rawScore = hasScheduleData
    ? 10 * (0.7 * similarity + 0.2 * slotOverlap + 0.1 * jitter)
    : 10 * (0.9 * similarity + 0.1 * jitter);

  const score = Math.round(Math.max(0, Math.min(10, rawScore)) * 10) / 10;

  const setTagsB = new Set(tagsB);
  const sharedTags = [...new Set(tagsA)].filter((id) => setTagsB.has(id));
  const sharedTagLabels = sharedTags.map((id) => TAG_LABEL_MAP.get(id) || id);

  const setSlotsB = new Set(slotsB);
  const overlappingSlotKeys = [...new Set(slotsA)].filter((key) => setSlotsB.has(key));
  const overlappingSlots = overlappingSlotKeys
    .map(formatSlotKey)
    .sort((a, b) => a.sortWeight - b.sortWeight);

  const summaryParts = [];
  if (sharedTagLabels.length > 0) {
    summaryParts.push(`Trùng ${sharedTagLabels.length} chủ đề quan tâm`);
  }
  if (overlappingSlots.length > 0) {
    summaryParts.push(`${overlappingSlots.length} khung giờ rảnh`);
  }
  const summary =
    summaryParts.length > 0
      ? summaryParts.join(' & ')
      : 'Cặp ghép bổ trợ chủ đề mới cùng đợt showcase';

  return {
    score,
    breakdown: {
      similarity: Math.round(similarity * 100) / 100,
      slotOverlap: Math.round(slotOverlap * 100) / 100,
      sharedTags,
      sharedTagLabels,
      overlappingSlotKeys: overlappingSlots.map((s) => s.id),
      overlappingSlotLabels: overlappingSlots.map((s) => s.shortLabel),
      summary,
    },
  };
}

/**
 * Deterministic 1-1 greedy matching within a single batch (FR-05).
 * - Each participant appears at most once.
 * - Handles odd N cleanly (always creates floor(N/2) pairs; never hard-blocks into unpaired).
 * - Applies cross-class & Privacy Shield as a soft preference: pairs from different classes
 *   are prioritized first, falling back smoothly to same-class pairs when no other option remains.
 */
export function runBatchMatching({ batchId, batchCode = 'FTU', participants = [] }) {
  const validParticipants = [...participants]
    .filter((p) => p && p.id)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));

  if (validParticipants.length < 2) {
    return {
      matches: [],
      unpairedIds: validParticipants.map((p) => p.id),
    };
  }

  const candidatePairs = [];
  for (let i = 0; i < validParticipants.length; i += 1) {
    for (let j = i + 1; j < validParticipants.length; j += 1) {
      const a = validParticipants[i];
      const b = validParticipants[j];

      const preferenceTier = getClassPreferenceTier(a.profile_data, b.profile_data);
      const { score, breakdown } = calculatePairCompatibility(batchId, a, b);
      candidatePairs.push({
        participant_a_id: a.id,
        participant_b_id: b.id,
        preference_tier: preferenceTier,
        compatibility_score: score,
        score_breakdown: breakdown,
      });
    }
  }

  // Deterministic sort: preferred class tier first -> highest score -> more overlapping slots -> stable ID order
  candidatePairs.sort((p1, p2) => {
    if (p1.preference_tier !== p2.preference_tier) {
      return p1.preference_tier - p2.preference_tier;
    }
    if (p2.compatibility_score !== p1.compatibility_score) {
      return p2.compatibility_score - p1.compatibility_score;
    }
    const slotsDiff =
      (p2.score_breakdown.overlappingSlotKeys?.length || 0) -
      (p1.score_breakdown.overlappingSlotKeys?.length || 0);
    if (slotsDiff !== 0) return slotsDiff;
    const cmpA = String(p1.participant_a_id).localeCompare(String(p2.participant_a_id));
    if (cmpA !== 0) return cmpA;
    return String(p1.participant_b_id).localeCompare(String(p2.participant_b_id));
  });

  const matchedIds = new Set();
  const selectedMatches = [];
  const cleanCode = String(batchCode || 'FTU')
    .replace(/[^A-Z0-9-]/gi, '')
    .toUpperCase()
    .slice(0, 14);

  for (const pair of candidatePairs) {
    if (
      matchedIds.has(pair.participant_a_id) ||
      matchedIds.has(pair.participant_b_id)
    ) {
      continue;
    }
    matchedIds.add(pair.participant_a_id);
    matchedIds.add(pair.participant_b_id);

    const pairNumber = String(selectedMatches.length + 1).padStart(2, '0');
    selectedMatches.push({
      batch_id: batchId,
      participant_a_id: pair.participant_a_id,
      participant_b_id: pair.participant_b_id,
      compatibility_score: pair.compatibility_score,
      score_breakdown: pair.score_breakdown,
      recognition_code: `${cleanCode}-${pairNumber}`,
    });
  }

  const unpairedIds = validParticipants
    .filter((p) => !matchedIds.has(p.id))
    .map((p) => p.id);

  return {
    matches: selectedMatches,
    unpairedIds,
  };
}
