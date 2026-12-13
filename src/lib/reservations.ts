import { z } from 'zod'
import { quote } from './loans'

const civilDate = z.string().regex(/^(?!0000)\d{4}-\d{2}-\d{2}$/)

export const reservationPeriod = z.object({
  startDate: civilDate,
  endDate: civilDate,
}).strict().refine(({ startDate, endDate }) => {
  try {
    quote(startDate, endDate, 0)
    return true
  } catch {
    return false
  }
})

export const reservationDecision = z.object({
  reservationId: z.string().uuid(),
  action: z.enum(['accept', 'refuse']),
}).strict()

export const reservationError = z.enum([
  'invalid_period', 'own_equipment', 'unavailable', 'overdue', 'conflict', 'already_decided',
]).optional()
export type ReservationError = z.infer<typeof reservationError>

export const reservationErrorMessage = {
  invalid_period: 'Vérifiez les dates et le montant de la demande.',
  own_equipment: 'Vous ne pouvez pas réserver votre propre équipement.',
  unavailable: 'Cet équipement est actuellement indisponible.',
  overdue: 'Un prêt est en retard. Les nouvelles réservations sont suspendues.',
  conflict: 'Ce créneau chevauche une réservation confirmée ou un prêt en cours. Choisissez une autre période.',
  already_decided: 'Cette demande a déjà été traitée.',
}
