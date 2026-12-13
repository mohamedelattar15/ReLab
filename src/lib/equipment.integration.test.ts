import { randomBytes } from 'node:crypto'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from '../db/client.server'
import { reservations, users } from '../db/schema'
import { equipmentInput } from './equipment'
import {
  createEquipment, deleteEquipment, getOwnedEquipment, getPublishedEquipment,
  listCatalogue, listOwnedEquipment, reportEquipmentDefect, updateEquipment,
} from './equipment.server'

const localUrl = process.env.RELAB_TEST_DATABASE_URL
const databaseName = `relab_equipment_test_${randomBytes(8).toString('hex')}`
let admin: Client | undefined
let db: ReturnType<typeof createDatabase>
let created = false
let owner: string
let other: string

const input = equipmentInput.parse({
  name: 'Kit Arduino',
  category: 'Électronique',
  description: 'Kit de mesure de tension',
  price: '12,50',
  accessories: 'Câble',
})

describe.skipIf(!localUrl)('équipements sur PostgreSQL local', () => {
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
    const accounts = await db.insert(users).values([
      { email: 'proprietaire@example.invalid', passwordHash: 'test' },
      { email: 'autre@example.invalid', passwordHash: 'test' },
    ]).returning({ id: users.id })
    owner = accounts[0].id
    other = accounts[1].id
  }, 30_000)

  afterAll(async () => {
    try {
      await db?.$client.end()
      if (created) await admin?.query(`DROP DATABASE ${databaseName}`)
    } finally {
      await admin?.end()
    }
  }, 30_000)

  it('réserve les actions au propriétaire et garde le brouillon privé', async () => {
    const id = await createEquipment(db, owner, input)
    const item = await getOwnedEquipment(db, owner, id)
    if (!item) throw new Error('Fiche de test absente.')
    expect(await getPublishedEquipment(db, item.slug)).toBeNull()
    expect(await getOwnedEquipment(db, other, id)).toBeNull()
    expect(await listOwnedEquipment(db, other)).toEqual([])
    expect(await updateEquipment(db, other, id, { ...input, published: true })).toBe(false)
    expect(await reportEquipmentDefect(db, other, id)).toBe(false)
    expect(await deleteEquipment(db, other, id)).toBe('not_found')

    expect(await updateEquipment(db, owner, id, { ...input, name: 'Kit révisé', published: true })).toBe(true)
    const fiche = await getPublishedEquipment(db, item.slug)
    expect(fiche).toMatchObject({ name: 'Kit révisé', pricePerDayCents: 1250 })
    expect(fiche).not.toHaveProperty('ownerId')
    expect((await listCatalogue(db, 'tension', 'Électronique', 1)).items).toHaveLength(1)
    expect(await reportEquipmentDefect(db, owner, id)).toBe(true)
    expect(await updateEquipment(db, owner, id, { ...input, published: true })).toBe(true)
    expect(await getPublishedEquipment(db, item.slug)).toMatchObject({ condition: 'defective' })
    expect(await updateEquipment(db, owner, id, input)).toBe(true)
    expect(await getPublishedEquipment(db, item.slug)).toBeNull()
    expect(await deleteEquipment(db, owner, id)).toBe('deleted')
    expect(await getOwnedEquipment(db, owner, id)).toBeNull()
  })

  it('protège une fiche liée à un historique contre la suppression', async () => {
    const id = await createEquipment(db, owner, { ...input, published: true })
    await db.insert(reservations).values({
      equipmentId: id, ownerId: owner, borrowerId: other,
      startDate: '2027-01-10', endDate: '2027-01-11', dailyRateCents: 1250, totalCents: 1250,
    })
    expect(await deleteEquipment(db, owner, id)).toBe('has_history')
    expect(await getOwnedEquipment(db, owner, id)).not.toBeNull()
  })
})
