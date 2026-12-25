---
name: scryfall-api
description: Use when implementing or reviewing Yuriko's Scryfall API client, importer, data models, bulk synchronization, card lookups, catalogs, rulings, or Scryfall images.
---

# Scryfall API reference

Use this skill for Yuriko's integration with the [Scryfall API](https://scryfall.com/docs/api). It is a compact endpoint map, not a replacement for the upstream documentation. Consult the linked official page before adding fields, query parameters, or behavior that is not recorded here.

## Project boundaries

- [`crates/scryfall`](../../../crates/scryfall/README.md) owns Scryfall API request/response types only.
- [`apps/scryfall-importer`](../../../apps/scryfall-importer/README.md) owns synchronization orchestration and database writes.
- Do not place database models or reconciliation logic in `crates/scryfall`.

## API conventions

- **API base URL:** `https://api.scryfall.com`
- Use HTTPS, UTF-8, an accurate `User-Agent`, and an `Accept` header on every API request. For a Yuriko service, identify the service and its version; do not rely on an HTTP client's default user agent.
- Observe the endpoint-specific [rate limits](https://scryfall.com/docs/api/rate-limits). Bulk downloads are preferable to issuing one request per card for a full import.
- Do not embed a `jsonl_download_uri`: it has a timestamp and changes whenever Scryfall regenerates the file. Discover it from the bulk-data API each import.
- Review the [API overview and data/image-use rules](https://scryfall.com/docs/api) before exposing Scryfall data or images to users.

## Bulk data — start here for a complete card import

**Official documentation:** <https://scryfall.com/docs/api/bulk-data>

Scryfall bulk files are daily (roughly every 12–24 hours) exports. Each is a standalone **gzip-compressed JSON Lines** file (`.jsonl.gz`): it is not a tarball. Stream gzip decompression and parse one JSON object per line; do not assume the whole uncompressed file fits in memory.

### Endpoints

| Purpose               | Request                       | Result                                                                               |
| --------------------- | ----------------------------- | ------------------------------------------------------------------------------------ |
| List all bulk exports | `GET /bulk-data`              | A list object whose `data` contains `bulk_data` objects.                             |
| Get one export        | `GET /bulk-data/{id-or-type}` | A single `bulk_data` object. Use its `id` or stable `type`, such as `default_cards`. |

A `bulk_data` object includes:

| Field                 | Meaning                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `id`                  | UUID for this bulk-data record.                                                              |
| `type`                | Stable machine-readable type used to select the export.                                      |
| `name`, `description` | Human-readable metadata.                                                                     |
| `updated_at`          | Time the current export was generated. Persist it to skip unchanged imports.                 |
| `jsonl_download_uri`  | Current, timestamped URL for the `.jsonl.gz` file. Fetch this URL, not a guessed static URL. |
| `compressed_size`     | Compressed byte count; useful for capacity/progress planning.                                |
| `uri`                 | API URL for this bulk-data object.                                                           |

### Available export types

| `type`           | Contents                                                                                   | Choose it when…                                          |
| ---------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `oracle_cards`   | One card object per Oracle ID, selecting a current recognizable printing.                  | You need gameplay/oracle-level data, not every printing. |
| `unique_artwork` | Card objects representing every unique artwork, preferring the best scans.                 | Artwork-level indexing is required.                      |
| `default_cards`  | Every card object in English, or its printed language when available in only one language. | **Default choice for Yuriko's card/printing import.**    |
| `all_cards`      | Every card object in every language.                                                       | Multilingual printings are explicitly required.          |
| `rulings`        | All rulings; each refers to a card by `oracle_id`.                                         | Importing card rulings.                                  |
| `art_tags`       | Community-maintained illustration tags from Tagger.                                        | Importing art-tag data.                                  |
| `oracle_tags`    | Community-maintained Oracle tags from Tagger.                                              | Importing oracle-tag data.                               |

### Recommended import flow

1. Request `GET https://api.scryfall.com/bulk-data/default_cards` (or list `GET /bulk-data` and select by `type`).
2. Compare `updated_at` or the selected item's `id` with the last successfully imported version; stop if unchanged.
3. Download the returned `jsonl_download_uri`.
4. Stream its gzip content and deserialize each JSONL line as a [card object](https://scryfall.com/docs/api/cards), batching database writes.
5. Mark the new bulk version complete only after the database transaction/reconciliation succeeds.

For fresh point-in-time card changes between bulk generations, use the [Cards API](https://scryfall.com/docs/api/cards), including [`GET /cards/manifest`](https://scryfall.com/docs/api/cards/manifest), rather than treating a bulk file as realtime.

### Freshness and content cautions

- Bulk price data can be **dangerously stale after 24 hours**. Use it for trends or estimates, never storefront/sales pricing.
- Gameplay data changes less often; a weekly download or one after a set release may be sufficient when no pricing data is needed.
- Card exports include nontraditional objects too: double-faced cards, tokens, planes, phenomena, schemes, vanguards, and funny cards. Model and import the full documented card shape, including `card_faces` where applicable.
- Art and Oracle tags come from the community-maintained [Tagger project](https://tagger.scryfall.com). Read the [Tags documentation](https://scryfall.com/docs/api/tags) before joining them to cards.

## Documentation map

Use these official pages to find the authoritative schema and request behavior:

| Need                                                            | Official reference                          |
| --------------------------------------------------------------- | ------------------------------------------- |
| Global headers, use rules, API base                             | <https://scryfall.com/docs/api>             |
| Bulk exports and `bulk_data` schema                             | <https://scryfall.com/docs/api/bulk-data>   |
| Card object, search, collection, named-card, manifest endpoints | <https://scryfall.com/docs/api/cards>       |
| Sets and set object                                             | <https://scryfall.com/docs/api/sets>        |
| Rulings and ruling object                                       | <https://scryfall.com/docs/api/rulings>     |
| Catalog endpoint and catalog object                             | <https://scryfall.com/docs/api/catalogs>    |
| Symbology                                                       | <https://scryfall.com/docs/api/symbology>   |
| Tag objects and joins                                           | <https://scryfall.com/docs/api/tags>        |
| Error object                                                    | <https://scryfall.com/docs/api/errors>      |
| Pagination/list object                                          | <https://scryfall.com/docs/api/lists>       |
| Rate limits                                                     | <https://scryfall.com/docs/api/rate-limits> |

## Source and review date

This reference was derived from Scryfall's official API and bulk-data documentation, reviewed 2026-12-15. Refresh it against the linked documentation when upstream behavior changes.
