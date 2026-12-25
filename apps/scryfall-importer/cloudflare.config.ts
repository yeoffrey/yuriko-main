import { bindings, defineConfig, defineContainer, exports, triggers } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

const importerContainer = defineContainer({
  name: 'yuriko-scryfall-importer-container',
  schedulingPolicy: 'durable-object',
  images: {
    base: {
      dockerfile: './container/Dockerfile',
    },
  },
})

export default defineConfig({
  worker: {
    name: 'yuriko-scryfall-importer',
    compatibilityDate: '2026-12-25',
    entrypoint,
    observability: { enabled: true },
    env: {
      IMPORT_TRIGGER_SECRET: bindings.secret(),
      IMPORT_COORDINATOR: bindings.durableObject({
        worker: 'yuriko-scryfall-importer',
        exportName: 'ScryfallImportCoordinator',
      }),
    },
    exports: {
      ScryfallImportCoordinator: exports.durableObject({
        storage: 'sqlite',
        container: importerContainer,
      }),
    },
    triggers: [triggers.scheduled({ schedule: '0 12 * * *' })],
  },
  containers: [importerContainer],
})
