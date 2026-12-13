import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const accountRole = pgEnum('account_role', ['student', 'admin'])
export const equipmentKind = pgEnum('equipment_kind', ['item', 'kit'])
export const equipmentCondition = pgEnum('equipment_condition', ['usable', 'defective', 'awaiting_approval'])
export const reservationStatus = pgEnum('reservation_status', [
  'pending', 'refused', 'confirmed', 'active', 'returned', 'cancelled',
])
export const checkKind = pgEnum('check_kind', ['handover', 'return'])
export const repairStatus = pgEnum('repair_status', ['reported', 'awaiting_approval', 'approved', 'rejected'])
export const reviewKind = pgEnum('review_kind', ['equipment', 'student'])
export const notificationKind = pgEnum('notification_kind', [
  'reservation_requested', 'reservation_confirmed', 'reservation_refused',
  'reservation_at_risk', 'reservation_cancelled', 'return_reminder', 'review_requested',
])

export const users = pgTable('users', {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull(),
  passwordHash: text('password_hash').notNull(),
  role: accountRole().default('student').notNull(),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex('users_email_lower_unique').on(sql`lower(${table.email})`),
  check('users_email_trimmed', sql`${table.email} = btrim(${table.email}) AND ${table.email} <> ''`),
])

export const profiles = pgTable('profiles', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  institution: text().notNull(),
  program: text(),
  phone: text(),
})

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
}, (table) => [
  index('sessions_user_idx').on(table.userId),
  check('sessions_valid_expiry', sql`${table.expiresAt} > ${table.createdAt}`),
])

export const authRateLimits = pgTable('auth_rate_limits', {
  bucketHash: text('bucket_hash').primaryKey(),
  attempts: integer().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (table) => [
  index('auth_rate_limits_expiry_idx').on(table.expiresAt),
  check('auth_rate_limits_positive_attempts', sql`${table.attempts} > 0`),
])

export const passwordResetTokens = pgTable('password_reset_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
}, (table) => [
  index('password_reset_tokens_user_idx').on(table.userId),
  check('password_reset_tokens_valid_expiry', sql`${table.expiresAt} > ${table.createdAt}`),
  check('password_reset_tokens_valid_usage', sql`${table.usedAt} >= ${table.createdAt} AND ${table.usedAt} < ${table.expiresAt}`),
])

