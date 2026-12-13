import { and, asc, desc, eq, gt, isNotNull, lt, or, sql } from 'drizzle-orm'
import type { createDatabase } from '../db/client.server'
import { equipment, notifications, reservations } from '../db/schema'
import { quote } from './loans'
import { reservationPeriod } from './reservations'

type Database = ReturnType<typeof createDatabase>
type Period = Pick<typeof reservations.$inferSelect, 'startDate' | 'endDate'>
type AvailabilityIssue = 'overdue' | 'conflict'
type RequestResult = { kind: 'created'; id: string } | {
  kind: 'invalid_period' | 'not_found' | 'unavailable' | 'own_equipment' | AvailabilityIssue
}
type DecisionResult = 'not_found' | 'already_decided' | 'unavailable' | AvailabilityIssue | 'confirmed' | 'refused'

const bookingEquipment = {
  id: equipment.id,
  ownerId: equipment.ownerId,
  condition: equipment.condition,
  publishedAt: equipment.publishedAt,
  pricePerDayCents: equipment.pricePerDayCents,
}
const periodFields = { startDate: reservations.startDate, endDate: reservations.endDate }
const today = sql`(statement_timestamp() AT TIME ZONE 'Africa/Casablanca')::date`
const blocksDates = sql`${reservations.status} IN ('confirmed', 'active')`
const overdue = sql<boolean>`(${reservations.status} = 'active' AND ${reservations.endDate} < ${today})`

async function checkAvailability(db: Pick<Database, 'select'>, equipmentId: string, period: Period) {
  const [blocked] = await db.select({ overdue })
    .from(reservations).where(and(eq(reservations.equipmentId, equipmentId), blocksDates, or(
      overdue,
      sql`daterange(${reservations.startDate}, ${reservations.endDate}, '[)')
        && daterange(${period.startDate}::date, ${period.endDate}::date, '[)')`,
    ))).orderBy(desc(overdue)).limit(1)
  if (!blocked) return null
  return blocked.overdue ? 'overdue' as const : 'conflict' as const
}

export async function getBlockedPeriods(db: Database, slug: string) {
  const rows = await db.select({ ...periodFields, overdue })
    .from(reservations).innerJoin(equipment, eq(reservations.equipmentId, equipment.id))
    .where(and(eq(equipment.slug, slug), isNotNull(equipment.publishedAt), blocksDates,
      or(overdue, gt(reservations.endDate, today))))
    .orderBy(asc(reservations.startDate))
  return {
    overdue: rows.some((row) => row.overdue),
    periods: rows.filter((row) => !row.overdue).map(({ startDate, endDate }) => ({ startDate, endDate })),
  }
}

export async function requestReservation(
  db: Database, borrowerId: string, slug: string, input: unknown,
): Promise<RequestResult> {
  const parsed = reservationPeriod.safeParse(input)
  if (!parsed.success) return { kind: 'invalid_period' }
  const period = parsed.data

  return db.transaction(async (tx) => {
    const [item] = await tx.select(bookingEquipment).from(equipment)
      .where(and(eq(equipment.slug, slug), isNotNull(equipment.publishedAt))).for('update')
    if (!item) return { kind: 'not_found' }
    if (item.ownerId === borrowerId) return { kind: 'own_equipment' }
    if (item.condition !== 'usable') return { kind: 'unavailable' }
    const totalCents = quote(period.startDate, period.endDate, item.pricePerDayCents)
    if (totalCents > 2_147_483_647) return { kind: 'invalid_period' }
    const issue = await checkAvailability(tx, item.id, period)
    if (issue) return { kind: issue }

    const [{ id }] = await tx.insert(reservations).values({
      equipmentId: item.id, ownerId: item.ownerId, borrowerId, ...period,
      dailyRateCents: item.pricePerDayCents, totalCents,
    }).returning({ id: reservations.id })
    await tx.insert(notifications).values({ recipientId: item.ownerId, reservationId: id, kind: 'reservation_requested' })
    return { kind: 'created', id }
  }, { isolationLevel: 'read committed' })
}

export async function decideReservation(
  db: Database, ownerId: string, reservationId: string, action: 'accept' | 'refuse',
): Promise<DecisionResult> {
  const ownedRequest = and(eq(reservations.id, reservationId), eq(reservations.ownerId, ownerId))
  try {
    return await db.transaction(async (tx) => {
      // Le verrou de la fiche précède toute lecture du statut utilisée pour décider.
      const [item] = await tx.select(bookingEquipment).from(equipment)
        .innerJoin(reservations, eq(reservations.equipmentId, equipment.id))
        .where(ownedRequest).for('update', { of: equipment })
      if (!item) return 'not_found'
      const [request] = await tx.select({
        ...periodFields, status: reservations.status, borrowerId: reservations.borrowerId,
      }).from(reservations).where(ownedRequest)
      if (!request) return 'not_found'
      if (request.status !== 'pending') return 'already_decided'

      if (action === 'accept') {
        if (!item.publishedAt || item.condition !== 'usable') return 'unavailable'
        const issue = await checkAvailability(tx, item.id, request)
        if (issue) return issue
      }

      const status = action === 'accept' ? 'confirmed' : 'refused'
      const [updated] = await tx.update(reservations).set({ status })
        .where(and(ownedRequest, eq(reservations.status, 'pending'))).returning({ id: reservations.id })
      if (!updated) return 'already_decided'
      const kind = status === 'confirmed' ? 'reservation_confirmed' : 'reservation_refused'
      const recipients = status === 'confirmed' ? [request.borrowerId, ownerId] : [request.borrowerId]
      const messages = recipients.map((recipientId): typeof notifications.$inferInsert => ({
        recipientId, reservationId, kind,
      }))
      await tx.insert(notifications).values(messages)
      return status
    }, { isolationLevel: 'read committed' })
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined
    if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === '23P01') {
      return 'conflict'
    }
    throw error
  }
}

export function listReservations(db: Database, userId: string) {
  return db.select({
    id: reservations.id,
    name: equipment.name,
    ...periodFields,
    totalCents: reservations.totalCents,
    status: reservations.status,
    incoming: sql<boolean>`${reservations.ownerId} = ${userId}::uuid`,
  }).from(reservations).innerJoin(equipment, eq(reservations.equipmentId, equipment.id))
    .where(or(eq(reservations.ownerId, userId), eq(reservations.borrowerId, userId)))
    .orderBy(desc(reservations.createdAt), desc(reservations.id))
}
