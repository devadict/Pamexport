import { existsSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import express, { type Express } from 'express'

/**
 * En production : sert le build Vite (`client/dist`) et renvoie `index.html` pour le routage SPA.
 * Développement : ne fait rien (Vite sur un autre port ou proxy).
 */
export function attachClientDistIfProduction(app: Express): void {
  if (process.env.NODE_ENV !== 'production') return

  const __dirname = dirname(fileURLToPath(import.meta.url))
  /** Racine du package `server/` (depuis `src/lib/` ou `dist/lib/`). */
  const serverRoot = join(__dirname, '..', '..')
  const raw = process.env.CLIENT_DIST_PATH?.trim()
  const clientDist = raw
    ? isAbsolute(raw)
      ? resolve(raw)
      : resolve(serverRoot, raw)
    : resolve(serverRoot, '..', 'client', 'dist')

  const indexHtml = join(clientDist, 'index.html')
  if (!existsSync(indexHtml)) {
    console.warn(
      `[pamexport] NODE_ENV=production mais pas de build client dans « ${clientDist} ». ` +
        `Exécutez « npm run build » dans client/, ou définissez CLIENT_DIST_PATH.`,
    )
    return
  }

  app.use(
    express.static(clientDist, {
      index: false,
      maxAge: '7d',
      setHeaders(res, filepath) {
        if (filepath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache')
        }
      },
    }),
  )

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next()
      return
    }
    if (req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(indexHtml, (err) => {
      if (err) next(err)
    })
  })

  console.log(`[pamexport] Fichiers statiques : ${clientDist}`)
}
