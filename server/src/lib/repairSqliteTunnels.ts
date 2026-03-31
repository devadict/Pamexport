import type { Sequelize } from 'sequelize'

/**
 * Anciennes versions / sync SQLite ont pu créer `tunnels` avec
 * `chamberId … UNIQUE` (un seul tunnel par chambre) et `code … UNIQUE` (un seul T-1 en base).
 * On reconstruit la table pour ne garder que l’unicité (chamberId, code).
 */
export async function repairSqliteTunnelsSchemaIfNeeded(sequelize: Sequelize): Promise<void> {
  if (sequelize.getDialect() !== 'sqlite') return

  const [results] = await sequelize.query(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='tunnels'",
  )
  const rows = results as { sql: string }[]
  const ddl = rows[0]?.sql
  if (!ddl) return

  const needsRepair =
    ddl.includes('NOT NULL UNIQUE REFERENCES') ||
    /`code` VARCHAR\(32\) NOT NULL UNIQUE/i.test(ddl)

  if (!needsRepair) return

  console.warn('[SQLite] Schéma `tunnels` incorrect (UNIQUE sur chamberId ou code) — reconstruction…')

  await sequelize.query('PRAGMA foreign_keys = OFF')
  try {
    await sequelize.query('DROP TABLE IF EXISTS tunnels_rebuilt')
    await sequelize.query(`
      CREATE TABLE tunnels_rebuilt (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chamberId INTEGER NOT NULL REFERENCES chambers (id),
        code VARCHAR(32) NOT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL
      )
    `)
    await sequelize.query(`
      INSERT INTO tunnels_rebuilt (id, chamberId, code, createdAt, updatedAt)
      SELECT id, chamberId, code, createdAt, updatedAt FROM tunnels
    `)
    await sequelize.query('DROP TABLE tunnels')
    await sequelize.query('ALTER TABLE tunnels_rebuilt RENAME TO tunnels')
    await sequelize.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS tunnels_chamber_id_code ON tunnels (chamberId, code)',
    )
  } finally {
    await sequelize.query('PRAGMA foreign_keys = ON')
  }
}
