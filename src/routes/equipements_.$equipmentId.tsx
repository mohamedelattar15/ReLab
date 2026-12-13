import { createFileRoute, Link, notFound, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { z } from 'zod'
import { EquipmentForm } from '../components/equipment-form'
import { getDatabase } from '../db/client.server'
import { readSessionUserId } from '../lib/auth-http.server'
import { equipmentConditionLabel } from '../lib/equipment'
import { handleEquipmentChange } from '../lib/equipment-http.server'
import { getOwnedEquipment } from '../lib/equipment.server'

const loadOwnedEquipment = createServerFn({ method: 'GET' })
  .validator((value: string) => z.string().uuid().safeParse(value))
  .handler(async ({ data }) => {
    setResponseHeader('Cache-Control', 'private, no-store')
    const ownerId = await readSessionUserId()
    if (!ownerId) throw redirect({ to: '/connexion' })
    if (!data.success) throw notFound()
    const item = await getOwnedEquipment(getDatabase(), ownerId, data.data)
    if (!item) throw notFound()
    return item
  })

export const Route = createFileRoute('/equipements_/$equipmentId')({
  head: () => ({ meta: [{ title: 'Modifier un équipement · ReLab' }] }),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  validateSearch: (search): { erreur?: 'champs' | 'historique' } => ({
    erreur: search.erreur === 'champs' || search.erreur === 'historique' ? search.erreur : undefined,
  }),
  server: { handlers: { POST: ({ request, params }) => handleEquipmentChange(request, params.equipmentId) } },
  loader: ({ params }) => loadOwnedEquipment({ data: params.equipmentId }),
  staleTime: 0,
  gcTime: 0,
  notFoundComponent: () => <main className="auth-page"><h1>Fiche introuvable</h1><Link to="/equipements">Mes équipements</Link></main>,
  component: EditEquipment,
})

function EditEquipment() {
  const item = Route.useLoaderData()
  const { erreur } = Route.useSearch()
  const action = `/equipements/${item.id}`

  return (
    <main className="auth-page equipment-page">
      <Link to="/equipements">Mes équipements</Link>
      <h1>{item.name}</h1>
      <p>{equipmentConditionLabel[item.condition]}</p>
      {erreur && <p role="alert">{erreur === 'historique'
        ? 'Cette fiche est liée à un historique. Décochez la publication pour la retirer du catalogue.'
        : 'Vérifiez les champs, le tarif et la longueur des accessoires.'}</p>}
      <EquipmentForm action={action} equipment={item} />
      <section className="equipment-actions" aria-label="Actions sur la fiche">
        {item.condition === 'usable' && (
          <form method="post" action={action}>
            <button type="submit" name="action" value="defect">Signaler un défaut</button>
          </form>
        )}
        <details>
          <summary>Supprimer la fiche</summary>
          <form method="post" action={action}>
            <button type="submit" name="action" value="delete">Confirmer la suppression</button>
          </form>
        </details>
      </section>
    </main>
  )
}
