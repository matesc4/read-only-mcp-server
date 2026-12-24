import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { search, detail, searchInput, detailInput, searchOutput, detailOutput } from './catalog.mjs';

const server = new McpServer({ name: 'read-only-catalog', version: '1.0.0' });
const annotations = {
  readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false
};
const reply = (structuredContent, text) => ({
  content: [{ type: 'text', text }], structuredContent
});

server.registerTool('search_catalog', {
  description: 'Find software by name. Nach Softwarename suchen. Limit 1–3, default 2. EN/DE.',
  inputSchema: searchInput, outputSchema: searchOutput, annotations
}, input => {
  const result = search(input);
  if (result.total === 0) return reply(result, input.lang === 'de' ? 'Keine Treffer.' : 'No matches.');
  const count = result.items.length + '/' + result.total;
  const heading = input.lang === 'de' ? 'Angezeigte Treffer' : 'Matches shown';
  return reply(result, [heading + ' ' + count, ...result.items.map(r => r.id + ' · ' + r.name)].join('\n'));
});

server.registerTool('get_software', {
  description: 'Look up one software ID. Eine Softwarekennung nachschlagen. EN/DE.',
  inputSchema: detailInput, outputSchema: detailOutput, annotations
}, input => {
  const result = detail(input);
  if (!result) {
    const text = input.lang === 'de' ? 'Kennung nicht gefunden.' : 'ID not found.';
    return { isError: true, content: [{ type: 'text', text }] };
  }
  return reply(result, [result.id, result.name, result.version,
    result.platforms.join(', '), result.summary].join(' · '));
});

await server.connect(new StdioServerTransport());
