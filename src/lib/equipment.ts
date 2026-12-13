import { z } from 'zod'

const price = z.string().trim()
  .regex(/^\d{1,8}(?:[.,]\d{1,2})?$/)
  .transform((amount) => {
    const [dirhams, fraction = ''] = amount.replace(',', '.').split('.')
    return Number(dirhams) * 100 + Number(fraction.padEnd(2, '0'))
  })
  .pipe(z.number().int().min(0).max(2_147_483_647))

export const equipmentInput = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(2000),
  price,
  accessories: z.string().max(2500).default('')
    .transform((value) => value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(120)).max(20)),
  published: z.literal('on').optional().transform((value) => value === 'on'),
}).strict()

export type EquipmentInput = z.output<typeof equipmentInput>

const dh = new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 2 })

export function equipmentPrice(cents: number) {
  return cents === 0 ? 'Gratuit' : `${dh.format(cents / 100)} DH par jour`
}

export const equipmentConditionLabel = {
  usable: 'Utilisable',
  defective: 'Indisponible (défectueux)',
  awaiting_approval: 'Indisponible (validation en attente)',
}
