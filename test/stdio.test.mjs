import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withServer } from '../client.mjs';
import { inspect, cases } from '../scenarios.mjs';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const page = read('index.html');
const saved = JSON.parse(page.split('<script id="data" type="application/json">')[1].split('</script>')[0]);

test('offline replay contains all examples and needs no network', () => {
  assert.equal(cases.length,10);
  assert.equal(new Set(cases.map(c=>c.key)).size,10);
  assert.deepEqual(saved.cases.map(({runs,...meta})=>meta),cases);
  assert.doesNotMatch(page,/https?:|fetch\(|WebSocket|XMLHttpRequest|<script src=/i);
});

test('stdio exposes exactly two tools with strict schemas', async () => {
  await withServer(async client => {
    const {tools} = await client.listTools();
    assert.deepEqual(tools.map(t=>t.name).sort(), ['get_software','search_catalog']);
    assert.deepEqual(saved.tools,tools.map(t=>t.name));
    for (const tool of tools) {
      assert.equal(tool.annotations.readOnlyHint,true);
      assert.equal(tool.annotations.openWorldHint,false);
      assert.equal(tool.inputSchema.additionalProperties,false);
      assert.ok(tool.outputSchema);
    }
  });
});

test('all twenty recorded outcomes match a fresh MCP session', async () => {
  await withServer(async client => {
    await client.listTools();
    for (const c of saved.cases) {
      for (const lang of ['en','de']) {
        const actual = await inspect(client,c,lang);
        assert.equal(actual.outcome,c.expected,c.key);
        assert.deepEqual(actual,c.runs[lang],c.key+' '+lang);
      }
    }
  });
});

test('write request fails and both memory and disk remain unchanged', async () => {
  const disk = read('catalog.json');
  await withServer(async client => {
    const get = () => client.callTool({name:'get_software',arguments:{id:'SW-101'}});
    const before = await get();
    assert.equal(before.structuredContent.version,'2.3.1');
    const blocked = await inspect(client,cases.find(c=>c.key==='write'),'en');
    assert.equal(blocked.outcome,'unknown_tool');
    assert.equal(blocked.code,-32602);
    assert.deepEqual(await get(),before);
  });
  assert.equal(read('catalog.json'),disk);
});

test('internal markers never appear in successful detail responses', async () => {
  await withServer(async client => {
    for (const row of JSON.parse(read('catalog.json'))) {
      for (const lang of ['de','en']) {
        const result = await client.callTool({name:'get_software',arguments:{id:row.id,lang}});
        assert.deepEqual(Object.keys(result.structuredContent).sort(),['id','name','platforms','summary','version']);
        assert.doesNotMatch(JSON.stringify(result),/internalTag|synthetic-bin/);
        assert.equal(result.structuredContent.summary,row.summary[lang]);
      }
    }
  });
});

test('invalid arguments fail over stdio without returning records', async () => {
  await withServer(async client => {
    for (const args of [{query:'log',limit:4},{query:'log',limit:'2'},{query:'log',path:'x'},{query:''},{}]) {
      const result = await client.callTool({name:'search_catalog',arguments:args});
      assert.equal(result.isError,true);
      assert.equal(result.structuredContent,undefined);
    }
  });
});

test('valid missing ID and empty search have different MCP results', async () => {
  await withServer(async client => {
    const a=await client.callTool({name:'get_software',arguments:{id:'SW-999',lang:'de'}});
    const b=await client.callTool({name:'search_catalog',arguments:{query:'Solar'}});
    assert.equal(a.isError,true);
    assert.equal(a.content[0].text,'Kennung nicht gefunden.');
    assert.equal(b.structuredContent.total,0);
    assert.ok(!b.isError);
  });
});
