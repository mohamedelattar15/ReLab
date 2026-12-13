import { randomBytes } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from '../db/client.server'
import { equipment, notifications, reservations, users } from '../db/schema'
import { decideReservation, getBlockedPeriods, listReservations, requestReservation } from './reservations.server'

const localUrl = process.env.RELAB_TEST_DATABASE_URL
const databaseName = `relab_booking_test_${randomBytes(8).toString('hex')}`
let admin: Client | undefined
let db: ReturnType<typeof createDatabase>
let databaseUrl: URL
let created = false
let owner: string
let borrower: string
let other: string

async function newEquipment() {
  const slug = `kit-${randomBytes(8).toString('hex')}`
  const [item] = await db.insert(equipment).values({
    slug, ownerId: owner, name: 'Kit', description: 'Kit de TP', category: 'Électronique',
    pricePerDayCents: 1250, publishedAt: new Date(),
  }).returning({ id: equipment.id, slug: equipment.slug })
  return item
}

async function pending(slug: string, userId = borrower, startDate = '2032-03-09', endDate = '2032-03-12') {
  const result = await requestReservation(db, userId, slug, { startDate, endDate })
  if (result.kind !== 'created') throw new Error(`Demande refusée : ${result.kind}`)
  return result.id
}

describe.skipIf(!localUrl)('réservations sur PostgreSQL local', () => {
  beforeAll(async () => {
    databaseUrl = new URL(localUrl!)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname) || databaseUrl.search) {
      throw new Error('Les tests exigent une URL PostgreSQL locale sans paramètres.')
    }
    databaseUrl.pathname = '/postgres'
    admin = new Client({ connectionString: databaseUrl.href })
    await admin.connect()
    await admin.query(`CREATE DATABASE ${databaseName}`)
    created = true
    databaseUrl.pathname = `/${databaseName}`
    db = createDatabase(databaseUrl.href)
    await migrate(db, { migrationsFolder: 'drizzle/migrations' })
    const accounts = await db.insert(users).values(['owner', 'borrower', 'other'].map((name) => ({
      email: `${name}@example.invalid`, passwordHash: 'test',
    }))).returning({ id: users.id })
    owner = accounts[0].id
    borrower = accounts[1].id
    other = accounts[2].id
  }, 30_000)

  afterAll(async () => {
    try {
      await db?.$client.end()
      if (created) await admin?.query(`DROP DATABASE ${databaseName}`)
    } finally {
      await admin?.end()
    }
  }, 30_000)

  it('valide les dates, préserve le tarif et réserve les décisions au propriétaire', async () => {
    const item = await newEquipment()
    for (const startDate of ['2032-02-30', '2032-03-12', '2032-03-13', '0000-03-09']) {
      expect(await requestReservation(db, borrower, item.slug, { startDate, endDate: '2032-03-12' }))
        .toEqual({ kind: 'invalid_period' })
    }
    expect(await requestReservation(db, owner, item.slug, { startDate: '2032-03-09', endDate: '2032-03-12' }))
      .toEqual({ kind: 'own_equipment' })
    const first = await pending(item.slug)
    const second = await pending(item.slug)
    expect(await getBlockedPeriods(db, item.slug)).toEqual({ periods: [], overdue: false })
    expect(await decideReservation(db, borrower, first, 'accept')).toBe('not_found')
    expect(await listReservations(db, other)).toEqual([])
    await db.$client.query('UPDATE equipment SET price_per_day_cents = 1500 WHERE id = $1', [item.id])
    expect(await decideReservation(db, owner, first, 'refuse')).toBe('refused')
    expect(await decideReservation(db, owner, first, 'accept')).toBe('already_decided')
    expect(await decideReservation(db, owner, second, 'accept')).toBe('confirmed')
    const adjacent = await pending(item.slug, borrower, '2032-03-12', '2032-03-13')
    expect(await decideReservation(db, owner, adjacent, 'accept')).toBe('confirmed')
    expect(await requestReservation(db, borrower, item.slug, { startDate: '2032-03-10', endDate: '2032-03-13' }))
      .toEqual({ kind: 'conflict' })
    expect(await listReservations(db, borrower)).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: first, status: 'refused', incoming: false, totalCents: 3750 }),
      expect.objectContaining({ id: second, status: 'confirmed', incoming: false, totalCents: 3750 }),
      expect.objectContaining({ id: adjacent, status: 'confirmed', incoming: false, totalCents: 1500 }),
    ]))
    expect(await getBlockedPeriods(db, item.slug)).toEqual({
      periods: [
        { startDate: '2032-03-09', endDate: '2032-03-12' },
        { startDate: '2032-03-12', endDate: '2032-03-13' },
      ],
      overdue: false,
    })
    expect(await db.select().from(notifications)).toEqual(expect.arrayContaining([
      expect.objectContaining({ reservationId: first, recipientId: owner, kind: 'reservation_requested' }),
      expect.objectContaining({ reservationId: first, recipientId: borrower, kind: 'reservation_refused' }),
      expect.objectContaining({ reservationId: second, recipientId: borrower, kind: 'reservation_confirmed' }),
      expect.objectContaining({ reservationId: second, recipientId: owner, kind: 'reservation_confirmed' }),
    ]))
  })

  it('bloque la confirmation si la fiche est défectueuse ou si un prêt est en retard', async () => {
    const defective = await newEquipment()
    const late = await newEquipment()
    const defectiveId = await pending(defective.slug)
    const lateId = await pending(late.slug)
    await db.$client.query("UPDATE equipment SET condition = 'defective' WHERE id = $1", [defective.id])
    await db.insert(reservations).values({
      equipmentId: late.id, ownerId: owner, borrowerId: borrower, startDate: '2020-01-01', endDate: '2020-01-02',
      dailyRateCents: 1250, totalCents: 1250, status: 'active', handedOverAt: new Date('2020-01-01'),
    })
    expect(await decideReservation(db, owner, defectiveId, 'accept')).toBe('unavailable')
    expect(await decideReservation(db, owner, lateId, 'accept')).toBe('overdue')
    expect((await getBlockedPeriods(db, late.slug)).overdue).toBe(true)
    expect(await decideReservation(db, owner, defectiveId, 'refuse')).toBe('refused')
  })

  it('sérialise deux confirmations concurrentes et protège aussi les écritures directes', async () => {
    const item = await newEquipment()
    const first = await pending(item.slug)
    const second = await pending(item.slug, other, '2032-03-11', '2032-03-13')
    const blocker = await db.$client.connect()
    const url = new URL(databaseUrl)
    url.searchParams.set('application_name', 'relab-confirmation-test')
    const connections = [createDatabase(url.href), createDatabase(url.href)]
    let results: ReturnType<typeof decideReservation>[] = []
    try {
      await blocker.query('BEGIN')
      await blocker.query('SELECT id FROM equipment WHERE id = $1 FOR UPDATE', [item.id])
      results = [first, second].map((id, index) => decideReservation(connections[index], owner, id, 'accept'))
      // Observe the independent backends waiting before allowing either decision to continue.
      const deadline = Date.now() + 4_000
      let waiting = 0
      while (waiting < 2 && Date.now() < deadline) {
        const { rows } = await db.$client.query<{ waiting: number }>(
          "SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND application_name = 'relab-confirmation-test' AND wait_event_type = 'Lock'",
        )
        waiting = rows[0].waiting
        if (waiting < 2) await delay(20)
      }
      expect(waiting).toBe(2)
      await blocker.query('COMMIT')
      expect((await Promise.all(results)).sort()).toEqual(['confirmed', 'conflict'])

      const records = await listReservations(db, owner)
      const loser = records.find(({ id, status }) => [first, second].includes(id) && status === 'pending')
      expect(loser).toBeDefined()
      await expect(db.$client.query("UPDATE reservations SET status = 'confirmed' WHERE id = $1", [loser?.id]))
        .rejects.toMatchObject({ code: '23P01' })
    } finally {
      await blocker.query('ROLLBACK')
      blocker.release()
      await Promise.allSettled(results)
      await Promise.all(connections.map((connection) => connection.$client.end()))
    }
  }, 15_000)
})