export const equipment = pgTable('equipment', {
  id: uuid().defaultRandom().primaryKey(),
  ownerId: uuid('owner_id').notNull().references(() => users.id),
  slug: text().notNull().unique(),
  name: text().notNull(),
  category: text().notNull(),
  kind: equipmentKind().default('item').notNull(),
  description: text().notNull(),
  pricePerDayCents: integer('price_per_day_cents').notNull(),
  condition: equipmentCondition().default('usable').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  imageKey: text('image_key'),
  location: text(),
  specs: jsonb().$type<Record<string, string>>().default({}).notNull(),
  accessories: text().array().default(sql`ARRAY[]::text[]`).notNull(),
  kitComponents: jsonb('kit_components').$type<{ name: string; quantity: number }[]>().default([]).notNull(),
}, (table) => [
  unique('equipment_id_owner_unique').on(table.id, table.ownerId),
  index('equipment_owner_idx').on(table.ownerId),
  index('equipment_published_category_idx').on(table.category).where(sql`${table.publishedAt} IS NOT NULL`),
  check('equipment_non_negative_price', sql`${table.pricePerDayCents} >= 0`),
  check('equipment_valid_slug', sql`${table.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
  check('equipment_specs_object', sql`jsonb_typeof(${table.specs}) = 'object'`),
  check('equipment_kit_components_shape', sql`
    jsonb_typeof(${table.kitComponents}) = 'array'
    AND (${table.kind} = 'kit' OR ${table.kitComponents} = '[]'::jsonb)
  `),
])

export const reservations = pgTable('reservations', {
  id: uuid().defaultRandom().primaryKey(),
  equipmentId: uuid('equipment_id').notNull(),
  ownerId: uuid('owner_id').notNull(),
  borrowerId: uuid('borrower_id').notNull().references(() => users.id),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  endDate: date('end_date', { mode: 'string' }).notNull(),
  dailyRateCents: integer('daily_rate_cents').notNull(),
  totalCents: integer('total_cents').notNull(),
  status: reservationStatus().default('pending').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  handedOverAt: timestamp('handed_over_at', { withTimezone: true }),
  returnedAt: timestamp('returned_at', { withTimezone: true }),
  cancellationReason: text('cancellation_reason'),
}, (table) => [
  foreignKey({
    name: 'reservations_equipment_owner_fk',
    columns: [table.equipmentId, table.ownerId],
    foreignColumns: [equipment.id, equipment.ownerId],
  }),
  unique('reservations_id_equipment_unique').on(table.id, table.equipmentId),
  index('reservations_equipment_owner_idx').on(table.equipmentId, table.ownerId),
  index('reservations_owner_status_idx').on(table.ownerId, table.status),
  index('reservations_borrower_status_idx').on(table.borrowerId, table.status),
  uniqueIndex('reservations_one_active_per_equipment').on(table.equipmentId).where(sql`${table.status} = 'active'`),
  check('reservations_distinct_participants', sql`${table.ownerId} <> ${table.borrowerId}`),
  check('reservations_valid_dates', sql`
    isfinite(${table.startDate}) AND isfinite(${table.endDate}) AND ${table.startDate} < ${table.endDate}
  `),
  check('reservations_valid_total', sql`
    ${table.dailyRateCents} >= 0 AND CASE
      WHEN isfinite(${table.startDate}) AND isfinite(${table.endDate})
      THEN ${table.totalCents} = (${table.endDate} - ${table.startDate})::bigint * ${table.dailyRateCents}
      ELSE false
    END
  `),
  check('reservations_lifecycle_timestamps', sql`
    (${table.handedOverAt} IS NOT NULL) = (${table.status} IN ('active', 'returned'))
    AND (${table.returnedAt} IS NOT NULL) = (${table.status} = 'returned')
    AND (${table.returnedAt} IS NULL OR ${table.returnedAt} >= ${table.handedOverAt})
  `),
  check('reservations_valid_cancellation_reason', sql`
    CASE WHEN ${table.status} = 'cancelled'
      THEN ${table.cancellationReason} IS NOT NULL AND btrim(${table.cancellationReason}) <> ''
      ELSE ${table.cancellationReason} IS NULL
    END
  `),
])

export const equipmentChecks = pgTable('equipment_checks', {
  id: uuid().defaultRandom().primaryKey(),
  reservationId: uuid('reservation_id').notNull().references(() => reservations.id),
  checkedById: uuid('checked_by_id').notNull().references(() => users.id),
  kind: checkKind().notNull(),
  notes: text().notNull(),
  accessoryNotes: text('accessory_notes'),
  anomaly: text(),
  accepted: boolean().notNull(),
  checkedAt: timestamp('checked_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('equipment_checks_reservation_idx').on(table.reservationId, table.checkedAt),
  index('equipment_checks_author_idx').on(table.checkedById),
  uniqueIndex('equipment_checks_one_accepted_handover').on(table.reservationId)
    .where(sql`${table.kind} = 'handover' AND ${table.accepted}`),
])

export const checkPhotos = pgTable('check_photos', {
  id: uuid().defaultRandom().primaryKey(),
  checkId: uuid('check_id').notNull().references(() => equipmentChecks.id),
  privateBlobKey: text('private_blob_key').notNull().unique(),
  contentType: text('content_type'),
  contents: customType<{ data: Buffer }>({ dataType: () => 'bytea' })(),
}, (table) => [
  index('check_photos_check_idx').on(table.checkId),
  check('check_photos_content_valid', sql`
    (${table.contents} IS NULL AND ${table.contentType} IS NULL)
    OR (${table.contentType} IS NOT NULL AND ${table.contents} IS NOT NULL
      AND ${table.contentType} IN ('image/jpeg', 'image/png', 'image/webp')
      AND octet_length(${table.contents}) BETWEEN 1 AND 1048576)
  `),
])

export const repairs = pgTable('repairs', {
  id: uuid().defaultRandom().primaryKey(),
  equipmentId: uuid('equipment_id').notNull().references(() => equipment.id),
  reservationId: uuid('reservation_id'),
  reportedById: uuid('reported_by_id').notNull().references(() => users.id),
  defectNote: text('defect_note').notNull(),
  status: repairStatus().default('reported').notNull(),
  reportedAt: timestamp('reported_at', { withTimezone: true }).defaultNow().notNull(),
  repairedAt: timestamp('repaired_at', { withTimezone: true }),
  repairNote: text('repair_note'),
  decidedById: uuid('decided_by_id').references(() => users.id),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  decisionNote: text('decision_note'),
}, (table) => [
  foreignKey({
    name: 'repairs_reservation_equipment_fk',
    columns: [table.reservationId, table.equipmentId],
    foreignColumns: [reservations.id, reservations.equipmentId],
  }),
  index('repairs_equipment_reported_idx').on(table.equipmentId, table.reportedAt),
  index('repairs_reservation_equipment_idx').on(table.reservationId, table.equipmentId),
  index('repairs_reporter_idx').on(table.reportedById),
  index('repairs_reviewer_idx').on(table.decidedById),
  check('repairs_valid_lifecycle', sql`
    (${table.repairedAt} IS NOT NULL) = (${table.status} <> 'reported')
    AND (${table.decidedById} IS NOT NULL) = (${table.status} IN ('approved', 'rejected'))
    AND (${table.decidedAt} IS NOT NULL) = (${table.decidedById} IS NOT NULL)
    AND (${table.repairedAt} IS NULL OR ${table.repairedAt} >= ${table.reportedAt})
    AND (${table.decidedAt} IS NULL OR ${table.decidedAt} >= ${table.repairedAt})
  `),
])

export const reviews = pgTable('reviews', {
  id: uuid().defaultRandom().primaryKey(),
  reservationId: uuid('reservation_id').notNull(),
  equipmentId: uuid('equipment_id').notNull(),
  authorId: uuid('author_id').notNull().references(() => users.id),
  reviewedUserId: uuid('reviewed_user_id').references(() => users.id),
  kind: reviewKind().notNull(),
  rating: smallint().notNull(),
  comment: text(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  foreignKey({
    name: 'reviews_reservation_equipment_fk',
    columns: [table.reservationId, table.equipmentId],
    foreignColumns: [reservations.id, reservations.equipmentId],
  }),
  index('reviews_reservation_equipment_idx').on(table.reservationId, table.equipmentId),
  index('reviews_equipment_kind_idx').on(table.equipmentId, table.kind),
  index('reviews_author_idx').on(table.authorId),
  index('reviews_target_user_idx').on(table.reviewedUserId),
  uniqueIndex('reviews_unique_equipment_review').on(table.reservationId, table.authorId)
    .where(sql`${table.kind} = 'equipment'`),
  uniqueIndex('reviews_unique_student_review').on(table.reservationId, table.authorId, table.reviewedUserId)
    .where(sql`${table.kind} = 'student'`),
  check('reviews_valid_rating', sql`${table.rating} BETWEEN 1 AND 5`),
  check('reviews_valid_target', sql`
    (${table.kind} = 'equipment' AND ${table.reviewedUserId} IS NULL)
    OR (${table.kind} = 'student' AND ${table.reviewedUserId} IS NOT NULL AND ${table.authorId} <> ${table.reviewedUserId})
  `),
])

export const notifications = pgTable('notifications', {
  id: uuid().defaultRandom().primaryKey(),
  recipientId: uuid('recipient_id').notNull().references(() => users.id),
  reservationId: uuid('reservation_id').notNull().references(() => reservations.id),
  kind: notificationKind().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
}, (table) => [
  index('notifications_recipient_created_idx').on(table.recipientId, table.createdAt),
  index('notifications_reservation_idx').on(table.reservationId),
])
