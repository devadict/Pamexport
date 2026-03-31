import type { Sequelize } from 'sequelize'

/**
 * Sequelize `sync({ alter: true })` sur SQLite crée des tables `*_backup` pour recopier les données.
 * Si le processus s’interrompt, ces tables restent et la prochaine sync provoque des erreurs du type
 * `UNIQUE constraint failed: chambers_backup.id`.
 */
export async function dropSqliteSequelizeBackupTables(sequelize: Sequelize): Promise<void> {
  if (sequelize.getDialect() !== 'sqlite') return

  const [rows] = await sequelize.query(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'",
  )
  const names = (rows as { name: string }[])
    .map((r) => r.name)
    .filter((n) => n.endsWith('_backup'))

  if (names.length === 0) return

  console.warn(
    `[SQLite] Suppression de tables orphelines Sequelize : ${names.join(', ')} (restes d’un alter interrompu).`,
  )

  await sequelize.query('PRAGMA foreign_keys = OFF')
  try {
    for (const name of names) {
      const safe = name.replace(/"/g, '""')
      await sequelize.query(`DROP TABLE IF EXISTS "${safe}"`)
    }
  } finally {
    await sequelize.query('PRAGMA foreign_keys = ON')
  }
}
