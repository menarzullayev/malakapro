/**
 * Subscription updates for approvals, referral rewards and the expiry job. Every function runs inside a transaction and
 * starts by writing the user row, which makes the updates of one user wait for each other on PostgreSQL and MySQL (the
 * SQLite driver runs transactions one at a time anyway).
 *
 * The order matters on MySQL: its default isolation level reads from a snapshot taken at the first SELECT, so nothing in
 * the transaction may read before the user row is locked. updateMany is a single UPDATE there; update also SELECTs.
 */
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

/** Locks the users until the transaction ends, always in the same order so that two callers cannot block each other. */
export async function lockUsers(tx: Tx, userIds: string[]): Promise<void> {
  for (const id of [...userIds].sort()) {
    await tx.user.updateMany({ where: { id }, data: { updatedAt: new Date() } });
  }
}

export interface PremiumGrant {
  /** Written on the subscription; when absent, an active subscription keeps its tier and a new one gets the default. */
  tier?: string;
  /** New end date in milliseconds, from the current one (null: no active subscription). */
  expiry: (current: number | null, now: number) => number;
}

/** Extends the active subscription or opens a new one, and sets the flag. */
export async function grantPremium(
  tx: Tx,
  userId: string,
  { tier, expiry }: PremiumGrant,
): Promise<{ id: string; expiresAt: Date }> {
  await tx.user.updateMany({ where: { id: userId }, data: { isPremium: true } });
  const now = new Date();
  const active = await tx.subscription.findFirst({
    where: { userId, status: "active", expiresAt: { gt: now } },
    orderBy: { expiresAt: "desc" },
  });
  const expiresAt = new Date(expiry(active?.expiresAt?.getTime() ?? null, now.getTime()));
  const { id } = active
    ? await tx.subscription.update({ where: { id: active.id }, data: { tier, expiresAt } })
    : await tx.subscription.create({
        data: { userId, tier, startedAt: now, expiresAt, status: "active" },
      });
  return { id, expiresAt };
}

/** Ends the user's subscriptions that are over at `now`; clears the flag when no live one is left. */
export async function expirePremium(
  tx: Tx,
  userId: string,
  now: Date,
): Promise<{ expired: number; cleared: number }> {
  await lockUsers(tx, [userId]);
  const { count: expired } = await tx.subscription.updateMany({
    where: { userId, status: "active", expiresAt: { not: null, lt: now } },
    data: { status: "expired" },
  });
  if (expired === 0) return { expired, cleared: 0 }; // extended since the job selected it
  // Muddatsiz (expiresAt=null) yoki hali amal qiladigan aktiv obuna qolganmi?
  const live = await tx.subscription.count({
    where: { userId, status: "active", OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
  });
  if (live > 0) return { expired, cleared: 0 };
  const { count: cleared } = await tx.user.updateMany({
    where: { id: userId, isPremium: true },
    data: { isPremium: false },
  });
  return { expired, cleared };
}
