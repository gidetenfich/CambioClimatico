# Security Specification — Observatorio Hídrico Zona Oeste Santa Fe

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every collection or subcollection not explicitly matched is denied for read and write.
2. **Author Identity Integrity**: Every `citizenReports` creation must bind `authorUid == request.auth.uid`, and `authorUid` and `createdAt` are immutable on update.
3. **Server Timestamp Enforcement**: `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Terminal State Locking**: Once a `citizenReports` document reaches `status == 'resuelto'`, non-admin users cannot revert or modify it.
5. **PII Isolation**: No email, phone, or residential street number is stored in `citizenReports` or `criticalPoints`. User emails reside strictly in `/users/{userId}/private/profile`, readable/writable only when `request.auth.uid == userId`.
6. **Bounded Strings & Arrays**: All strings enforce exact `.size()` bounds matching `firebase-blueprint.json`, and `blockedServices` is bounded to `<= 5` allowed service tokens.
7. **Geographic Bounding**: Coordinates (`lat`, `lng`) are constrained to the Santa Fe metropolitan West Zone bounding box (`lat` in `[-31.72, -31.55]`, `lng` in `[-60.82, -60.65]`).
8. **Verified Identity**: Write operations require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Report Create**: `authorUid: "other-user-uid"` while authenticated as `user-a`.
2. **Shadow Field Injection on Report Create**: Valid report payload plus `"isVerified": true` or `"role": "admin"`.
3. **Client Timestamp Forgery**: `createdAt` set to a client `Timestamp` differing from `request.time`.
4. **Unbounded Description Poisoning**: `description` of 1,500 characters (`> 600`).
5. **Path ID Poisoning**: Document ID `reportId` containing invalid characters (`"../../admins/x"`) or length `> 128`.
6. **Unbounded Array Injection**: `blockedServices` with 8 elements (`> 5`) or invalid item values.
7. **Terminal State Bypass**: Non-admin attempting to update a `citizenReports` doc whose existing `status == 'resuelto'`.
8. **Non-Owner Edit**: User B attempting to edit `description` or `severity` of User A's `citizenReports` doc.
9. **Immutable Field Mutation**: Author attempting to change `createdAt` or `authorUid` during an update.
10. **PII Cross-Read**: User B attempting `get` on `/users/user-a/private/profile`.
11. **Unverified Email Spoof**: Request where `email == 'jolivera538@gmail.com'` but `email_verified == false`.
12. **Blanket Query Scraping**: `list` query on `citizenReports` without matching `visibility == 'public'` or `authorUid == request.auth.uid`.
