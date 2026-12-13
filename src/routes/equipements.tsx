import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { EquipmentForm } from '../components/equipment-form'
import { getDatabase } from '../db/client.server'
import { readSessionUserId } from '../lib/auth-http.server'
import { equipmentConditionLabel, equipmentPrice } from '../lib/equipment'
import { handleCreateEquipment } from '../lib/equipment-http.server'
import { listOwnedEquipment } from '../lib/equipment.server'

const getOwnEquipment = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const ownerId = await readSessionUserId()
  if (!ownerId) throw redirect({ to: '/connexion' })
  return listOwnedEquipment(getDatabase(), ownerId)
})

export const Route = createFileRoute('/equipements')({
  head: () => ({ meta: [{ title: 'Mes équipements · ReLab' }] }),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  validateSearch: (search): { erreur?: 'champs' } => ({ erreur: search.erreur === 'champs' ? 'champs' : undefined }),
  server: { handlers: { POST: ({ request }) => handleCreateEquipment(request) } },
  loader: () => getOwnEquipment(),
  staleTime: 0,
  gcTime: 0,
  component: EquipmentManagement,
})

function EquipmentManagement() {
  const items = Route.useLoaderData()
  const { erreur } = Route.useSearch()

  return (
    <main className="auth-page equipment-page">
      <Link to="/espace">Mon espace</Link>
      <h1>Mes équipements</h1>
      {items.length === 0 ? <p>Vous n’avez pas encore créé de fiche.</p> : (
        <ul className="equipment-list">
          {items.map((item) => (
            <li key={item.id}>
              <Link to="/equipements/$equipmentId" params={{ equipmentId: item.id }}>{item.name}</Link>
              <div>{item.publishedAt ? 'Publiée' : 'Brouillon'} · {equipmentConditionLabel[item.condition]}</div>
              <div>{equipmentPrice(item.pricePerDayCents)}</div>
            </li>
          ))}
        </ul>
      )}
      <h2>Ajouter un équipement</h2>
      {erreur && <p role="alert">Vérifiez les champs, le tarif et la longueur des accessoires.</p>}
      <EquipmentForm action="/equipements" />
    </main>
  )
}
