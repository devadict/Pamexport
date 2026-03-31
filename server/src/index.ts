import cors from 'cors'
import express from 'express'
import { Op } from 'sequelize'
import { sequelize, SQLITE_STORAGE_RESOLVED } from './db.js'
import { repairSqliteTunnelsSchemaIfNeeded } from './lib/repairSqliteTunnels.js'
import { dropSqliteSequelizeBackupTables } from './lib/sqliteCleanup.js'
import { initModels } from './models/index.js'
import { seedAccountingCategoriesIfEmpty } from './lib/seedAccountingCategories.js'
import { attachClientDistIfProduction } from './lib/serveClientDist.js'
import { registerRoutes } from './routes/index.js'

const app = express()
const PORT = Number(process.env.PORT) || 3000

app.use(cors())
app.use(express.json())

const models = initModels(sequelize)
registerRoutes(app, models)
attachClientDistIfProduction(app)

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

async function main() {
  await sequelize.authenticate()
  if (sequelize.getDialect() === 'sqlite') {
    await dropSqliteSequelizeBackupTables(sequelize)
    /** `alter` sur SQLite recrée des tables via `*_backup` et casse facilement ; schéma géré par sync + repair. */
    await sequelize.sync()
  } else {
    await sequelize.sync({ alter: true })
  }
  /** Après sync : SQLite/Sequelize peut réintroduire des UNIQUE invalides sur `tunnels` — corriger en dernier. */
  await repairSqliteTunnelsSchemaIfNeeded(sequelize)
  await seedAccountingCategoriesIfEmpty(models)
  await models.StorageEntry.update(
    { remainingCartonCount: 0 },
    { where: { exitDate: { [Op.ne]: null }, remainingCartonCount: { [Op.is]: null } } },
  )
  await models.StorageEntry.update(
    { remainingCartonCount: sequelize.col('cartonCount') as unknown as number },
    { where: { exitDate: null, remainingCartonCount: { [Op.is]: null } } },
  )
  app.listen(PORT, () => {
    const base =
      process.env.NODE_ENV === 'production'
        ? `http://localhost:${PORT} (API + interface)`
        : `API http://localhost:${PORT}`
    console.log(base)
    if (sequelize.getDialect() === 'sqlite') {
      console.log(`SQLite (fichier utilisé par cette API) : ${SQLITE_STORAGE_RESOLVED}`)
    }
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
