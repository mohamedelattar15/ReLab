import { getDatabase } from '../db/client.server'
import { readForm, readSessionUserId, redirectTo, rejectCrossOrigin } from './auth-http.server'
import { reservationDecision } from './reservations'
import { decideReservation, requestReservation } from './reservations.server'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export async function handleReservationRequest(request: Request, slug: string) {
  const denied = rejectCrossOrigin(request)
  if (denied) return denied
  const userId = await readSessionUserId()
  if (!userId) return redirectTo('/connexion')
  if (slug.length > 120 || !slugPattern.test(slug)) return missingReservation()

  const result = await requestReservation(getDatabase(), userId, slug, await readForm(request, 1024))
  if (result.kind === 'created') return redirectTo('/reservations')
  if (result.kind === 'not_found') return missingReservation()
  return redirectTo(`/equipement/${slug}?erreur=${result.kind}`)
}

export async function handleReservationDecision(request: Request) {
  const denied = rejectCrossOrigin(request)
  if (denied) return denied
  const userId = await readSessionUserId()
  if (!userId) return redirectTo('/connexion')
  const input = reservationDecision.safeParse(await readForm(request, 1024))
  if (!input.success) {
    return new Response('Décision invalide.', { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  const result = await decideReservation(getDatabase(), userId, input.data.reservationId, input.data.action)
  if (result === 'not_found') return missingReservation()
  if (result === 'confirmed' || result === 'refused') return redirectTo('/reservations')
  return redirectTo(`/reservations?erreur=${result}`)
}

function missingReservation() {
  return new Response('Ressource introuvable.', { status: 404, headers: { 'Cache-Control': 'no-store' } })
}
