const DEFAULT_USER_AGENT =
  process.env.PUBLIC_DATA_MCP_USER_AGENT ||
  process.env.SEC_USER_AGENT ||
  'public-data-mcp-actors/1.1.0 (https://github.com/seltamad-stack/public-data-mcp-actors)';

const FETCH_TIMEOUT_MS = 15000;

let secTickersCache = null;

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': DEFAULT_USER_AGENT,
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      const err = new Error(`HTTP ${res.status} from ${url}: ${body.slice(0, 200)}`);
      err.status = res.status;
      throw err;
    }

    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function getSecTickerMap() {
  if (secTickersCache) return secTickersCache;

  const data = await fetchJson('https://www.sec.gov/files/company_tickers.json');
  const map = new Map();
  for (const entry of Object.values(data || {})) {
    if (entry && entry.ticker && entry.cik_str != null) {
      map.set(String(entry.ticker).toUpperCase(), {
        cik: String(entry.cik_str).padStart(10, '0'),
        cikInt: String(entry.cik_str),
        title: entry.title || '',
      });
    }
  }
  secTickersCache = map;
  return map;
}

/**
 * 1. SEC EDGAR Filings Normalizer (official data.sec.gov + company_tickers.json)
 */
export async function getSecFilings({
  tickers = ['AAPL'],
  forms = [],
  limitPerTicker = 5,
  includeMarkdownSummary = true,
} = {}) {
  const tickerMap = await getSecTickerMap();
  const normalizedForms = new Set((forms || []).map((f) => String(f).trim().toUpperCase()).filter(Boolean));
  const limit = Math.max(1, Math.min(25, Number(limitPerTicker) || 5));

  const items = [];
  const errors = [];

  for (const rawTicker of tickers) {
    const ticker = String(rawTicker).trim().toUpperCase();
    if (!ticker) continue;

    const info = tickerMap.get(ticker);
    if (!info) {
      errors.push({ ticker, error: `Ticker "${ticker}" not found in SEC company_tickers.json` });
      continue;
    }

    try {
      const sub = await fetchJson(`https://data.sec.gov/submissions/CIK${info.cik}.json`);
      const recent = sub?.filings?.recent || {};
      const formArr = recent.form || [];
      const filingDateArr = recent.filingDate || [];
      const reportDateArr = recent.reportDate || [];
      const accArr = recent.accessionNumber || [];
      const docArr = recent.primaryDocument || [];
      const descArr = recent.primaryDocDescription || [];
      const companyName = sub?.name || info.title || ticker;

      let added = 0;
      for (let i = 0; i < formArr.length && added < limit; i++) {
        const form = String(formArr[i] || '').toUpperCase();
        if (normalizedForms.size > 0 && !normalizedForms.has(form)) continue;

        const accessionNumber = accArr[i] || '';
        const accNoDashes = accessionNumber.replace(/-/g, '');
        const primaryDocument = docArr[i] || '';
        const primaryDocumentUrl =
          accNoDashes && primaryDocument
            ? `https://www.sec.gov/Archives/edgar/data/${info.cikInt}/${accNoDashes}/${primaryDocument}`
            : null;
        const secViewerUrl = accNoDashes
          ? `https://www.sec.gov/Archives/edgar/data/${info.cikInt}/${accNoDashes}/${accessionNumber}-index.htm`
          : null;

        const record = {
          ticker,
          cik: info.cik,
          companyName,
          form,
          filingDate: filingDateArr[i] || null,
          reportDate: reportDateArr[i] || null,
          accessionNumber,
          primaryDocumentUrl,
          secViewerUrl,
          description: descArr[i] || form,
        };

        if (includeMarkdownSummary) {
          record.markdownSummary = `**${ticker} (${companyName}) — Form ${form}** filed on ${record.filingDate || 'N/A'} | [SEC Filing Index](${secViewerUrl || 'https://www.sec.gov/edgar'})`;
        }

        items.push(record);
        added++;
      }
    } catch (err) {
      errors.push({ ticker, error: err.message });
    }
  }

  return {
    source: 'SEC EDGAR (data.sec.gov)',
    count: items.length,
    items,
    ...(errors.length ? { errors } : {}),
  };
}

