import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { fileURLToPath } from 'node:url';

export async function withServer(run) {
  const client = new Client({ name: 'catalog-check', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('./server.mjs', import.meta.url))]
  });
  try {
    await client.connect(transport);
    return await run(client);
  } finally {
    await client.close();
  }
}
