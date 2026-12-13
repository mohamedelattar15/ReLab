import { describe, expect, it } from 'vitest'
import { equipmentInput } from './equipment'

const fields = {
  name: ' Multimètre ',
  category: ' Instrumentation ',
  description: ' Appareil de mesure ',
  accessories: ' Piles\n\n Cordons ',
}

describe('validation des fiches de matériel', () => {
  it('stocke le tarif en centimes et normalise les champs saisis', () => {
    expect(equipmentInput.parse({ ...fields, price: '20,05', published: 'on' })).toEqual({
      name: 'Multimètre',
      category: 'Instrumentation',
      description: 'Appareil de mesure',
      accessories: ['Piles', 'Cordons'],
      price: 2005,
      published: true,
    })
  })

  it('accepte la gratuité et refuse les tarifs incompatibles avec le schéma', () => {
    expect(equipmentInput.parse({ ...fields, price: '0' }).price).toBe(0)
    for (const price of ['-1', '1.001', '1e2', '21474836,48']) {
      expect(equipmentInput.safeParse({ ...fields, price }).success).toBe(false)
    }
  })

  it('refuse les champs obligatoires vides et toute tentative de définir le propriétaire ou l’état', () => {
    expect(equipmentInput.safeParse({ ...fields, price: '1', name: '   ' }).success).toBe(false)
    expect(equipmentInput.safeParse({ ...fields, price: '1', ownerId: 'autre' }).success).toBe(false)
    expect(equipmentInput.safeParse({ ...fields, price: '1', condition: 'usable' }).success).toBe(false)
  })
})
