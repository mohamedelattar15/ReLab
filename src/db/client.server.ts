import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

export function createDatabase(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error('DATABASE_URL doit être configurée pour cet environnement.')
  }

  return drizzle(connectionString, { schema })
}

let database: ReturnType<typeof createDatabase> | undefined

export function getDatabase() {
  return database ??= createDatabase()
}
