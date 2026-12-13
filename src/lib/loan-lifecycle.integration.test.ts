import { randomBytes } from 'node:crypto'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { eq } from 'drizzle-orm'
import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from '../db/client.server'
import { equipment, repairs, reservations, users } from '../db/schema'
import { getLoanRecord, readCheckPhoto, recordLoanCheck } from './loan-lifecycle.server'
import { decideRepair, listRepairWork, submitRepair } from './repairs.server'

const localUrl = process.env.RELAB_TEST_DATABASE_URL
const name = `relab_lifecycle_test_${randomBytes(8).toString('hex')}`
let adminConnection: Client
let db: ReturnType<typeof createDatabase>
let connection: string
let created = false
let owner: string
let borrower: string
let admin: string
let other: string

async function fixture() {
  const [item] = await db.insert(equipment).values({
    ownerId: owner, slug: randomBytes(12).toString('hex'), name: 'Kit', category: 'Électronique',
    description: 'Matériel de TP', pricePerDayCents: 0, publishedAt: new Date(),
  }).returning()
  const [first, second] = await db.insert(reservations).values([
    { startDate: '2032-03-09', endDate: '2032-03-12' },
    { startDate: '2032-03-12', endDate: '2032-03-13' },
  ].map((period) => ({
    ...period, equipmentId: item.id, ownerId: owner, borrowerId: borrower,
    dailyRateCents: 0, totalCents: 0, status: 'confirmed' as const,
  }))).returning()
  return { item, first, second }
}

const handover = { action: 'handover', notes: 'Boîtier intact', accessoryNotes: 'Câble présent' }
const returned = { action: 'return_ok', notes: 'Boîtier intact', accessoryNotes: 'Câble rendu' }
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII=', 'base64')

