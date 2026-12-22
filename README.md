# Public-Data MCP Actors

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-seltamad-stack-public-data-mcp-actors-14768a3f/badge.svg)](https://www.tensorblock.co/mcp/servers/github-seltamad-stack-public-data-mcp-actors-14768a3f)

[![MCP Compatible](https://img.shields.io/badge/MCP-Compatible-6E56CF?style=flat-square)](#option-1-self-hosted-mcp-server-nodejs--docker)
[![Apify Store](https://img.shields.io/badge/Apify%20Store-5%20Live%20Actors-00B140?style=flat-square)](https://apify.com/unruffled_blackboard)
[![Zero CAPTCHA](https://img.shields.io/badge/Architecture-100%25%20Official%20APIs-0EA5E9?style=flat-square)](#why-official-api-only-architecture)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square)](./LICENSE)

A production-ready **Model Context Protocol (MCP) server** and suite of **5 hosted Apify Store Actors** exposing authoritative public U.S. regulatory, financial, open-source security, and developer-signal datasets to **AI Agents (Claude Desktop, Cursor, Windsurf, Antigravity)**, **Python/Node.js pipelines**, and **n8n / Make automations**.

Every tool queries **official public APIs directly**—zero brittle HTML scraping, zero headless browsers, zero CAPTCHAs, and clean **LLM/MCP-ready `markdownSummary`** output on every record.

---

## Included MCP Tools (5 Official Public APIs)

| MCP Tool Name | Official Data Source | What It Returns | Hosted Apify Actor |
| :--- | :--- | :--- | :--- |
| `get_sec_filings` | `data.sec.gov` & `sec.gov` | Form 4 insider trades, 8-K events, 10-K/10-Q filings + SEC archive links | [Open on Apify Store](https://apify.com/unruffled_blackboard/sec-edgar-filings-normalizer) |
| `audit_osv_package` | `api.osv.dev` + npm, PyPI, crates.io | CVE/GHSA advisories, fixed versions, license, 0–100 risk score | [Open on Apify Store](https://apify.com/unruffled_blackboard/osv-npm-cve-auditor) |
| `get_fda_recalls` | `api.fda.gov` (openFDA) | Food, Drug & Medical Device recalls (Class I / II / III) | [Open on Apify Store](https://apify.com/unruffled_blackboard/fda-recalls-enforcement) |
| `get_federal_register_docs` | `federalregister.gov/api/v1` | Final rules, proposed rules, Executive Orders, agency notices | [Open on Apify Store](https://apify.com/unruffled_blackboard/federal-register-rules) |
| `get_tech_signals` | `hn.algolia.com` & `api.github.com` | Keyword-filtered HN stories & GitHub repos by points/stars | [Open on Apify Store](https://apify.com/unruffled_blackboard/github-hn-tech-signals) |

---

## Option 1: Self-Hosted MCP Server (Node.js / Docker)

Run the standalone stdio MCP server locally with Node.js 18+ or Docker—zero API keys required for standard public queries.

### Local Node.js Quick Start

```bash
git clone https://github.com/seltamad-stack/public-data-mcp-actors.git
cd public-data-mcp-actors
npm install
npm test   # runs live stdio MCP smoke tests (initialize, tools/list, tools/call)
npm start  # starts stdio MCP server
```

### Docker Quick Start

```bash
docker build -t public-data-mcp-actors .
docker run -i --rm public-data-mcp-actors
```

### Claude Desktop & Cursor Stdio Config (Local Node.js)

Add to `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "public-data-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/public-data-mcp-actors/src/index.js"]
    }
  }
}
```

### Claude Desktop & Cursor Stdio Config (Docker)

```json
{
  "mcpServers": {
    "public-data-mcp": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "public-data-mcp-actors"]
    }
  }
}
```

> **Optional Environment Variables:**
> - `SEC_USER_AGENT` — Custom `User-Agent` header for SEC EDGAR requests (recommended for heavy workloads).
> - `GITHUB_TOKEN` — Optional GitHub personal access token to raise GitHub Search API rate limits.

---

## Option 2: Hosted Zero-Setup Cloud (Apify Store & Remote MCP)

Prefer zero local setup, scheduled runs, dataset persistence, webhooks, or no-code n8n/Make workflows? All 5 tools are deployed as hosted **Pay-Per-Event (PPE)** Apify Actors with **$0 upfront subscription** (Apify platform tier discounts up to **30% off** apply automatically on Bronze/Silver/Gold plans):

| Actor | Official Data Source | Best For | Actor Start | Per-Record (Free Tier) | Store Link |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **SEC EDGAR Filings & Insider Trading Normalizer** | `data.sec.gov` & `sec.gov` | Form 4 insider trades, 8-K events, 10-K/10-Q filings | `$0.005` | `$0.002` / filing | [Open on Apify Store](https://apify.com/unruffled_blackboard/sec-edgar-filings-normalizer) |
| **Open-Source Package CVE & Risk Auditor** | `api.osv.dev` + npm, PyPI, Go, crates.io | CVE/GHSA advisories, license compliance, 0–100 risk score | `$0.00005` | `$0.005` / package | [Open on Apify Store](https://apify.com/unruffled_blackboard/osv-npm-cve-auditor) |
| **FDA Recalls & Enforcement Tracker** | `api.fda.gov` (openFDA) | Food, Drug & Medical Device recalls (Class I / II / III) | `$0.005` | `$0.003` / recall | [Open on Apify Store](https://apify.com/unruffled_blackboard/fda-recalls-enforcement) |
| **US Federal Register Rules & Notices** | `federalregister.gov/api/v1` | Final rules, proposed rules, Executive Orders, agency notices | `$0.005` | `$0.003` / document | [Open on Apify Store](https://apify.com/unruffled_blackboard/federal-register-rules) |
| **Hacker News & GitHub Trending Tech Signals** | `hn.algolia.com` & `api.github.com` | Keyword-filtered HN stories & GitHub repos by points/stars | `$0.005` | `$0.003` / signal | [Open on Apify Store](https://apify.com/unruffled_blackboard/github-hn-tech-signals) |

### Hosted Remote MCP Endpoint (All 5 Actors Pre-Loaded)

Replace `<YOUR_APIFY_TOKEN>` with your token from [Apify Console Integrations](https://console.apify.com/settings/integrations):

```text
https://mcp.apify.com/?tools=unruffled_blackboard/sec-edgar-filings-normalizer,unruffled_blackboard/osv-npm-cve-auditor,unruffled_blackboard/fda-recalls-enforcement,unruffled_blackboard/federal-register-rules,unruffled_blackboard/github-hn-tech-signals
```

#### Claude Desktop (`claude_desktop_config.json` — Hosted Remote MCP)

```json
{
  "mcpServers": {
    "public-data-apify": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://mcp.apify.com/?tools=unruffled_blackboard/sec-edgar-filings-normalizer,unruffled_blackboard/osv-npm-cve-auditor,unruffled_blackboard/fda-recalls-enforcement,unruffled_blackboard/federal-register-rules,unruffled_blackboard/github-hn-tech-signals",
        "--header",
        "Authorization: Bearer ${APIFY_TOKEN}"
      ],
      "env": {
        "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>"
      }
    }
  }
}
```

#### Cursor (`.cursor/mcp.json`), Windsurf (`mcp_config.json`) & Antigravity (Streamable HTTP)

```json
{
  "mcpServers": {
    "public-data-apify": {
      "url": "https://mcp.apify.com/?tools=unruffled_blackboard/sec-edgar-filings-normalizer,unruffled_blackboard/osv-npm-cve-auditor,unruffled_blackboard/fda-recalls-enforcement,unruffled_blackboard/federal-register-rules,unruffled_blackboard/github-hn-tech-signals",
      "headers": {
        "Authorization": "Bearer <YOUR_APIFY_TOKEN>"
      }
    }
  }
}
```

---

## Example Prompts to Try in Your AI Assistant

- **SEC EDGAR:** *"Fetch the 5 latest Form 4 insider trading filings and 8-K events for NVDA and AAPL with direct SEC archive links."*
- **OSV CVE Auditor:** *"Audit `lodash@4.17.20` (npm) and `requests@2.31.0` (PyPI) for known CVEs, licenses, and safe upgrade versions."*
- **FDA Recalls:** *"Find the latest Class I FDA food and drug recalls mentioning listeria and summarize the recalling firms."*
- **Federal Register:** *"Search recent US Federal Register rules and executive orders mentioning artificial intelligence from the FDA or FTC."*
- **HN & GitHub Signals:** *"Pull trending Hacker News discussions and GitHub repos for `MCP` and `AI agent` with at least 50 points/stars."*

---

## Why Official-API-Only Architecture?

- **Zero CAPTCHAs, Zero Proxies, Zero Breakage:** Every tool calls official government or ecosystem REST APIs directly over HTTP—never fragile DOM selectors.
- **Fast Cold Starts & Low Memory:** Pure Node.js ESM (`fetch`) with no Chromium or Playwright overhead.
- **Normalized JSON + `markdownSummary`:** Every item returns clean camelCase JSON fields plus an optional `markdownSummary` string formatted for immediate LLM context windows and RAG citations.
- **Zero-Charge Safety (Hosted Actors):** Empty or failed Apify runs never bill per-record events.

---

## Direct Apify API Snippets

### Python (`apify-client`)

```bash
pip install apify-client
```

```python
import os
from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])

# 1. Fetch normalized SEC EDGAR Form 4 & 8-K filings
sec_run = client.actor("unruffled_blackboard/sec-edgar-filings-normalizer").call(
    run_input={
        "tickers": ["AAPL", "NVDA"],
        "forms": ["4", "8-K"],
        "limitPerTicker": 5,
        "includeMarkdownSummary": True,
    }
)
for item in client.dataset(sec_run["defaultDatasetId"]).iterate_items():
    print(item["ticker"], item["form"], item["filingDate"], item["secViewerUrl"])

# 2. Audit open-source dependencies across npm & PyPI
cve_run = client.actor("unruffled_blackboard/osv-npm-cve-auditor").call(
    run_input={
        "packages": [
            {"ecosystem": "npm", "name": "lodash", "version": "4.17.20"},
            {"ecosystem": "PyPI", "name": "requests", "version": "2.31.0"},
        ],
        "includeMarkdownReport": True,
    }
)
for pkg in client.dataset(cve_run["defaultDatasetId"]).iterate_items():
    print(pkg["name"], pkg["riskLevel"], pkg["riskScore"], pkg["vulnerabilityCount"])
```

### Node.js (`apify-client`)

```bash
npm install apify-client
```

```javascript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

// Track Class I FDA recalls
const run = await client.actor('unruffled_blackboard/fda-recalls-enforcement').call({
  categories: ['food', 'drug'],
  classification: 'Class I',
  limitPerCategory: 5,
  includeMarkdownSummary: true,
});

const { items } = await client.dataset(run.defaultDatasetId).listItems();
for (const item of items) {
  console.log(`${item.recallNumber} [${item.classification}] — ${item.recallingFirm}`);
}
```

### Zero-Dependency Synchronous REST Call (`curl`)

```bash
curl -X POST \
  "https://api.apify.com/v2/acts/unruffled_blackboard~federal-register-rules/run-sync-get-dataset-items?token=${APIFY_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "artificial intelligence",
    "documentTypes": ["RULE", "PRORULE", "PRESDOCU"],
    "limit": 5,
    "includeMarkdownSummary": true
  }'
```

---

## n8n & Make (No-Code Automation)

### n8n Integration
1. Add the official **Apify** node (or **HTTP Request** node) to your n8n workflow.
2. Select **Run an Actor and get dataset items** (synchronous) and set Actor ID to any of the 5 slugs above (e.g., `unruffled_blackboard/sec-edgar-filings-normalizer`).
3. Pass your JSON input payload (e.g., `{"tickers": ["AAPL", "MSFT"], "forms": ["4", "8-K"], "limitPerTicker": 5}`).
4. Connect the output items directly to **Slack**, **Email**, **Google Sheets**, **Notion**, or an **AI Agent** node using the built-in `markdownSummary` field.

### Make (Integromat) Integration
1. Add the **Apify → Run an Actor** module (set **Run synchronously = Yes**).
2. Choose the Actor (e.g., `unruffled_blackboard/fda-recalls-enforcement` or `unruffled_blackboard/github-hn-tech-signals`).
3. Follow with **Apify → Get Dataset Items** using `defaultDatasetId` from step 1.
4. Schedule daily/hourly to route structured JSON or `markdownSummary` digests to Slack, Discord, Airtable, or your CRM.

---

## Machine-Readable Discovery Files

This repository includes machine-readable index files for AI agents, LLMs, and MCP directories:

- [`glama.json`](./glama.json) — Glama MCP server schema & maintainer verification manifest.
- [`llms.txt`](./llms.txt) — Concise LLM-readable index of all 5 Actors, MCP URL, inputs, outputs, and pricing.
- [`mcp-catalog.json`](./mcp-catalog.json) — Structured JSON catalog for automated MCP registry ingestion and tooling.
- [`DIRECTORIES.md`](./DIRECTORIES.md) — Checklist & PR templates for listing on free MCP directories (Glama, PulseMCP, Smithery, `awesome-mcp-servers`).

---

## License

This repository and MCP server are licensed under the [MIT License](./LICENSE). Data returned by each tool originates from its respective official public API (SEC EDGAR, OSV.dev, openFDA, Federal Register, Hacker News Algolia, GitHub API).
