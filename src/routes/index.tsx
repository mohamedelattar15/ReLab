import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return (
    <main>
      <h1>ReLab</h1>
      <p>Prêt et location de matériel entre étudiants.</p>
      <p><Link to="/catalogue">Consulter le catalogue</Link></p>
      <nav aria-label="Compte">
        <ul>
          <li><Link to="/connexion">Se connecter</Link></li>
          <li><Link to="/inscription">Créer un compte</Link></li>
          <li><Link to="/espace">Mon espace</Link></li>
        </ul>
      </nav>
    </main>
  )
}
