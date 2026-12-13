import { defineConfig } from 'drizzle-kit'
import baseConfig from './drizzle.config'

const password = process.env.POSTGRES_PASSWORD
if (!password) {
  throw new Error('Renseigner POSTGRES_PASSWORD dans le fichier .env local.')
}

const port = Number(process.env.POSTGRES_PORT || '5433')
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('POSTGRES_PORT doit être un port TCP valide.')
}

const url = new URL(`postgresql://127.0.0.1:${port}`)
url.username = encodeURIComponent(process.env.POSTGRES_USER || 'relab')
url.password = encodeURIComponent(password)
url.pathname = `/${encodeURIComponent(process.env.POSTGRES_DB || 'relab')}`

export default defineConfig({
  ...baseConfig,
  dbCredentials: { url: url.href },
})