function extractFixedVersions(vuln) {
  const fixed = new Set();
  for (const aff of vuln.affected || []) {
    for (const range of aff.ranges || []) {
      for (const ev of range.events || []) {
        if (ev.fixed) fixed.add(ev.fixed);
      }
    }
  }
  return [...fixed];
}

function extractSeverityLabel(vuln) {
  const dbSeverity = vuln?.database_specific?.severity;
  if (dbSeverity) return String(dbSeverity).toUpperCase();
  const sev = Array.isArray(vuln.severity) && vuln.severity[0];
  if (sev?.score) return String(sev.score);
  return 'UNKNOWN';
}

async function fetchRegistryMetadata(ecosystem, name) {
  const eco = String(ecosystem).toLowerCase();
  try {
    if (eco === 'npm') {
      const data = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`);
      return {
        latestVersion: data.version || null,
        license: typeof data.license === 'string' ? data.license : data.license?.type || null,
        deprecated: Boolean(data.deprecated),
        description: data.description || null,
      };
    }
    if (eco === 'pypi') {
      const data = await fetchJson(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`);
      const info = data.info || {};
      return {
        latestVersion: info.version || null,
        license: info.license || null,
        deprecated: false,
        description: info.summary || null,
      };
    }
    if (eco === 'crates.io') {
      const data = await fetchJson(`https://crates.io/api/v1/crates/${encodeURIComponent(name)}`);
      const crate = data.crate || {};
      return {
        latestVersion: crate.max_stable_version || crate.newest_version || null,
        license: null,
        deprecated: false,
        description: crate.description || null,
      };
    }
  } catch {
    // Non-fatal: OSV results still stand on their own.
  }
  return { latestVersion: null, license: null, deprecated: false, description: null };
}

/**
 * 2. Open-Source Package CVE & Risk Auditor (official api.osv.dev + npm / PyPI / crates.io)
 */
