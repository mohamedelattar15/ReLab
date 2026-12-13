import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { readOwnProfile } from '../lib/auth-http.server'

const getOwnProfile = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const profile = await readOwnProfile()
  if (!profile) throw redirect({ to: '/connexion' })
  return profile
})

export const Route = createFileRoute('/espace')({
  head: () => ({ meta: [{ title: 'Mon espace · ReLab' }] }),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  loader: () => getOwnProfile(),
  staleTime: 0,
  gcTime: 0,
  component: Account,
})

function Account() {
  const profile = Route.useLoaderData()

  return (
    <main className="auth-page">
      <h1>Mon espace</h1>
      <dl>
        <dt>Nom complet</dt>
        <dd>{profile.firstName} {profile.lastName}</dd>
        <dt>E-mail</dt>
        <dd>{profile.email}</dd>
        <dt>Établissement</dt>
        <dd>{profile.institution}</dd>
      </dl>
      <p><Link to="/equipements">Gérer mes équipements</Link></p>
      <p><Link to="/reservations">Mes réservations</Link></p>
      <form className="auth-form" method="post" action="/deconnexion">
        <button type="submit">Se déconnecter</button>
      </form>
    </main>
  )
}
