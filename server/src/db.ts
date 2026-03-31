import dotenv from 'dotenv'
import { mkdirSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Sequelize } from 'sequelize'

const serverRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

dotenv.config({ path: join(serverRoot, '.env') })

const sqliteRaw = process.env.SQLITE_STORAGE ?? join(serverRoot, 'data', 'database.sqlite')

/** Chemin absolu du fichier SQLite utilisé par l’API (pour logs et support). */
export const SQLITE_STORAGE_RESOLVED = isAbsolute(sqliteRaw)
  ? resolve(sqliteRaw)
  : resolve(serverRoot, sqliteRaw)

function createSequelize(): Sequelize {
  const dialect = (process.env.DB_DIALECT ?? 'sqlite').toLowerCase()

  if (dialect === 'postgres') {
    const url = process.env.DATABASE_URL
    if (!url) {
      throw new Error('DATABASE_URL is required when DB_DIALECT=postgres')
    }
    return new Sequelize(url, {
      dialect: 'postgres',
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
    })
  }

  try {
    mkdirSync(dirname(SQLITE_STORAGE_RESOLVED), { recursive: true })
  } catch {
    /* exists */
  }

  return new Sequelize({
    dialect: 'sqlite',
    storage: SQLITE_STORAGE_RESOLVED,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
  })
}

export const sequelize = createSequelize()
