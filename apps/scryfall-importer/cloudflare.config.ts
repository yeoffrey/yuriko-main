import { defineConfig, triggers } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'yuriko-scryfall-importer',
    compatibilityDate: '2026-12-25',
    entrypoint,
    observability: { enabled: true },
    triggers: [triggers.scheduled({ schedule: '0 12 * * *' })],
  },
})
