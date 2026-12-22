#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  auditOsvPackage,
  getFdaRecalls,
  getFederalRegisterDocs,
  getSecFilings,
  getTechSignals,
} from './tools.js';

const server = new McpServer({
  name: 'public-data-mcp-actors',
  version: '1.1.0',
});

function ok(data) {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function fail(err) {
  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: `Error: ${err instanceof Error ? err.message : String(err)}`,
      },
    ],
  };
}

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

server.registerTool(
  'get_sec_filings',
  {
    title: 'SEC EDGAR Filings & Insider Trading',
    description:
      'Fetch normalized SEC EDGAR filings (Form 4 insider trades, 8-K events, 10-K/10-Q reports) directly from official data.sec.gov and company_tickers.json.',
    inputSchema: {
      tickers: z
        .array(z.string().min(1))
        .min(1)
        .max(10)
        .default(['AAPL'])
        .describe('Stock ticker symbols (e.g. ["AAPL", "NVDA"]).'),
      forms: z
        .array(z.string())
        .optional()
        .describe('Optional SEC form filter (e.g. ["4", "8-K", "10-K", "10-Q"]).'),
      limitPerTicker: z
        .number()
        .int()
        .min(1)
        .max(25)
        .default(5)
        .describe('Maximum number of filings to return per ticker (1-25).'),
      includeMarkdownSummary: z
        .boolean()
        .default(true)
        .describe('Include a concise LLM-ready markdownSummary on each filing.'),
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  async (args) => {
    try {
      return ok(await getSecFilings(args));
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'audit_osv_package',
  {
    title: 'OSV.dev Open-Source Package CVE & Risk Auditor',
    description:
      'Audit an open-source package (npm, PyPI, crates.io, Go, etc.) against official api.osv.dev advisories and registry metadata for CVEs, fixed versions, license, and 0-100 risk score.',
    inputSchema: {
      ecosystem: z
        .enum(['npm', 'PyPI', 'Go', 'crates.io', 'Maven', 'NuGet', 'Packagist', 'RubyGems'])
        .default('npm')
        .describe('OSV package ecosystem (e.g. "npm", "PyPI", "crates.io", "Go").'),
      name: z.string().min(1).describe('Package name (e.g. "lodash", "requests").'),
      version: z
        .string()
        .optional()
        .describe('Optional specific version to check (e.g. "4.17.20").'),
      includeMarkdownSummary: z
        .boolean()
        .default(true)
        .describe('Include a concise LLM-ready markdownSummary.'),
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  async (args) => {
    try {
      return ok(await auditOsvPackage(args));
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'get_fda_recalls',
  {
    title: 'FDA Recalls & Enforcement Tracker',
    description:
      'Query official openFDA (api.fda.gov) enforcement reports for Food, Drug, and Medical Device recalls (Class I / II / III).',
    inputSchema: {
      categories: z
        .array(z.enum(['food', 'drug', 'device']))
        .min(1)
        .default(['food'])
        .describe('FDA recall categories to query: "food", "drug", and/or "device".'),
      classification: z
        .enum(['Class I', 'Class II', 'Class III'])
        .optional()
        .describe('Optional FDA hazard classification filter.'),
      searchQuery: z
        .string()
        .optional()
        .describe('Optional keyword to match product description, reason for recall, or firm.'),
      limitPerCategory: z
        .number()
        .int()
        .min(1)
        .max(25)
        .default(5)
        .describe('Maximum recall records per category (1-25).'),
      includeMarkdownSummary: z
        .boolean()
        .default(true)
        .describe('Include a concise LLM-ready markdownSummary on each recall.'),
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  async (args) => {
    try {
      return ok(await getFdaRecalls(args));
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'get_federal_register_docs',
  {
    title: 'US Federal Register Rules & Notices',
    description:
      'Search official US Federal Register (federalregister.gov/api/v1) final rules, proposed rules, Executive Orders, and agency notices.',
    inputSchema: {
      query: z
        .string()
        .optional()
        .describe('Full-text search term (e.g. "artificial intelligence").'),
      documentTypes: z
        .array(z.enum(['RULE', 'PRORULE', 'NOTICE', 'PRESDOCU']))
        .optional()
        .describe('Optional document types: RULE, PRORULE, NOTICE, PRESDOCU.'),
      agencies: z
        .array(z.string())
        .optional()
        .describe('Optional Federal Register agency slugs (e.g. ["food-and-drug-administration"]).'),
      limit: z
        .number()
        .int()
        .min(1)
        .max(25)
        .default(5)
        .describe('Maximum documents to return (1-25).'),
      includeMarkdownSummary: z
        .boolean()
        .default(true)
        .describe('Include a concise LLM-ready markdownSummary on each document.'),
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  async (args) => {
    try {
      return ok(await getFederalRegisterDocs(args));
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'get_tech_signals',
  {
    title: 'Hacker News & GitHub Tech Signals',
    description:
      'Fetch keyword-filtered developer trend signals from official Hacker News Algolia API and GitHub Search API.',
    inputSchema: {
      keywords: z
        .array(z.string().min(1))
        .min(1)
        .max(5)
        .default(['MCP'])
        .describe('Keywords to track (e.g. ["MCP", "AI agent"]).'),
      sources: z
        .array(z.enum(['hackernews', 'github']))
        .min(1)
        .default(['hackernews', 'github'])
        .describe('Signal sources to query: "hackernews" and/or "github".'),
      limitPerSource: z
        .number()
        .int()
        .min(1)
        .max(25)
        .default(5)
        .describe('Maximum items per keyword and source (1-25).'),
      minPointsOrStars: z
        .number()
        .int()
        .min(0)
        .default(20)
        .describe('Minimum HN points or GitHub stars.'),
      includeMarkdownSummary: z
        .boolean()
        .default(true)
        .describe('Include a concise LLM-ready markdownSummary on each signal.'),
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  async (args) => {
    try {
      return ok(await getTechSignals(args));
    } catch (err) {
      return fail(err);
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Fatal MCP server error:', err);
  process.exit(1);
});
