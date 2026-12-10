# DISCover NCCU — Security Specification & Payload-First Security TDD

## 1. Data Invariants
1. **PII Isolation**: Private user data (`fullName`, `email`, `studentId`) is strictly isolated at `/users/{userId}/private/account` and readable/writable ONLY by `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. **Master Gate for Team Subcollections**: Team chat messages (`/teams/{teamId}/messages/{messageId}`), peer reviews (`/teams/{teamId}/peerReviews/{reviewId}`), and pulse checks (`/teams/{teamId}/pulseResponses/{responseId}`) require live membership verification via `exists(/databases/$(database)/documents/teams/$(teamId)/members/$(request.auth.uid))`.
3. **Immutable Ownership & Timestamps**: `userId`, `ownerId`, `leaderId`, `senderId`, `reviewerId`, and `createdAt` can never be mutated after creation. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
4. **Terminal State Locking**: Once a `teamRequest` reaches `ACCEPTED`, `DECLINED`, `WITHDRAWN`, or `EXPIRED`, or once a `coupon` reaches `REDEEMED` / `EXPIRED`, or once a `team` reaches `projectStatus == 'COMPLETED'`, no further state transitions are permitted.
5. **Query Enforcer**: Every `allow list` rule evaluates `resource.data` directly (no `get()`/`exists()` inside `allow list`, no blanket `allow list: if isSignedIn()`).
6. **Strict Schema & Size Guards**: Every document enforces `keys().hasAll(...) && keys().hasOnly(...)`, path ID regex `^[a-zA-Z0-9_\-]+$`, string `.size()` ceilings, and bounded array `.size()` + first-element type checks.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return `PERMISSION_DENIED`)
1. **PII Blanket Read**: User B attempts `get(/users/userA/private/account)`.
2. **Ghost Field / Shadow Update**: User A writes `/users/userA/private/account` with extra `"isAdmin": true`.
3. **Identity Spoofing on Profile**: User B attempts to create `/publicProfiles/userA` with `userId: "userA"`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/teams/team_1`.
5. **Path ID Poisoning**: User A attempts to create `/teams/bad$id!!with..invalid` or a 200-char ID.
6. **Client Timestamp Forgery**: User A attempts to create `/teams/team_1` with client-supplied `createdAt` instead of `request.time`.
7. **Orphaned Team Message (Master Gate Bypass)**: Non-member User C attempts to create `/teams/team_1/messages/msg_1`.
8. **Private Peer Review Snooping**: Team member User B attempts to `get` User A's peer review at `/teams/team_1/peerReviews/rev_A`.
9. **Terminal State Re-Open**: Recipient tries to update a `DECLINED` `teamRequest` back to `ACCEPTED`.
10. **Sender Accepting Own Request**: Sender tries to update `teamRequests/req_1` status from `PENDING` to `ACCEPTED`.
11. **Value Poisoning on Whitelisted Key**: Leader updates `/teams/team_1` `teamName` with a 10,000-character string or boolean.
12. **Unbounded Array Exhaustion**: User A updates `/publicProfiles/userA` with 25 entries in `hardSkillIds` (limit: 20) or an integer element `[123]`.
