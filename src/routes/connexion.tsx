import { createFileRoute, Link } from '@tanstack/react-router'
import { handleLogin } from '../lib/auth-http.server'

export const Route = createFileRoute('/connexion')({
  head: () => ({ meta: [{ title: 'Connexion · ReLab' }] }),
  validateSearch: (search): { erreur?: 'identifiants'; inscription?: true } => ({
    erreur: search.erreur === 'identifiants' ? 'identifiants' : undefined,
    inscription: search.inscription === true ? true : undefined,
  }),
  server: { handlers: { POST: ({ request }) => handleLogin(request) } },
  component: Login,
})

function Login() {
  const { erreur, inscription } = Route.useSearch()

  return (
    <main className="auth-page">
      <h1>Se connecter</h1>
      {inscription && <p role="status">Vous pouvez vous connecter avec vos identifiants.</p>}
      {erreur && <p role="alert">Connexion impossible. Vérifiez vos identifiants ou réessayez dans quelques minutes.</p>}
      <form className="auth-form" method="post" action="/connexion">
        <label>E-mail <input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
        <label>Mot de passe <input name="password" type="password" autoComplete="current-password" maxLength={128} required /></label>
        <button type="submit">Se connecter</button>
      </form>
      <p><Link to="/inscription">Créer un compte</Link></p>
    </main>
  )
}
