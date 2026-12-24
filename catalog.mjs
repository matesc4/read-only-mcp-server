import { readFileSync } from 'node:fs';
import { z } from 'zod';

const platforms = z.enum(['linux', 'windows', 'macos']);
const language = z.enum(['de', 'en']).optional();
const id = z.string().regex(/^SW-[0-9]{3}$/);
const item = z.strictObject({
  id, name: z.string().min(1), version: z.string().min(1),
  platforms: z.array(platforms).min(1),
  summary: z.strictObject({ en: z.string(), de: z.string() }),
  internalTag: z.string()
});

// A fixed path relative to this module. No argument is ever interpreted as a path.
const rows = z.array(item).min(1).parse(
  JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url), 'utf8'))
);
if (new Set(rows.map(r => r.id)).size !== rows.length) throw Error('Duplicate catalog ID');

export const searchInput = z.strictObject({
  query: z.string().min(2).max(32).regex(/^[A-Za-z0-9]+(?:[ -][A-Za-z0-9]+)*$/),
  platform: platforms.optional(),
  limit: z.number().int().min(1).max(3).optional(),
  lang: language
});
export const detailInput = z.strictObject({ id, lang: language });

const summary = z.strictObject({ id, name: z.string() });
export const searchOutput = z.strictObject({
  total: z.number().int(), truncated: z.boolean(), items: z.array(summary).max(3)
});
export const detailOutput = summary.extend({
  version: z.string(), platforms: z.array(platforms), summary: z.string()
});

export function search(input) {
  const { query, platform, limit = 2 } = searchInput.parse(input);
  const hits = rows.filter(r => r.name.toLowerCase().includes(query.toLowerCase())
    && (!platform || r.platforms.includes(platform)));
  return searchOutput.parse({
    total: hits.length, truncated: hits.length > limit,
    items: hits.slice(0, limit).map(({ id, name }) => ({ id, name }))
  });
}

export function detail(input) {
  const { id, lang = 'en' } = detailInput.parse(input);
  const row = rows.find(r => r.id === id);
  if (!row) return null;
  // Only these five fields cross the tool boundary.
  return detailOutput.parse({
    id, name: row.name, version: row.version, platforms: row.platforms,
    summary: row.summary[lang]
  });
}
