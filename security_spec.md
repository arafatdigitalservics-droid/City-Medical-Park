# City Medical Park — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity & Role Isolation**:
   - Users creating `/users/{userId}` can only assign `role: 'patient'` and `uid == request.auth.uid`.
   - Only verified admins (`exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified bootstrapped runtime admin email `arafatdigitalservics@gmail.com` with `email_verified == true`) can create/modify `/admins/{adminId}`, `/services/{serviceId}`, `/doctors/{doctorId}`, `/clinicSettings/{settingId}`, or promote users.
2. **PII Isolation**:
   - `/users/{userId}/private/profile` contains phone, email, address, dateOfBirth, and medical intake fields; it is strictly accessible only to `request.auth.uid == userId` or `isAdmin()`.
   - `/appointments/{appointmentId}` and `/contactMessages/{messageId}` contain patient PII; `get` and `list` are strictly restricted to `resource.data.patientUid == request.auth.uid` (or `senderUid`) or `isAdmin()`.
3. **Referential & Workflow Integrity**:
   - An appointment cannot be created without an existing `/services/{departmentId}` document (`exists(...)`).
   - Patients can only create appointments with `status: 'pending'`, `adminNote: ''`, and `patientUid == request.auth.uid`.
   - Patients can only transition an active non-terminal appointment to `status: 'cancellation_requested'` and cannot modify `adminNote`, `patientUid`, or `createdAt`.
   - Terminal appointment states (`completed`, `cancelled`, `rejected`) are locked against patient edits; only `isAdmin()` may override.
4. **Temporal & Size Integrity**:
   - Every `createdAt` and `updatedAt` equals `request.time`.
   - Every string and array is strictly bounded by `.size()` checks matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Role Escalation**: Patient creates `/users/uid1` with `role: "admin"` -> **MUST FAIL**.
2. **Ghost Field Injection**: Patient creates appointment with extra field `isApprovedOverride: true` -> **MUST FAIL**.
3. **Cross-User PII Read**: Authenticated patient A calls `get` on `/users/patientB/private/profile` -> **MUST FAIL**.
4. **Blanket Appointment Scraping**: Authenticated patient A lists `/appointments` without `where('patientUid', '==', 'patientA')` -> **MUST FAIL**.
5. **Identity Spoofing on Booking**: Patient A creates appointment with `patientUid: "patientB"` -> **MUST FAIL**.
6. **Pre-Approved Appointment Fraud**: Patient creates appointment with `status: "approved"` -> **MUST FAIL**.
7. **Orphan Department Injection**: Patient creates appointment referencing non-existent `departmentId: "fake_dept"` -> **MUST FAIL**.
8. **Terminal State Tampering**: Patient updates a `completed` appointment to `status: "cancellation_requested"` -> **MUST FAIL**.
9. **Immutable Timestamp Backdating**: Patient creates appointment with client-supplied past `createdAt` -> **MUST FAIL**.
10. **ID Poisoning**: Client writes document with 200-char ID or invalid characters `../admin` -> **MUST FAIL**.
11. **Unverified Email Spoofing**: Client has admin email in token with `email_verified: false` -> **MUST FAIL**.
12. **Public Service Defacement**: Non-admin authenticated user attempts to update `/services/cardiology` or `/clinicSettings/main` -> **MUST FAIL**.
