import { randomUUID } from 'node:crypto'
import { and, asc, desc, eq, isNotNull, sql } from 'drizzle-orm'
import type { createDatabase } from '../db/client.server'
import { equipment } from '../db/schema'
import type { EquipmentInput } from './equipment'

type Database = ReturnType<typeof createDatabase>

const catalogueFields = {
  slug: equipment.slug,
  name: equipment.name,
  category: equipment.category,
  description: equipment.description,
  pricePerDayCents: equipment.pricePerDayCents,
  condition: equipment.condition,
}

const ownerFields = {
  ...catalogueFields,
  id: equipment.id,
  publishedAt: equipment.publishedAt,
  accessories: equipment.accessories,
}

const published = isNotNull(equipment.publishedAt)

function ownedBy(id: string, ownerId: string) {
  return and(eq(equipment.id, id), eq(equipment.ownerId, ownerId))
}

export async function listCatalogue(db: Database, query: string, category: string, page: number) {
  const pageSize = 24
  const rows = await db.select(catalogueFields).from(equipment)
    .where(and(
      published,
      category ? eq(equipment.category, category) : undefined,
      query ? sql`strpos(lower(concat_ws(' ', ${equipment.name}, ${equipment.description})), lower(${query})) > 0` : undefined,
    ))
    .orderBy(desc(equipment.publishedAt), asc(equipment.id))
    .limit(pageSize + 1).offset((page - 1) * pageSize)
  return { items: rows.slice(0, pageSize), hasNext: rows.length > pageSize }
}

export function listCatalogueCategories(db: Database) {
  return db.selectDistinct({ category: equipment.category }).from(equipment)
    .where(published).orderBy(asc(equipment.category))
}

export async function getPublishedEquipment(db: Database, slug: string) {
  const [item] = await db.select({
    ...catalogueFields,
    accessories: equipment.accessories,
    specs: equipment.specs,
    kitComponents: equipment.kitComponents,
  }).from(equipment).where(and(published, eq(equipment.slug, slug)))
  return item ?? null
}

export function listOwnedEquipment(db: Database, ownerId: string) {
  return db.select(ownerFields).from(equipment).where(eq(equipment.ownerId, ownerId))
    .orderBy(asc(equipment.name), asc(equipment.id))
}

export async function getOwnedEquipment(db: Database, ownerId: string, id: string) {
  const [item] = await db.select(ownerFields).from(equipment).where(ownedBy(id, ownerId))
  return item ?? null
}

export async function createEquipment(db: Database, ownerId: string, input: EquipmentInput) {
  const id = randomUUID()
  const label = input.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '')
  const slug = `${label || 'materiel'}-${id}`
  await db.insert(equipment).values({
    id,
    slug,
    ownerId,
    name: input.name,
    category: input.category,
    description: input.description,
    accessories: input.accessories,
    pricePerDayCents: input.price,
    publishedAt: input.published ? sql`now()` : null,
  })
  return id
}

export async function updateEquipment(db: Database, ownerId: string, id: string, input: EquipmentInput) {
  const [item] = await db.update(equipment).set({
    name: input.name,
    category: input.category,
    description: input.description,
    accessories: input.accessories,
    pricePerDayCents: input.price,
    publishedAt: input.published ? sql`coalesce(${equipment.publishedAt}, now())` : null,
  }).where(ownedBy(id, ownerId)).returning({ id: equipment.id })
  return item !== undefined
}

export async function reportEquipmentDefect(db: Database, ownerId: string, id: string) {
  const [item] = await db.update(equipment).set({
    condition: sql`CASE WHEN ${equipment.condition} = 'usable' THEN 'defective'::equipment_condition ELSE ${equipment.condition} END`,
  }).where(ownedBy(id, ownerId)).returning({ id: equipment.id })
  return item !== undefined
}

export async function deleteEquipment(db: Database, ownerId: string, id: string) {
  try {
    const [item] = await db.delete(equipment).where(ownedBy(id, ownerId)).returning({ id: equipment.id })
    return item ? 'deleted' : 'not_found'
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined
    if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === '23503') {
      return 'has_history'
    }
    throw error
  }
}
