/**
 * Runtime-neutral public surface for the future Scryfall client.
 * Keep Cloudflare and database concerns out of this package.
 */
export interface ScryfallClientOptions {
  fetch?: typeof fetch;
}
