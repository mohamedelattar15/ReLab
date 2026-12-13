import { z } from 'zod'

export const photoMaxBytes = 1_048_576
export const photosPerCheck = 2
export const photosPerLoan = 6
export const photoTypes = ['image/jpeg', 'image/png', 'image/webp'] as const
export const resourceId = z.string().uuid()
const notes = z.string().trim().min(1).max(2000)
const checkFields = { notes, accessoryNotes: z.string().trim().max(2000).optional() }

export const loanCheckInput = z.discriminatedUnion('action', [
  z.object({ action: z.literal('handover'), ...checkFields }).strict(),
  z.object({ action: z.literal('return_ok'), ...checkFields }).strict(),
  z.object({ action: z.literal('anomaly'), ...checkFields, anomaly: notes }).strict(),
  z.object({ action: z.literal('return_defective'), ...checkFields, anomaly: notes }).strict(),
])

export const repairSubmission = z.object({
  note: notes,
  defect: notes.optional(),
}).strict()

export const repairDecision = z.discriminatedUnion('action', [
  z.object({ action: z.literal('approve') }).strict(),
  z.object({ action: z.literal('reject'), note: notes }).strict(),
])

export const lifecycleError = z.enum([
  'invalid_input', 'invalid_photo', 'photo_limit', 'invalid_transition', 'active_loan',
  'unavailable', 'recheck_required', 'defect_required',
])
export type LifecycleError = z.infer<typeof lifecycleError>

export const lifecycleMessage: Record<LifecycleError, string> = {
  invalid_input: 'Vérifiez les champs du formulaire.',
  invalid_photo: 'Utilisez au maximum deux photos JPEG, PNG ou WebP de 1 Mio chacune.',
  photo_limit: 'Ce prêt a atteint sa limite de six photos privées.',
  invalid_transition: 'L’état actuel ne permet pas cette action.',
  active_loan: 'Un prêt est encore en cours. Confirmez sa restitution avant la prochaine remise ou réparation.',
  unavailable: 'Le matériel est actuellement indisponible.',
  recheck_required: 'Consignez d’abord l’anomalie, puis enregistrez un nouveau contrôle.',
  defect_required: 'Décrivez le défaut à l’origine de cette réparation.',
}
