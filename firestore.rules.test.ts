/**
 * Phase 0 Security Rules Verification Specification for EventCampus.
 * Verifies that all 12 Dirty Dozen attack payloads are denied by firestore.rules.
 * Run against Firebase Emulator Suite when testing rules locally:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated Read on /kegiatan', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user PII Read on /users/{otherUid}', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-Assigned kepala_sekolah Role on Create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Self-Assigned wakasek Role on Update', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow Field Injection on /kegiatan', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Identity Spoofing (ownerId != auth.uid)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'ID Poisoning (>128 chars doc ID)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Client Timestamp Forgery (createdAt != request.time)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Orphaned Subcollection Write under missing parent', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Terminal State Mutation on status == Selesai', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unbounded Array Abuse (reminderOffsets > 10)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket Query Scraping on /reminders', expected: 'PERMISSION_DENIED' },
] as const;
