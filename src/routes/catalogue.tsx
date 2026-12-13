import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDatabase } from '../db/client.server'
import { equipmentConditionLabel, equipmentPrice } from '../lib/equipment'
import { listCatalogue, listCatalogueCategories } from '../lib/equipment.server'

const catalogueSearch = z.object({
  q: z.string().trim().max(120).optional().catch(undefined),
  categorie: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
})

const loadCatalogue = createServerFn({ method: 'GET' })
  .validator(catalogueSearch)
  .handler(async ({ data }) => {
    const db = getDatabase()
    const [result, categories] = await Promise.all([
      listCatalogue(db, data.q ?? '', data.categorie ?? '', data.page ?? 1),
      listCatalogueCategories(db),
    ])
    return { ...result, categories }
  })

export const Route = createFileRoute('/catalogue')({
  head: () => ({ meta: [{ title: 'Catalogue · ReLab' }] }),
  validateSearch: (search) => catalogueSearch.parse(search),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadCatalogue({ data: deps }),
  component: Catalogue,
})

function Catalogue() {
  const { items, hasNext, categories } = Route.useLoaderData()
  const search = Route.useSearch()
  const page = search.page ?? 1

  return (
    <main className="auth-page equipment-page">
      <Link to="/">Accueil ReLab</Link>
      <h1>Catalogue du matériel</h1>
      <form className="auth-form equipment-form" method="get" action="/catalogue">
        <label>Rechercher un équipement <input name="q" type="search" maxLength={120} defaultValue={search.q} /></label>
        <div className="equipment-field">
          <label htmlFor="catalogue-category">Catégorie</label>
          <select id="catalogue-category" name="categorie" defaultValue={search.categorie}>
            <option value="">Toutes les catégories</option>
            {categories.map(({ category }) => <option key={category}>{category}</option>)}
          </select>
        </div>
        <button type="submit">Rechercher</button>
      </form>
      {items.length === 0 ? <p>Aucun équipement pour ces critères.</p> : (
        <ul className="equipment-list">
          {items.map((item) => (
            <li key={item.slug}>
              <Link to="/equipement/$slug" params={{ slug: item.slug }}>{item.name}</Link>
              <div>{item.category} · {equipmentPrice(item.pricePerDayCents)}</div>
              <div>{equipmentConditionLabel[item.condition]}</div>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || hasNext) && (
        <nav className="equipment-actions" aria-label="Pages du catalogue">
          {page > 1 && <Link to="/catalogue" search={{ ...search, page: page - 1 }}>Page précédente</Link>}
          {hasNext && <Link to="/catalogue" search={{ ...search, page: page + 1 }}>Page suivante</Link>}
        </nav>
      )}
    </main>
  )
}
