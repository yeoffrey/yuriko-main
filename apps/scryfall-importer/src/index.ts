export default {
  fetch(): Response {
    return Response.json({
      service: 'yuriko-scryfall-importer',
      status: 'ok',
      importer: 'not-configured',
    })
  },

  scheduled(controller: ScheduledController): void {
    console.log(
      `Scryfall importer scheduled at ${new Date(controller.scheduledTime).toISOString()}; no import is configured yet.`,
    )
  },
} satisfies ExportedHandler
