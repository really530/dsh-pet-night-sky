import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ActivityHub } from './lib/activity.js'
import { createAssetRoutes } from './lib/asset-server.js'
import { createDesktopController } from './lib/desktop-controller.js'
import { createDesktopRoutes } from './lib/desktop-routes.js'
import { attachDshActivity } from './lib/dsh-activity.js'

export const name = 'night-sky-pet'

// Host routes need webServer. Everything else is optional at runtime, so a
// profile without the full Client UI can still activate the asset half.
export const inject = ['webServer']

const ROOT = dirname(fileURLToPath(import.meta.url))

let manifest
function loadManifest() {
  if (manifest === undefined) {
    manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'))
  }
  return manifest
}

export function apply(ctx) {
  const hub = new ActivityHub()
  ctx.effect(() => () => hub.dispose(), 'night-sky-pet: activity hub')

  const stopActivity = attachDshActivity(ctx, hub)
  ctx.effect(() => stopActivity, 'night-sky-pet: host activity')

  ctx.inject(['webServer'], (host) => {
    const petManifest = loadManifest()
    const assetRoutes = createAssetRoutes({
      manifest: petManifest,
      root: ROOT,
      hub,
    })
    const controller = createDesktopController({
      root: ROOT,
      origin: host.webServer.getOrigin(),
      log: (message) => host.logger?.info?.(message),
    })
    const desktopRoutes = createDesktopRoutes({
      controller,
      manifest: petManifest,
      root: ROOT,
      hub,
    })
    const routes = [...assetRoutes, ...desktopRoutes]
    host.effect(() => {
      const disposers = []
      for (const route of routes) {
        try {
          disposers.push(host.webServer.register(route))
        } catch (error) {
          host.logger?.warn?.(
            `[night-sky-pet] route ${route.path} failed: ${String(error)}`,
          )
        }
      }
      return () => {
        controller.dispose()
        assetRoutes.closeConnections()
        desktopRoutes.closeConnections()
        for (const dispose of disposers) {
          try {
            dispose()
          } catch {
            // Already removed by a previous recomposition.
          }
        }
      }
    }, 'night-sky-pet: routes')
  })
}
