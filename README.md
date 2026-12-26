**[Open demo](https://matesc4.github.io/github-showcase/projects/read-only-mcp-server/index.html?lang=en)** · [Core logic](server.mjs) · [Tests](test/stdio.test.mjs) · **English** · [Deutsch](README.de.md)

# Read-only MCP Server

*Personal lab · Download the project and open the [offline file](index.html?lang=en) locally.*

What happens when a client calls an update tool the server does not offer? This local Model Context Protocol (MCP) server exposes **two read tools** for six fictional software records. The included client tries to change SW-101 from 2.3.1 to 9.0.0. The integration test checks the record and the file after the rejected call.

[The SDK test](test/stdio.test.mjs) starts a separate server over stdio. After setup, run `node demo.mjs en write`. The client receives `-32602` for `update_software`. The version stays at 2.3.1. This checks tool dispatch. User permissions are outside the test. [GitHub Actions](https://github.com/matesc4/read-only-mcp-server/actions/workflows/ci.yml) runs the suite in both languages.

![The server rejects update_software as unknown. SW-101 stays at 2.3.1.](preview.svg)

## Explore offline

Extract the project, open [index.html](index.html) locally and choose **EN**. Start with **Look up a record** and switch to **Write attempt**. Expand **Recorded result** to see how a rejected call differs from a missing ID. The page replays normalized client results with no installation or network access. GitHub displays the HTML source.

## Run a real client session

Use Node.js 22 or newer and npm in this directory. The first install downloads packages from the public npm registry. The examples and tests then run locally. No model or credentials are required.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node demo.mjs en search
node demo.mjs en detail
node demo.mjs en write
node demo.mjs en all
npm test
```

Each demo starts [server.mjs](server.mjs) as a child process, connects the [client](client.mjs) over standard input and output (stdio), lists tools, calls the selected examples and closes the session. Change the first argument to `de` for German. A rejection counts as success when the case expects it. A mismatch or runtime failure exits with 1. Invalid demo arguments exit with 2.

## Two tools, one catalog

- `search_catalog` searches names by case-insensitive substring in catalog order. The query accepts 2–32 ASCII letters or digits with single spaces or hyphens between words. Optionally filter by `linux`, `windows` or `macos`. The limit is 1–3, default 2. Results contain only IDs and names, a total and a truncation flag.
- `get_software` accepts an ID in the form `SW-101` and returns ID, name, version, platforms and one localized summary.
- Both tools accept optional `lang` values `en` (default) or `de`. The SDK can return English diagnostics for schema and protocol errors. The demo and replay explain these in the selected language.

Example parameters for `tools/call`

```json
{
  "name": "search_catalog",
  "arguments": {
    "query": "log",
    "limit": 2,
    "lang": "en"
  }
}
```

Expected `structuredContent`

```json
{
  "total": 4,
  "truncated": true,
  "items": [
    {
      "id": "SW-101",
      "name": "Aster Log"
    },
    {
      "id": "SW-102",
      "name": "Birch Log"
    }
  ]
}
```

## Ten reproducible cases

Use any key from [cases.json](examples/cases.json) as the second demo argument.

| Key | Example | Expected result |
|---|---|---|
| `search` | Search by name | Four names contain “log”. The default limit returns only the first two IDs and names. |
| `platform` | Platform filter | The platform filter runs before the limit. All three Linux matches fit. |
| `detail` | Look up a record | The lookup returns five public fields. The sample storage tag stays out of the response. |
| `empty` | No matches | An empty list is a valid search result. No record was invented. |
| `case` | Case-insensitive | The search ignores letter case and returns Echo Queue. |
| `limit` | One result | One of four matches is shown. The total and the truncation flag preserve context. |
| `missing` | Unknown ID | This ID is well formed, but absent. The tool reports an error instead of returning an empty record. |
| `invalid` | Limit exceeded | The limit must be an integer from 1 to 3. The invalid request returns no catalog rows. |
| `extra` | Extra field | The strict schema rejects the entire request. A caller cannot expand the response fields. |
| `write` | Write attempt | The server has no update tool. Dispatch stops before any catalog function runs. |

## Connect another MCP host

After installation, choose a local stdio server in your host. Set the command to `node` and pass the absolute path to this project’s `server.mjs` as its sole argument. Do not start the demo client as the server. Running `node server.mjs` in a terminal waits for MCP messages. Use the demo for readable output.

## What the tests verify

The [catalog tests](test/catalog.test.mjs) cover filtering, bounds, projections and isolation of returned values. The [stdio tests](test/stdio.test.mjs) inspect tool discovery, invoke the server, compare all 20 localized replay results, and check that a write attempt leaves both the in-memory lookup and the catalog bytes unchanged. The replay stores normalized results from [scenarios.mjs](scenarios.mjs), not raw protocol traffic.

## Scope and limits

The [catalog module](catalog.mjs) reads [one fixed file](catalog.json) at startup. Neither tool accepts a file path, URL, command or update. The handlers explicitly select return fields. The fictional `internalTag` is visible in the source file and omitted from responses. It is not secret. The read-only hint describes behavior. The registered handlers enforce it within this example. This project provides no operating-system sandbox, authentication, remote endpoint or production access policy.

The [official MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) and [Zod](https://zod.dev/) are installed from the lockfile. No third-party source is bundled.

## Related lab

[Four read operations for a simulated monitoring service](https://github.com/matesc4/github-showcase/blob/main/operations/controls/README.md). A separate offline policy check covers role restrictions and data selection before a tool returns a result.
