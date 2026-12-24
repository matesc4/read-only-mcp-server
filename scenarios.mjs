import { readFileSync } from 'node:fs';
import { ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/client';

export const cases = JSON.parse(readFileSync(new URL('./examples/cases.json', import.meta.url), 'utf8'));

export async function inspect(client, entry, lang) {
  const request = { name: entry.name, arguments: { ...entry.arguments, lang } };
  let result;
  try {
    result = await client.callTool(request);
  } catch (e) {
    if (e instanceof ProtocolError && e.code === ProtocolErrorCode.InvalidParams &&
        e.message.includes('Tool ' + entry.name + ' not found')) {
      return { request, outcome: 'unknown_tool', code: e.code };
    }
    throw e;
  }
  if (result.isError) {
    const message = result.content[0]?.text ?? '';
    if (message.startsWith('Input validation error')) {
      return { request, outcome: 'invalid', isError: true };
    }
    if (message === 'ID not found.' || message === 'Kennung nicht gefunden.') {
      return { request, outcome: 'not_found', isError: true, text: message };
    }
    throw Error('Unexpected tool failure');
  }
  return { request, outcome: 'ok', data: result.structuredContent, text: result.content[0].text };
}
