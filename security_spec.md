# NUVORA AI Security Specification (Phase 0)

## Data Invariants
1. User profile documents (`users/{userId}`) contain PII (`email`) and are strictly readable and writable only by the owning verified user (`request.auth.uid == userId`).
2. User subcollections (`savedObjects`, `savedTransformations`, `activities`, `favorites`) inherit owner isolation from `{userId}` and require `ownerId == request.auth.uid`.
3. Public `marketplaceListings` never store email addresses, phone numbers, or street addresses; only `sellerDisplayName`, `location` (city/region label), and item details are stored.
4. `marketplaceListings` status cannot transition back from `removed` to `available` (terminal state lock on `removed`).
5. Every inquiry under `marketplaceListings/{listingId}/inquiries/{inquiryId}` verifies the parent listing exists and matches `sellerId` on create; only the sender or seller may read an inquiry.
6. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of `/users/alice`** — blocked by `isSignedIn() && isOwner(userId)`.
2. **Cross-user read of `/users/alice`** by `bob` — blocked by `isOwner(userId)`.
3. **Owner spoofing on `savedObjects` create** (`ownerId: "victim"` while auth is `bob`) — blocked by `incoming().ownerId == request.auth.uid`.
4. **Shadow field injection on `users/bob` update** (`{ isAdmin: true }`) — blocked by `affectedKeys().hasOnly(...)`.
5. **Poisoned 1.5KB document ID on `marketplaceListings`** — blocked by `isValidId(listingId)`.
6. **Negative or extreme price on listing create** (`priceUsd: -50`) — blocked by `data.priceUsd >= 0 && data.priceUsd <= 100000`.
7. **Forged client timestamp** (`createdAt: 2020-01-01`) — blocked by `incoming().createdAt == request.time`.
8. **Cross-user listing edit/delete** (`bob` editing `alice`'s listing) — blocked by `existing().sellerId == request.auth.uid`.
9. **Seller impersonation on inquiry create** (`senderId: "alice"` while auth is `bob`) — blocked by `incoming().senderId == request.auth.uid`.
10. **Third-party read of listing inquiry** (`charlie` reading `bob -> alice` inquiry) — blocked by `senderId/sellerId` check.
11. **Re-opening a removed listing** (`status: 'removed' -> 'available'`) — blocked by terminal state lock.
12. **Blanket unverified account write** (`email_verified: false`) — blocked by `isVerifiedUser()`.
