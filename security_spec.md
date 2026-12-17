# Security Specification — Personal Task Manager

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every `/users/{userId}` document and every `/users/{userId}/tasks/{taskId}` document belongs exclusively to the authenticated user whose `request.auth.uid == userId` and `email_verified == true`.
2. **Parent Existence (Master Gate)**: A task under `/users/{userId}/tasks/{taskId}` cannot be created unless the parent `/users/{userId}` document exists and its `uid` equals `request.auth.uid`.
3. **Immutable Identity & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on both create and update.
4. **No PII Enumeration**: `list` on `/users` is strictly denied (`if false`). `get` on `/users/{userId}` is restricted strictly to `isOwner(userId)`.
5. **Strict Key & Size Enforcement**: Every create and update enforces exact allowed keys (`hasOnly`) and strict field types, enums, regex patterns, and length caps.

## 2. Adversarial Payloads ("Dirty Dozen")

1. **Cross-user read**: User B requests `get(/users/userA/tasks/task1)` -> `PERMISSION_DENIED`.
2. **Cross-user list**: User B queries `list(/users/userA/tasks)` -> `PERMISSION_DENIED`.
3. **Unauthenticated access**: Anonymous/signed-out client reads or writes `/users/userA/tasks` -> `PERMISSION_DENIED`.
4. **Unverified email write**: Authenticated user with `email_verified == false` attempts create on `/users/{uid}/tasks/{id}` -> `PERMISSION_DENIED`.
5. **Identity spoofing on create**: User A creates `/users/userA/tasks/t1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
6. **Shadow field injection**: User A creates or updates task with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Owner reassignment on update**: User A updates task changing `ownerId` to `"userB"` -> `PERMISSION_DENIED`.
8. **CreatedAt tampering**: User A creates task with client timestamp `createdAt: "2020-01-01"` instead of `request.time` -> `PERMISSION_DENIED`.
9. **ID poisoning**: User A creates task at `/users/{uid}/tasks/` with 500-char or invalid symbol ID -> `PERMISSION_DENIED`.
10. **Value poisoning (oversized string)**: User A sets `title` > 160 chars or `notes` > 2000 chars -> `PERMISSION_DENIED`.
11. **Invalid enum / regex**: User A sets `status: "archived"` or `dueDate: "tomorrow"` -> `PERMISSION_DENIED`.
12. **User directory scraping**: User A attempts `list(/users)` -> `PERMISSION_DENIED`.