describe.skipIf(!localUrl)('cycle des prêts sur PostgreSQL local', () => {
  beforeAll(async () => {
    const url = new URL(localUrl!)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.search) {
      throw new Error('Les tests exigent une URL PostgreSQL locale sans paramètres.')
    }
    url.pathname = '/postgres'
    adminConnection = new Client({ connectionString: url.href })
    await adminConnection.connect()
    await adminConnection.query(`CREATE DATABASE ${name}`)
    created = true
    url.pathname = `/${name}`
    connection = url.href
    db = createDatabase(connection)
    await migrate(db, { migrationsFolder: 'drizzle/migrations' })
    const accounts = await db.insert(users).values(['owner', 'borrower', 'admin', 'other'].map((label) => ({
      email: `${label}@example.invalid`, passwordHash: 'test', role: label === 'admin' ? 'admin' : 'student',
    }))).returning({ id: users.id })
    owner = accounts[0].id
    borrower = accounts[1].id
    admin = accounts[2].id
    other = accounts[3].id
  }, 30_000)

  afterAll(async () => {
    try {
      await db?.$client.end()
      if (created) await adminConnection.query(`DROP DATABASE ${name}`)
    } finally {
      await adminConnection?.end()
    }
  }, 30_000)

  it('enregistre les deux contrôles et bloque les transitions hors état ou hors rôle', async () => {
    const { item, first, second } = await fixture()
    expect(await recordLoanCheck(db, borrower, first.id, handover)).toBe('not_found')
    expect(await recordLoanCheck(db, owner, first.id, returned)).toBe('invalid_transition')
    expect(await recordLoanCheck(db, owner, first.id, handover)).toBe('saved')
    expect(await recordLoanCheck(db, owner, second.id, handover)).toBe('active_loan')
    expect(await recordLoanCheck(db, owner, first.id, returned)).toBe('saved')
    expect(await recordLoanCheck(db, owner, first.id, returned)).toBe('invalid_transition')
    expect(await recordLoanCheck(db, owner, second.id, handover)).toBe('saved')
    expect(await getLoanRecord(db, other, first.id)).toBeNull()
    const record = await getLoanRecord(db, borrower, first.id)
    expect(record).toMatchObject({ status: 'returned', owner: false })
    expect(record?.checks).toEqual([
      expect.objectContaining({ kind: 'handover', notes: handover.notes, accessoryNotes: handover.accessoryNotes }),
      expect.objectContaining({ kind: 'return', notes: returned.notes, accessoryNotes: returned.accessoryNotes }),
    ])
    const [stored] = await db.select().from(equipment).where(eq(equipment.id, item.id))
    expect(stored.condition).toBe('usable')
  })

  it('conserve une anomalie et ses photos privées, puis suit le refus et la nouvelle validation', async () => {
    const { item, first, second } = await fixture()
    const failed = { action: 'anomaly', notes: 'Boîtier à vérifier', anomaly: 'Connecteur cassé' }
    const defective = { action: 'return_defective', notes: 'Défaut confirmé au nouveau contrôle', anomaly: 'Connecteur cassé' }
    expect(await recordLoanCheck(db, owner, first.id, handover)).toBe('saved')
    expect(await recordLoanCheck(db, owner, first.id, defective)).toBe('recheck_required')
    expect(await recordLoanCheck(db, owner, first.id, failed, [{ contentType: 'image/png', bytes: png }])).toBe('saved')
    const record = await getLoanRecord(db, borrower, first.id)
    expect(record?.status).toBe('active')
    expect(record?.checks[1]).toMatchObject({ accepted: false, anomaly: failed.anomaly })
    const photo = record!.checks[1].photoIds[0]
    expect(await readCheckPhoto(db, other, photo)).toBeNull()
    expect((await readCheckPhoto(db, borrower, photo))?.bytes).toEqual(png)
    expect(await recordLoanCheck(db, owner, first.id, defective)).toBe('saved')
    expect(await recordLoanCheck(db, owner, second.id, handover)).toBe('unavailable')
    expect(await submitRepair(db, borrower, item.id, { note: 'Connecteur remplacé' })).toBe('not_found')
    expect(await submitRepair(db, owner, item.id, { note: 'Connecteur remplacé' })).toBe('saved')
    const [attempt] = await db.select().from(repairs).where(eq(repairs.equipmentId, item.id))
    expect(await decideRepair(db, owner, attempt.id, { action: 'approve' })).toBe('not_found')
    expect((await listRepairWork(db, admin)).queue).toEqual(expect.arrayContaining([expect.objectContaining({ id: attempt.id })]))
    expect(await decideRepair(db, admin, attempt.id, { action: 'reject', note: 'Le contact reste instable' })).toBe('saved')
    expect(await recordLoanCheck(db, owner, second.id, handover)).toBe('unavailable')
    expect(await submitRepair(db, owner, item.id, { note: 'Soudure reprise' })).toBe('saved')
    const [retry] = (await db.select().from(repairs).where(eq(repairs.equipmentId, item.id)))
      .filter(({ status }) => status === 'awaiting_approval')
    expect(await decideRepair(db, admin, retry.id, { action: 'approve' })).toBe('saved')
    expect(await decideRepair(db, admin, retry.id, { action: 'approve' })).toBe('invalid_transition')
    expect(await recordLoanCheck(db, owner, second.id, handover)).toBe('saved')
  })

  it('n’autorise qu’une remise concurrente pour deux créneaux adjacents', async () => {
    const { item, first, second } = await fixture()
    const separate = createDatabase(connection)
    try {
      const result = await Promise.all([
        recordLoanCheck(db, owner, first.id, handover),
        recordLoanCheck(separate, owner, second.id, handover),
      ])
      expect(result.sort()).toEqual(['active_loan', 'saved'])
      const rows = await db.select().from(reservations).where(eq(reservations.equipmentId, item.id))
      expect(rows.map(({ status }) => status).sort()).toEqual(['active', 'confirmed'])
    } finally {
      await separate.$client.end()
    }
  })
})
