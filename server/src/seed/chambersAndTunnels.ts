import { sequelize, SQLITE_STORAGE_RESOLVED } from '../db.js'
import { repairSqliteTunnelsSchemaIfNeeded } from '../lib/repairSqliteTunnels.js'
import { dropSqliteSequelizeBackupTables } from '../lib/sqliteCleanup.js'
import { Chamber, Tunnel, initModels } from '../models/index.js'

const CHAMBER_COUNT = 6
const TUNNELS_PER_CHAMBER = 6

async function main() {
  initModels(sequelize)
  if (sequelize.getDialect() === 'sqlite') {
    console.log(`Seed SQLite : ${SQLITE_STORAGE_RESOLVED}`)
  }
  await sequelize.authenticate()
  if (sequelize.getDialect() === 'sqlite') {
    await dropSqliteSequelizeBackupTables(sequelize)
  }
  await sequelize.sync()
  await repairSqliteTunnelsSchemaIfNeeded(sequelize)

  let chambersCreated = 0
  let tunnelsCreated = 0

  for (let c = 1; c <= CHAMBER_COUNT; c++) {
    const code = `CH-${c}`
    const [chamber, chCreated] = await Chamber.findOrCreate({
      where: { code },
      defaults: { code },
    })
    if (chCreated) chambersCreated++

    for (let t = 1; t <= TUNNELS_PER_CHAMBER; t++) {
      const tCode = `T-${t}`
      const [, tCreated] = await Tunnel.findOrCreate({
        where: { chamberId: chamber.id, code: tCode },
        defaults: { chamberId: chamber.id, code: tCode },
      })
      if (tCreated) tunnelsCreated++
    }
  }

  const totalChambers = await Chamber.count()
  const totalTunnels = await Tunnel.count()

  console.log(
    `Seed terminé : +${chambersCreated} chambre(s), +${tunnelsCreated} tunnel(s). Totaux : ${totalChambers} chambres, ${totalTunnels} tunnels.`,
  )
}

main()
  .then(() => sequelize.close())
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
