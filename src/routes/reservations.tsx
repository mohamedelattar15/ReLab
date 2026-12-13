import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { getDatabase } from '../db/client.server'
import { readSessionUserId } from '../lib/auth-http.server'
import { reservationError, reservationErrorMessage, type ReservationError } from '../lib/reservations'
import { handleReservationDecision } from '../lib/reservations-http.server'
import { listReservations } from '../lib/reservations.server'

const loadReservations = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const userId = await readSessionUserId()
  if (!userId) throw redirect({ to: '/connexion' })
  return listReservations(getDatabase(), userId)
})

export const Route = createFileRoute('/reservations')({
  head: () => ({ meta: [{ title: 'Mes réservations · ReLab' }] }),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  validateSearch: (search): { erreur?: ReservationError } => ({ erreur: reservationError.safeParse(search.erreur).data }),
  server: { handlers: { POST: ({ request }) => handleReservationDecision(request) } },
  loader: () => loadReservations(),
  staleTime: 0,
  gcTime: 0,
  component: Reservations,
})

const statusLabel = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  refused: 'Refusée',
  active: 'En cours',
  returned: 'Restituée',
  cancelled: 'Annulée',
}
const amount = new Intl.NumberFormat('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
type Reservation = Awaited<ReturnType<typeof listReservations>>[number]

function ReservationList({ items }: { items: Reservation[] }) {
  if (items.length === 0) return <p>Aucune demande.</p>
  return (
    <ul className="equipment-list">
      {items.map((item) => (
        <li key={item.id}>
          <h3>{item.name}</h3>
          <p>Du <time dateTime={item.startDate}>{item.startDate}</time> au <time dateTime={item.endDate}>{item.endDate}</time> (retour exclu)</p>
          <p>{item.totalCents === 0 ? 'Gratuit' : `${amount.format(item.totalCents / 100)} DH`} · {statusLabel[item.status]}</p>
          {item.incoming && item.status === 'pending' && (
            <form className="equipment-actions" method="post" action="/reservations">
              <input type="hidden" name="reservationId" value={item.id} />
              <button type="submit" name="action" value="accept" aria-label={`Accepter ${item.name}, du ${item.startDate} au ${item.endDate}`}>Accepter</button>
              <button type="submit" name="action" value="refuse" aria-label={`Refuser ${item.name}, du ${item.startDate} au ${item.endDate}`}>Refuser</button>
            </form>
          )}
        </li>
      ))}
    </ul>
  )
}

function Reservations() {
  const items = Route.useLoaderData()
  const { erreur } = Route.useSearch()
  return (
    <main className="auth-page equipment-page">
      <Link to="/espace">Mon espace</Link>
      <h1>Mes réservations</h1>
      {erreur && <p role="alert">{reservationErrorMessage[erreur]}</p>}
      <h2>Demandes reçues</h2>
      <ReservationList items={items.filter((item) => item.incoming)} />
      <h2>Demandes envoyées</h2>
      <ReservationList items={items.filter((item) => !item.incoming)} />
    </main>
  )
}
