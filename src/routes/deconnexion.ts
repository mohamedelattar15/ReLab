import { createFileRoute } from '@tanstack/react-router'
import { handleLogout } from '../lib/auth-http.server'

export const Route = createFileRoute('/deconnexion')({
  server: {
    handlers: {
      GET: () => new Response(null, { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } }),
      POST: ({ request }) => handleLogout(request),
    },
  },
})
