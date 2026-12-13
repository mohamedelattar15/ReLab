import { randomBytes } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from '../db/client.server'
import { profiles, sessions, users } from '../db/schema'
import { tokenHash } from './auth-crypto.server'
import { allowAuthAttempt, getSessionProfile, loginAccount, registerAccount, revokeSession } from './auth.server'

const localUrl = process.env.RELAB_TEST_DATABASE_URL
const databaseName = `relab_auth_test_${randomBytes(8).toString('hex')}`
let admin: Client | undefined
let db: ReturnType<typeof createDatabase>
let created = false

const student = {
  email: 'etudiante@example.invalid',
  password: 'Une phrase de passe assez longue',
  firstName: 'Amina',
  lastName: 'Bennani',
  institution: 'Université de test',
}

describe.skipIf(!localUrl)('authentification sur PostgreSQL local', () => {
  beforeAll(async () => {
    const url = new URL(localUrl!)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.search) {
      throw new Error('Les tests exigent une URL PostgreSQL locale sans paramètres.')
    }
    url.pathname = '/postgres'
    admin = new Client({ connectionString: url.href })
    await admin.connect()
    await admin.query(`CREATE DATABASE ${databaseName}`)
    created = true
    url.pathname = `/${databaseName}`
    db = createDatabase(url.href)
    await migrate(db, { migrationsFolder: 'drizzle/migrations' })
  }, 30_000)

  afterAll(async () => {
    try {
      await db?.$client.end()
      if (created) await admin?.query(`DROP DATABASE ${databaseName}`)
    } finally {
      await admin?.end()
    }
  }, 30_000)

  it('crée un profil étudiant et rejette les doublons sans créer de profil orphelin', async () => {
    await expect(registerAccount(db, student)).resolves.toBe(true)
    await expect(registerAccount(db, { ...student, email: student.email.toUpperCase() })).resolves.toBe(false)
    const [account] = await db.select().from(users).where(eq(users.email, student.email))
    expect(account.role).toBe('student')
    expect(account.passwordHash).toMatch(/^scrypt:v1:/)
    expect(await db.select().from(profiles).where(eq(profiles.userId, account.id))).toMatchObject([
      { userId: account.id, firstName: student.firstName, institution: student.institution },
    ])
  }, 15_000)

  it('isole les profils, renouvelle la session et refuse les jetons révoqués ou expirés', async () => {
    const identity = { ...student, email: 'autre@example.invalid', firstName: 'Samir' }
    await registerAccount(db, identity)
    await expect(loginAccount(db, identity.email, 'Mauvais mot de passe', null)).resolves.toBeNull()
    const oldToken = await loginAccount(db, identity.email, identity.password, null)
    if (!oldToken) throw new Error('La connexion de test a échoué.')
    expect(await getSessionProfile(db, oldToken)).toEqual({
      email: identity.email,
      firstName: identity.firstName,
      lastName: identity.lastName,
      institution: identity.institution,
    })

    const nextToken = await loginAccount(db, identity.email, identity.password, oldToken)
    if (!nextToken) throw new Error('Le renouvellement de test a échoué.')
    expect(nextToken).not.toBe(oldToken)
    await expect(getSessionProfile(db, oldToken)).resolves.toBeNull()
    expect(await db.select({ hash: sessions.tokenHash }).from(sessions)).toContainEqual({ hash: tokenHash(nextToken) })

    await db.update(sessions).set({
      createdAt: sql`now() - interval '2 days'`,
      expiresAt: sql`now() - interval '1 day'`,
    }).where(eq(sessions.tokenHash, tokenHash(nextToken)))
    await expect(getSessionProfile(db, nextToken)).resolves.toBeNull()

    const logoutToken = await loginAccount(db, identity.email, identity.password, null)
    if (!logoutToken) throw new Error('La connexion avant déconnexion a échoué.')
    await revokeSession(db, logoutToken)
    await expect(getSessionProfile(db, logoutToken)).resolves.toBeNull()
  }, 20_000)

  it('applique atomiquement la limite de tentatives concurrentes', async () => {
    const attempts = await Promise.all(
      Array.from({ length: 6 }, () => allowAuthAttempt(db, 'login:test', 'secret de test', 3)),
    )
    expect(attempts.filter(Boolean)).toHaveLength(3)
  })
})