export async function auditOsvPackage({
  ecosystem = 'npm',
  name,
  version,
  includeMarkdownSummary = true,
} = {}) {
  if (!name || !String(name).trim()) {
    throw new Error('Package "name" is required.');
  }

  const pkgName = String(name).trim();
  const pkgEcosystem = String(ecosystem || 'npm').trim();
  const payload = {
    package: { ecosystem: pkgEcosystem, name: pkgName },
    ...(version ? { version: String(version).trim() } : {}),
  };

  const [osvRes, meta] = await Promise.all([
    fetchJson('https://api.osv.dev/v1/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    fetchRegistryMetadata(pkgEcosystem, pkgName),
  ]);

  const rawVulns = osvRes?.vulns || [];
  const vulnerabilities = rawVulns.map((v) => ({
    id: v.id,
    aliases: v.aliases || [],
    summary: v.summary || v.details?.slice(0, 180) || 'No summary provided',
    severity: extractSeverityLabel(v),
    published: v.published || null,
    modified: v.modified || null,
    fixedVersions: extractFixedVersions(v),
    referenceUrl: v.references?.[0]?.url || `https://osv.dev/vulnerability/${v.id}`,
  }));

  const criticalHighCount = vulnerabilities.filter((v) =>
    /CRITICAL|HIGH/i.test(v.severity)
  ).length;

  const isOutdated = Boolean(version && meta.latestVersion && String(version) !== String(meta.latestVersion));
  const riskFactors = [];
  let riskScore = 0;

  if (vulnerabilities.length > 0) {
    riskScore += Math.min(70, vulnerabilities.length * 15 + criticalHighCount * 15);
    riskFactors.push(`${vulnerabilities.length} known OSV advisories (${criticalHighCount} critical/high)`);
  }
  if (isOutdated) {
    riskScore += 15;
    riskFactors.push(`Outdated version (${version} vs latest ${meta.latestVersion})`);
  }
  if (meta.deprecated) {
    riskScore += 15;
    riskFactors.push('Package is marked deprecated in registry');
  }

  riskScore = Math.min(100, riskScore);
  const riskLevel =
    riskScore >= 75 ? 'CRITICAL' : riskScore >= 50 ? 'HIGH' : riskScore >= 20 ? 'MEDIUM' : 'LOW';

  const result = {
    source: 'OSV.dev + Official Package Registry',
    ecosystem: pkgEcosystem,
    name: pkgName,
    queriedVersion: version || null,
    latestVersion: meta.latestVersion,
    isOutdated,
    license: meta.license,
    deprecated: meta.deprecated,
    vulnerabilityCount: vulnerabilities.length,
    criticalHighCount,
    riskScore,
    riskLevel,
    riskFactors,
    vulnerabilities: vulnerabilities.slice(0, 25),
  };

  if (includeMarkdownSummary) {
    result.markdownSummary =
      `**${pkgEcosystem}:${pkgName}${version ? `@${version}` : ''}** — Risk: **${riskLevel} (${riskScore}/100)** | ` +
      `Vulnerabilities: ${vulnerabilities.length} (${criticalHighCount} critical/high) | ` +
      `Latest: ${meta.latestVersion || 'unknown'} | License: ${meta.license || 'unknown'}`;
  }

  return result;
}

/**
 * 3. FDA Recalls & Enforcement Tracker (official api.fda.gov)
 */
export async function getFdaRecalls({
  categories = ['food'],
  classification,
  searchQuery,
  limitPerCategory = 5,
  includeMarkdownSummary = true,
} = {}) {
  const validCategories = ['food', 'drug', 'device'];
  const selected = (categories || ['food'])
    .map((c) => String(c).toLowerCase())
    .filter((c) => validCategories.includes(c));
  const targetCategories = selected.length ? selected : ['food'];
  const limit = Math.max(1, Math.min(25, Number(limitPerCategory) || 5));

  const items = [];
  const errors = [];

  for (const category of targetCategories) {
    const clauses = [];
    if (classification) {
      clauses.push(`classification:"${String(classification).replace(/"/g, '')}"`);
    }
    if (searchQuery) {
      const safe = String(searchQuery).replace(/"/g, '').trim();
      if (safe) {
        clauses.push(`(product_description:"${safe}"+OR+reason_for_recall:"${safe}"+OR+recalling_firm:"${safe}")`);
      }
    }

    const params = [`limit=${limit}`, 'sort=report_date:desc'];
    if (clauses.length) {
      params.push(`search=${clauses.join('+AND+')}`);
    }
    const url = `https://api.fda.gov/${category}/enforcement.json?${params.join('&')}`;

    try {
      const data = await fetchJson(url);
      for (const r of data.results || []) {
        const record = {
          category,
          recallNumber: r.recall_number || null,
          status: r.status || null,
          classification: r.classification || null,
          productDescription: r.product_description || null,
          reasonForRecall: r.reason_for_recall || null,
          recallingFirm: r.recalling_firm || null,
          state: r.state || null,
          country: r.country || null,
          recallInitiationDate: r.recall_initiation_date || null,
          reportDate: r.report_date || null,
          distributionPattern: r.distribution_pattern || null,
          voluntaryMandated: r.voluntary_mandated || null,
        };

        if (includeMarkdownSummary) {
          record.markdownSummary = `**[FDA ${category.toUpperCase()} — ${record.classification || 'Unclassified'}]** ${record.recallingFirm || 'Unknown firm'} (${record.reportDate || 'N/A'}): ${(record.reasonForRecall || '').slice(0, 180)}`;
        }
        items.push(record);
      }
    } catch (err) {
      if (err.status === 404) {
        // openFDA returns 404 when zero matches exist for a query
        continue;
      }
      errors.push({ category, error: err.message });
    }
  }

  return {
    source: 'openFDA (api.fda.gov)',
    count: items.length,
    items,
    ...(errors.length ? { errors } : {}),
  };
}

/**
 * 4. US Federal Register Rules, Executive Orders & Notices (official federalregister.gov/api/v1)
 */
export async function getFederalRegisterDocs({
  query,
  documentTypes = [],
  agencies = [],
  limit = 5,
  includeMarkdownSummary = true,
} = {}) {
  const perPage = Math.max(1, Math.min(25, Number(limit) || 5));
  const params = new URLSearchParams();
  params.set('per_page', String(perPage));
  params.set('order', 'newest');

  if (query && String(query).trim()) {
    params.set('conditions[term]', String(query).trim());
  }
  for (const t of documentTypes || []) {
    if (t) params.append('conditions[type][]', String(t).trim().toUpperCase());
  }
  for (const a of agencies || []) {
    if (a) params.append('conditions[agencies][]', String(a).trim().toLowerCase());
  }

  const url = `https://www.federalregister.gov/api/v1/documents.json?${params.toString()}`;
  const data = await fetchJson(url);

  const items = (data.results || []).map((doc) => {
    const agencyNames = (doc.agencies || []).map((a) => a.name || a.raw_name).filter(Boolean);
    const record = {
      documentNumber: doc.document_number || null,
      title: doc.title || null,
      type: doc.type || null,
      publicationDate: doc.publication_date || null,
      agencies: agencyNames,
      abstract: doc.abstract || null,
      htmlUrl: doc.html_url || null,
      pdfUrl: doc.pdf_url || null,
      citation: doc.citation || null,
      significant: Boolean(doc.significant),
    };

    if (includeMarkdownSummary) {
      record.markdownSummary = `**[${record.type || 'DOC'}]** ${record.title} (${record.publicationDate || 'N/A'}) — ${agencyNames.join(', ') || 'Federal Register'} | [Read](${record.htmlUrl})`;
    }
    return record;
  });

  return {
    source: 'US Federal Register (federalregister.gov/api/v1)',
    count: items.length,
    totalAvailable: data.count ?? items.length,
    items,
  };
}

/**
 * 5. Hacker News & GitHub Trending Tech Signals (official Algolia HN + GitHub Search API)
 */
export async function getTechSignals({
  keywords = ['MCP'],
  sources = ['hackernews', 'github'],
  limitPerSource = 5,
  minPointsOrStars = 20,
  includeMarkdownSummary = true,
} = {}) {
  const limit = Math.max(1, Math.min(25, Number(limitPerSource) || 5));
  const minScore = Math.max(0, Number(minPointsOrStars) || 0);
  const enabledSources = new Set((sources || ['hackernews', 'github']).map((s) => String(s).toLowerCase()));

  const items = [];
  const errors = [];

  for (const rawKw of keywords || ['MCP']) {
    const keyword = String(rawKw).trim();
    if (!keyword) continue;

    if (enabledSources.has('hackernews')) {
      try {
        const hnUrl =
          `https://hn.algolia.com/api/v1/search_by_date?tags=story` +
          `&query=${encodeURIComponent(keyword)}` +
          `&numericFilters=${encodeURIComponent(`points>=${minScore}`)}` +
          `&hitsPerPage=${limit}`;
        const data = await fetchJson(hnUrl);
        for (const hit of data.hits || []) {
          const discussionUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
          const record = {
            source: 'hackernews',
            keyword,
            id: String(hit.objectID),
            title: hit.title || 'Untitled HN Story',
            url: hit.url || discussionUrl,
            discussionUrl,
            author: hit.author || null,
            score: hit.points ?? 0,
            commentsOrForks: hit.num_comments ?? 0,
            language: null,
            createdAt: hit.created_at || null,
            summary: hit.story_text ? hit.story_text.slice(0, 240) : null,
          };
          if (includeMarkdownSummary) {
            record.markdownSummary = `**[HN | ${record.score} pts]** [${record.title}](${record.url}) ([discussion](${discussionUrl}))`;
          }
          items.push(record);
        }
      } catch (err) {
        errors.push({ source: 'hackernews', keyword, error: err.message });
      }
    }

    if (enabledSources.has('github')) {
      try {
        const q = minScore > 0 ? `${keyword} stars:>=${minScore}` : keyword;
        const ghUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=${limit}`;
        const headers = { Accept: 'application/vnd.github+json' };
        if (process.env.GITHUB_TOKEN) {
          headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        }
        const data = await fetchJson(ghUrl, { headers });
        for (const repo of data.items || []) {
          const record = {
            source: 'github',
            keyword,
            id: String(repo.id),
            title: repo.full_name,
            url: repo.html_url,
            discussionUrl: repo.html_url,
            author: repo.owner?.login || null,
            score: repo.stargazers_count ?? 0,
            commentsOrForks: repo.forks_count ?? 0,
            language: repo.language || null,
            createdAt: repo.created_at || null,
            summary: repo.description || null,
          };
          if (includeMarkdownSummary) {
            record.markdownSummary = `**[GitHub | ${record.score} ★]** [${record.title}](${record.url}) — ${record.summary || 'No description'}`;
          }
          items.push(record);
        }
      } catch (err) {
        errors.push({ source: 'github', keyword, error: err.message });
      }
    }
  }

  return {
    source: 'Hacker News Algolia + GitHub Search API',
    count: items.length,
    items,
    ...(errors.length ? { errors } : {}),
  };
}
