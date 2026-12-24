import { withServer } from './client.mjs';
import { cases, inspect } from './scenarios.mjs';

const [lang = 'en', key = 'all', ...rest] = process.argv.slice(2);
const selected = cases.filter(c => key === 'all' || c.key === key);
const words = lang === 'de' ? {
  ok: 'Erfolg', not_found: 'Nicht gefunden', invalid: 'Eingabe abgelehnt',
  unknown_tool: 'Werkzeug nicht verfügbar', tools: 'Werkzeuge'
} : {
  ok: 'Success', not_found: 'Not found', invalid: 'Invalid input',
  unknown_tool: 'Unknown tool', tools: 'Tools'
};
if (!['de', 'en'].includes(lang) || !selected.length || rest.length) {
  console.error('Usage / Aufruf · node demo.mjs [de|en] [all|' + cases.map(c => c.key).join('|') + ']');
  process.exitCode = 2;
} else {
  await withServer(async client => {
    const { tools } = await client.listTools();
    console.log(words.tools + ' · ' + tools.map(t => t.name).join(', '));
    for (const entry of selected) {
      const report = await inspect(client, entry, lang);
      console.log('\n' + entry.label[lang] + ' · ' + words[report.outcome]);
      console.log(JSON.stringify(report.request));
      if (report.text) console.log(report.text);
      if (report.code) console.log('MCP ' + report.code);
      if (report.data) console.log(JSON.stringify(report.data));
      console.log(entry.explanation[lang]);
      if (entry.expected !== report.outcome) process.exitCode = 1;
    }
  });
}
