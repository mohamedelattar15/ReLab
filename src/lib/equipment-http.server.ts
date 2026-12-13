import { z } from 'zod'
import { getDatabase } from '../db/client.server'
import { readForm, readSessionUserId, redirectTo, rejectCrossOrigin } from './auth-http.server'
import { equipmentInput } from './equipment'
import { createEquipment, deleteEquipment, reportEquipmentDefect, updateEquipment } from './equipment.server'

const idInput = z.string().uuid()

export async function handleCreateEquipment(request: Request) {
  const denied = rejectCrossOrigin(request)
  if (denied) return denied
  const ownerId = await readSessionUserId()
  if (!ownerId) return redirectTo('/connexion')

  const input = equipmentInput.safeParse(await readForm(request, 49_152))
  if (!input.success) return redirectTo('/equipements?erreur=champs')

  const id = await createEquipment(getDatabase(), ownerId, input.data)
  return redirectTo(`/equipements/${id}`)
}

export async function handleEquipmentChange(request: Request, equipmentId: string) {
  const denied = rejectCrossOrigin(request)
  if (denied) return denied
  const ownerId = await readSessionUserId()
  if (!ownerId) return redirectTo('/connexion')
  if (!idInput.safeParse(equipmentId).success) return missingEquipment()

  const form = await readForm(request, 49_152)
  const location = `/equipements/${equipmentId}`
  if (!form) return redirectTo(`${location}?erreur=champs`)
  const { action, ...fields } = form
  const db = getDatabase()

  switch (action) {
    case 'update': {
      const input = equipmentInput.safeParse(fields)
      if (!input.success) return redirectTo(`${location}?erreur=champs`)
      return await updateEquipment(db, ownerId, equipmentId, input.data)
        ? redirectTo(location)
        : missingEquipment()
    }
    case 'defect':
      return await reportEquipmentDefect(db, ownerId, equipmentId) ? redirectTo(location) : missingEquipment()
    case 'delete': {
      const result = await deleteEquipment(db, ownerId, equipmentId)
      if (result === 'not_found') return missingEquipment()
      if (result === 'has_history') return redirectTo(`${location}?erreur=historique`)
      return redirectTo('/equipements')
    }
    default:
      return redirectTo(`${location}?erreur=champs`)
  }
}

function missingEquipment() {
  return new Response('Fiche introuvable.', { status: 404, headers: { 'Cache-Control': 'no-store' } })
}
