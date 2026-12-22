# Free MCP Directory Submission Checklist

Use this checklist to distribute `seltamad-stack/public-data-mcp-actors` across high-traffic, free MCP directories and developer indexes.

## Directory Checklist

| Directory | Submission URL | Cost | Status | Notes |
| :--- | :--- | :---: | :---: | :--- |
| **Glama MCP Directory** | https://glama.ai/mcp/servers/submit | Free | [ ] | Submit repo URL `https://github.com/seltamad-stack/public-data-mcp-actors` + hosted endpoint `https://mcp.apify.com`. |
| **PulseMCP** | https://www.pulsemcp.com/submit | Free | [ ] | Submit under Finance / Security / Legal / Developer Data; link to `README.md` and `mcp-catalog.json`. |
| **Smithery** | https://smithery.ai/new | Free | [ ] | Register remote Streamable HTTP MCP server (`https://mcp.apify.com`) referencing this repository. |
| **awesome-mcp-servers (punkpeye)** | https://github.com/punkpeye/awesome-mcp-servers | Free | [ ] | Open a clean PR using the template below under **Data Platforms** or **Finance & Fintech**. |
| **mcp.so** | https://mcp.so/submit | Free | [ ] | Submit GitHub repo URL; auto-parses `README.md` and `llms.txt`. |

---

## Standard Listing Copy (Copy-Paste)

- **Name:** Public-Data MCP Actors (SEC EDGAR, OSV CVE, openFDA, Federal Register, HN/GitHub)
- **Repository:** `https://github.com/seltamad-stack/public-data-mcp-actors`
- **Remote MCP URL:** `https://mcp.apify.com/?tools=unruffled_blackboard/sec-edgar-filings-normalizer,unruffled_blackboard/osv-npm-cve-auditor,unruffled_blackboard/fda-recalls-enforcement,unruffled_blackboard/federal-register-rules,unruffled_blackboard/github-hn-tech-signals`
- **One-Line Summary:** Five zero-CAPTCHA, official-API Apify MCP tools returning normalized JSON and LLM-ready Markdown for SEC EDGAR filings, OSV.dev CVE audits, FDA recalls, US Federal Register rules, and Hacker News/GitHub tech signals.
- **Tags:** `mcp`, `mcp-server`, `apify`, `ai-agents`, `sec-edgar`, `osv`, `openfda`, `federal-register`

---

## `awesome-mcp-servers` Pull Request Template

### Entry Line (Markdown)

```markdown
- [seltamad-stack/public-data-mcp-actors](https://github.com/seltamad-stack/public-data-mcp-actors) ☁️ - Five official-API, zero-CAPTCHA Apify MCP Actors returning normalized JSON and LLM-ready Markdown for SEC EDGAR filings, OSV.dev package CVE audits, FDA recalls, US Federal Register rules, and Hacker News/GitHub tech signals.
```

### PR Title & Description

**Title:** `Add Public-Data MCP Actors (SEC EDGAR, OSV CVE, openFDA, Federal Register, HN/GitHub)`

**Body:**
```markdown
## Description
Adds **Public-Data MCP Actors**, a collection of 5 hosted, official-API-only Apify Actors exposed via `https://mcp.apify.com`:
1. **SEC EDGAR Filings & Insider Trading Normalizer** (`Form 4`, `8-K`, `10-K`, `10-Q`)
2. **Open-Source Package CVE & Risk Auditor** (`npm`, `PyPI`, `Go`, `crates.io` via `OSV.dev`)
3. **FDA Recalls & Enforcement Tracker** (`Food`, `Drug`, `Device` via `openFDA`)
4. **US Federal Register Rules & Notices** (`RULE`, `PRORULE`, `PRESDOCU`, `NOTICE`)
5. **Hacker News & GitHub Trending Tech Signals** (`hn.algolia.com` & `api.github.com`)

## Verification
- All 5 Actors are live and published on Apify Store.
- Includes copy-paste MCP config for Claude Desktop, Cursor, Windsurf, and Antigravity.
- Includes machine-readable `llms.txt` and `mcp-catalog.json`.
```
