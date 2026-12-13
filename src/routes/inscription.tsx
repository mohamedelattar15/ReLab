import { createFileRoute, Link } from '@tanstack/react-router'
import { handleRegistration } from '../lib/auth-http.server'

export const Route = createFileRoute('/inscription')({
  head: () => ({ meta: [{ title: 'Inscription · ReLab' }] }),
  validateSearch: (search): { erreur?: 'champs' | 'limite' } => ({
    erreur: search.erreur === 'limite' || search.erreur === 'champs' ? search.erreur : undefined,
  }),
  server: { handlers: { POST: ({ request }) => handleRegistration(request) } },
  component: Registration,
})

function Registration() {
  const { erreur } = Route.useSearch()

  return (
    <main className="auth-page">
      <h1>Créer un compte</h1>
      {erreur && (
        <p role="alert">
          {erreur === 'limite'
            ? 'Trop de tentatives. Réessayez dans quelques minutes.'
            : 'Vérifiez les informations du formulaire et le format de votre adresse e-mail.'}
        </p>
      )}
      <form className="auth-form" method="post" action="/inscription">
        <label>Prénom <input name="firstName" autoComplete="given-name" maxLength={100} required /></label>
        <label>Nom <input name="lastName" autoComplete="family-name" maxLength={100} required /></label>
        <label>Établissement <input name="institution" autoComplete="organization" maxLength={200} required /></label>
        <label>E-mail <input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
        <label>
          Mot de passe
          <input name="password" type="password" autoComplete="new-password" minLength={15} maxLength={128} aria-describedby="password-help" required />
        </label>
        <span id="password-help">Utilisez au moins 15 caractères.</span>
        <button type="submit">Créer mon compte</button>
      </form>
      <p><Link to="/connexion">Se connecter</Link></p>
    </main>
  )
}
