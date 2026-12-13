import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDatabase } from '../db/client.server'
import { equipmentConditionLabel, equipmentPrice } from '../lib/equipment'
import { getPublishedEquipment } from '../lib/equipment.server'
import { reservationError, reservationErrorMessage, type ReservationError } from '../lib/reservations'
import { handleReservationRequest } from '../lib/reservations-http.server'
import { getBlockedPeriods } from '../lib/reservations.server'

const loadEquipment = createServerFn({ method: 'GET' })
  .validator((value: string) => z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).safeParse(value))
  .handler(async ({ data }) => {
    if (!data.success) throw notFound()
    const db = getDatabase()
    const item = await getPublishedEquipment(db, data.data)
    if (!item) throw notFound()
    return { ...item, availability: await getBlockedPeriods(db, data.data) }
  })

export const Route = createFileRoute('/equipement/$slug')({
  validateSearch: (search): { erreur?: ReservationError } => ({ erreur: reservationError.safeParse(search.erreur).data }),
  server: { handlers: { POST: ({ params, request }) => handleReservationRequest(request, params.slug) } },
  loader: ({ params }) => loadEquipment({ data: params.slug }),
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? 'Équipement'} · ReLab` }] }),
  notFoundComponent: () => <main className="auth-page"><h1>Fiche introuvable</h1><Link to="/catalogue">Catalogue</Link></main>,
  component: EquipmentDetails,
})

function EquipmentDetails() {
  const item = Route.useLoaderData()
  const { erreur } = Route.useSearch()
  const { slug } = Route.useParams()

  return (
    <main className="auth-page equipment-page">
      <Link to="/catalogue">Catalogue</Link>
      <h1>{item.name}</h1>
      <dl>
        <dt>Catégorie</dt><dd>{item.category}</dd>
        <dt>Tarif</dt><dd>{equipmentPrice(item.pricePerDayCents)}</dd>
        <dt>État</dt><dd>{equipmentConditionLabel[item.condition]}</dd>
      </dl>
      <h2>Description</h2>
      <p className="equipment-description">{item.description}</p>
      {item.accessories.length > 0 && (
        <>
          <h2>Accessoires</h2>
          <ul>{item.accessories.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </>
      )}
      {Object.keys(item.specs).length > 0 && (
        <>
          <h2>Caractéristiques</h2>
          <dl>{Object.entries(item.specs).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>
        </>
      )}
      {item.kitComponents.length > 0 && (
        <>
          <h2>Composants du kit</h2>
          <ul>{item.kitComponents.map(({ name, quantity }, index) => <li key={index}>{name} × {quantity}</li>)}</ul>
        </>
      )}
      <h2>Disponibilité</h2>
      {item.availability.periods.length ? (
        <>
          <p>Créneaux bloqués, du départ inclus au retour exclu.</p>
          <ul>
            {item.availability.periods.map(({ startDate, endDate }) => (
              <li key={startDate}><time dateTime={startDate}>{startDate}</time> au <time dateTime={endDate}>{endDate}</time></li>
            ))}
          </ul>
        </>
      ) : <p>Aucun créneau bloqué à venir.</p>}
      {erreur && <p role="alert">{reservationErrorMessage[erreur]}</p>}
      {item.condition !== 'usable' ? (
        <p>Les demandes sont suspendues tant que le matériel est indisponible.</p>
      ) : item.availability.overdue ? (
        <p>{reservationErrorMessage.overdue}</p>
      ) : (
        <>
          <h2>Demander une réservation</h2>
          <p>Un compte est requis. Le tarif s’applique à chaque jour à partir du départ, jusqu’à la date de retour exclue.</p>
          <form className="auth-form" method="post" action={`/equipement/${slug}`}>
            <label htmlFor="start-date">Date de départ</label>
            <input id="start-date" name="startDate" type="date" required />
            <label htmlFor="end-date">Date de retour</label>
            <input id="end-date" name="endDate" type="date" required />
            <button type="submit">Envoyer la demande</button>
          </form>
        </>
      )}
    </main>
  )
}
