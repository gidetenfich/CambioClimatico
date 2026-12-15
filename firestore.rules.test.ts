/**
 * Payload-First Security TDD specification runner for Dirty Dozen invariants.
 * Mirrors the exact constraints enforced in firestore.rules and firebase-blueprint.json.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '01_identity_spoofing',
    authUid: 'user-a',
    payload: { authorUid: 'user-b', neighborhood: 'Barranquitas' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02_shadow_field_injection',
    authUid: 'user-a',
    payload: { authorUid: 'user-a', isVerified: true, role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03_client_timestamp_forgery',
    authUid: 'user-a',
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04_unbounded_description_poisoning',
    authUid: 'user-a',
    payload: { description: 'x'.repeat(1500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05_path_id_poisoning',
    docId: '../../admins/x',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06_unbounded_array_injection',
    payload: { blockedServices: Array.from({ length: 8 }, (_, i) => `svc_${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07_terminal_state_bypass',
    existingStatus: 'resuelto',
    nextStatus: 'pendiente',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08_non_owner_edit',
    authUid: 'user-b',
    existingAuthorUid: 'user-a',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09_immutable_field_mutation',
    mutatedField: 'createdAt',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10_pii_cross_read',
    authUid: 'user-b',
    targetPath: '/users/user-a/private/profile',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11_unverified_email_spoof',
    email: 'jolivera538@gmail.com',
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12_blanket_query_scraping',
    query: 'collection(db, "citizenReports") without visibility==public',
    expected: 'PERMISSION_DENIED',
  },
] as const;
