import { createHmac, randomBytes } from 'node:crypto'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { createDatabase } from '../db/client.server'
import { authRateLimits, profiles, sessions, users } from '../db/schema'
import { dummyPasswordHash, hashPassword, tokenHash, verifyPassword } from './auth-crypto.server'

type Database = ReturnType<typeof createDatabase>

export const sessionLifetimeSeconds = 7 * 24 * 60 * 60
const rateWindow = sql`now() + interval '15 minutes'`

export async function registerAccount(db: Database, input: {
  email: string
  password: string
  firstName: string
  lastName: string
  institution: string
}): Promise<boolean> {
  const passwordHash = await hashPassword(input.password)

  return db.transaction(async (tx) => {
    const [user] = await tx.insert(users)
      .values({ email: input.email, passwordHash })
      .onConflictDoNothing()
      .returning({ id: users.id })
    if (!user) return false

    await tx.insert(profiles).values({
      userId: user.id,
      firstName: input.firstName,
      lastName: input.lastName,
      institution: input.institution,
    })
    return true
  })
}

export async function loginAccount(
  db: Database,
  email: string,
  password: string,
  previousToken: string | null,
): Promise<string | null> {
  const [user] = await db.select({ id: users.id, hash: users.passwordHash })
    .from(users)
    .where(eq(sql`lower(${users.email})`, email))
    .limit(1)
  const valid = await verifyPassword(password, user?.hash ?? dummyPasswordHash)
  if (!user || !valid) return null

  const token = randomBytes(32).toString('base64url')
  await db.transaction(async (tx) => {
    if (previousToken) {
      await tx.update(sessions).set({ revokedAt: sql`now()` })
        .where(and(eq(sessions.tokenHash, tokenHash(previousToken)), isNull(sessions.revokedAt)))
    }
    await tx.insert(sessions).values({
      tokenHash: tokenHash(token),
      userId: user.id,
      expiresAt: sql`now() + ${sessionLifetimeSeconds} * interval '1 second'`,
    })
  })
  return token
}

export async function revokeSession(db: Database, token: string) {
  await db.update(sessions).set({ revokedAt: sql`now()` })
    .where(and(eq(sessions.tokenHash, tokenHash(token)), isNull(sessions.revokedAt)))
}

function activeSession(token: string) {
  return and(eq(sessions.tokenHash, tokenHash(token)), isNull(sessions.revokedAt), sql`${sessions.expiresAt} > now()`)
}

export async function getSessionUserId(db: Database, token: string) {
  const [session] = await db.select({ userId: sessions.userId }).from(sessions)
    .where(activeSession(token)).limit(1)
  return session?.userId ?? null
}

export async function getSessionProfile(db: Database, token: string) {
  const [profile] = await db.select({
    email: users.email,
    firstName: profiles.firstName,
    lastName: profiles.lastName,
    institution: profiles.institution,
  })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(activeSession(token))
    .limit(1)

  return profile ?? null
}

export async function allowAuthAttempt(db: Database, key: string, secret: string, limit: number) {
  const bucketHash = createHmac('sha256', secret).update(`rate:${key}`).digest('hex')
  const expired = sql`${authRateLimits.expiresAt} <= now()`
  const [bucket] = await db.insert(authRateLimits).values({ bucketHash, attempts: 1, expiresAt: rateWindow })
    .onConflictDoUpdate({
      target: authRateLimits.bucketHash,
      set: {
        attempts: sql`CASE WHEN ${expired} THEN 1 ELSE ${authRateLimits.attempts} + 1 END`,
        expiresAt: sql`CASE WHEN ${expired} THEN ${rateWindow} ELSE ${authRateLimits.expiresAt} END`,
      },
      setWhere: sql`${expired} OR ${authRateLimits.attempts} < ${limit}`,
    })
    .returning({ attempts: authRateLimits.attempts })
  return bucket !== undefined
}

export async function clearExpiredAuthAttempts(db: Database) {
  await db.delete(authRateLimits).where(sql`${authRateLimits.expiresAt} < now() - interval '1 day'`)
}
