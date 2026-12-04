#!/usr/bin/env node
/**
 * Daily live updater for tivrin/tech-internships-2026
 * Fetches live, verified openings from Tivrin's public MCP endpoint
 * (https://tivrin.com/mcp/public), resolves clean canonical
 * https://tivrin.com/jobs/<slug> URLs, and regenerates README.md,
 * data/jobs.json, and data/jobs.csv.
 *
 * Zero external dependencies — runs on Node 20+.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MCP_URL = "https://tivrin.com/mcp/public";
const USER_AGENT = "TivrinOpenSourceBoard/1.0 (+https://github.com/tivrin/tech-internships-2026)";

const MIN_TOTAL_JOBS = Number(process.env.MIN_JOBS || 150);
const RESOLVE_CONCURRENCY = 10;
const MODE = "internships";

const CATEGORIES = [
  {
    "id": "international-remote-internships",
    "title": "International & Remote Internships (US, UK, Europe, UAE & Global)",
    "anchor": "international--remote-internships-us-uk-europe-uae--global",
    "blurb": "Summer, off-cycle, and co-op internships across the US, UK, Canada, Europe, UAE, Saudi Arabia, and Remote Worldwide.",
    "target": 50,
    "maxPerEmployer": 3,
    "queries": [
      {
        "country": "US",
        "job_type": "Internship",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 0
      },
      {
        "country": "GB",
        "job_type": "Internship",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 0
      },
      {
        "country": "REMOTE",
        "job_type": "Internship",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 0
      },
      {
        "country": "ABROAD",
        "job_type": "Internship",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 0
      },
      {
        "country": "ABROAD",
        "job_type": "Internship",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 25
      },
      {
        "country": "ABROAD",
        "job_type": "Internship",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 50
      },
      {
        "country": "AE",
        "job_type": "Internship",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "country": "CA",
        "query": "Intern",
        "posted_within_days": 90,
        "limit": 25,
        "offset": 0
      }
    ]
  },
  {
    "id": "software-engineering-internships",
    "title": "Software Engineering, Frontend & Cloud Internships",
    "anchor": "software-engineering-frontend--cloud-internships",
    "blurb": "Backend, full-stack, mobile, cloud, DevOps, QA, and security engineering internships at verified employers.",
    "target": 60,
    "maxPerEmployer": 3,
    "queries": [
      {
        "job_type": "Internship",
        "field": "software",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "software",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 25
      },
      {
        "job_type": "Internship",
        "field": "software",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 50
      },
      {
        "job_type": "Internship",
        "field": "frontend",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "devops",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "security",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "qa",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      }
    ]
  },
  {
    "id": "ai-ml-data-internships",
    "title": "AI, Machine Learning & Data Internships",
    "anchor": "ai-machine-learning--data-internships",
    "blurb": "Applied AI, ML research, data science, data engineering, and analytics internships.",
    "target": 50,
    "maxPerEmployer": 3,
    "queries": [
      {
        "job_type": "Internship",
        "field": "data-science",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "data-science",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 25
      },
      {
        "job_type": "Internship",
        "field": "data-analytics",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "data-analytics",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 25
      },
      {
        "job_type": "Internship",
        "query": "AI",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "query": "Machine Learning",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      }
    ]
  },
  {
    "id": "finance-quant-product-internships",
    "title": "Finance, Quant, Consulting & Product Internships",
    "anchor": "finance-quant-consulting--product-internships",
    "blurb": "Investment banking, corporate finance, quant research, strategy consulting, product management, and design internships.",
    "target": 55,
    "maxPerEmployer": 3,
    "queries": [
      {
        "job_type": "Internship",
        "field": "finance",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "finance",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 25
      },
      {
        "job_type": "Internship",
        "field": "accounting",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "consulting",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "product",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "design",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      }
    ]
  },
  {
    "id": "core-hardware-ops-internships",
    "title": "Hardware, Core Engineering & Operations Internships",
    "anchor": "hardware-core-engineering--operations-internships",
    "blurb": "Semiconductor, embedded systems, mechanical, electrical, supply chain, and business operations internships.",
    "target": 45,
    "maxPerEmployer": 3,
    "queries": [
      {
        "job_type": "Internship",
        "field": "electrical",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "mechanical",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "operations",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "supply-chain",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      },
      {
        "job_type": "Internship",
        "field": "marketing",
        "posted_within_days": 60,
        "limit": 25,
        "offset": 0
      }
    ]
  }
];

const JUNK_EMPLOYER_RE =
  /^(confidential|anonymous|unknown|n\/a|none|hiring for|client of|leading\s|reputed\s|candidate experience|hr[\s\-–]+talent|talent acquisition|career\s*portal|apply\s*now|home\s*\|)|\b(recruitment agency|placement services?|manpower|staffing solutions?|quess corp|teamlease|adecco|randstad|kelly services|alliance recruitment|abc consultants|20four7va|careerjet|shine\.com|naukri|apna|ewor|jobgether|workers town|jobbasket|welo global|dataannotation|outlier\.ai|remotasks|telus international ai)\b/i;

const GLOBAL_OFF_TOPIC_RE =
  /\b(bell attendant|receptionist|housekeeping|steward|waiter|waitress|commis|chef de partie|sous chef|barista|bartender|beautician|beauty consultant|consultant beauty|salon|spa therapist|massage|room attendant|laundry|valet|concierge|f&b attendant|f&b intern|pool attendant|lifeguard|chauffeur|driver|security guard|cleaner|janitor|dishwasher|kitchen helper|butcher|baker|hostess|unpaid|volunteer|co-founder\s*\/\s*c[eiotm]o|lyrics evaluator|telecaller|bpo voice|delivery boy|delivery partner|field collection|peon|office boy|pm internship|gst)\b/i;

const AI_SIGNAL_RE =
  /\b(ai|ml|llm|genai|gen ai|machine learning|deep learning|data scientist|data science|data engineer|data analyst|analytics|mlops|nlp|natural language|computer vision|reinforcement|pytorch|tensorflow|rag|agentic|transformer|research engineer|research scientist|applied scientist|quantitative|bi developer|business intelligence|snowflake|databricks|spark|dbt|neural|speech|vision)\b/i;

const INTERN_SIGNAL_RE =
  /\b(intern|internship|co-op|coop|summer analyst|winter analyst|off-cycle|industrial trainee|graduate intern|student trainee|apprentice)\b/i;

const FINANCE_SIGNAL_RE =
  /\b(finance|financial|fp&a|fpa|investment banking|valuation|m&a|mergers|equity research|treasury|credit|audit|auditor|assurance|accounting|accountant|chartered accountant|\bca\b|cpa|acca|cfa|tax|direct tax|transfer pricing|controllership|controller|consulting|consultant|strategy|advisory|risk|actuarial|fund|wealth|private equity|venture capital|portfolio|banking|underwriting|ifrs|gaap|reconciliation|accounts payable|accounts receivable|bookkeep|billing|costing)\b/i;

function cleanEmployer(raw) {
  if (!raw || typeof raw !== "string") return "";
  let s = raw
    .replace(/^match me resume match\s*\|\s*/i, "")
    .replace(/^jobs?\s+at\s+/i, "")
    .replace(/\s*\|\s*careers?$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > 48) {
    s = s.replace(/\s+(Private Limited|Pvt\.?\s*Ltd\.?|Limited|Inc\.?|LLC|LLP|Corporation|Corp\.?)$/i, "").trim();
  }
  return s;
}

function cleanTitle(raw) {
  if (!raw || typeof raw !== "string") return "";
  let s = raw
    .replace(/\s+/g, " ")
    .replace(/^[\-\|\s]+|[\-\|\s]+$/g, "")
    .trim();
  if (s.length > 78) {
    s = s.slice(0, 75).replace(/\s+\S*$/, "").trim() + "…";
  }
  return s;
}

function cleanLocation(raw, country, workMode) {
  let s = String(raw || "").replace(/\s+/g, " ").trim();
  s = s.replace(/,\s*United Arab Emirates$/i, ", UAE");
  s = s.replace(/,\s*United Kingdom$/i, ", UK");
  s = s.replace(/,\s*United States$/i, ", USA");
  s = s.replace(/,\s*Saudi Arabia$/i, ", KSA");
  if (!s) {
    s = country === "REMOTE" ? "Remote, Worldwide" : country || "Global";
  }
  const parts = s.split(",").map((x) => x.trim()).filter(Boolean);
  if (parts.length > 3) {
    s = `${parts[0]}, ${parts[parts.length - 1]}`;
  }
  if (s.length > 34) {
    s = s.slice(0, 31).trim() + "…";
  }
  if (workMode === "Remote" && !/remote/i.test(s)) {
    return `${s} (Remote)`;
  }
  return s;
}

function formatDate(iso) {
  if (!iso || typeof iso !== "string") return "Recent";
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00Z" : ""));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function escapeMd(text) {
  return String(text || "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

function escapeCsv(val) {
  const s = String(val ?? "");
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function normalizeKey(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function formatDetails(job) {
  const tags = [];
  if (job.remote_scope === "remote_worldwide") tags.push("Worldwide");
  else if (job.work_mode === "Remote") tags.push("Remote");
  else if (job.work_mode === "Hybrid") tags.push("Hybrid");
  if (job.visa_sponsored) tags.push("Visa");
  if (job.pay) tags.push(job.pay);
  return tags.length ? tags.join(" · ") : "Direct portal";
}

function isAcceptableJob(job) {
  const employer = cleanEmployer(job.employer);
  const title = cleanTitle(job.title);
  if (!employer || employer.length < 2 || employer.length > 60) return false;
  if (!title || title.length < 3) return false;
  if (JUNK_EMPLOYER_RE.test(employer)) return false;
  if (GLOBAL_OFF_TOPIC_RE.test(title)) return false;
  if (/\bgst\b/i.test(title) || /\bgst\b/i.test(employer)) return false;

  if (MODE === "ai-ml") {
    if (!AI_SIGNAL_RE.test(title)) return false;
    if (/\b(evaluator|annotator|transcription|audio contributor|data labeler|prompt writer)\b/i.test(title)) return false;
  } else if (MODE === "internships") {
    if (!INTERN_SIGNAL_RE.test(title) && job.job_type !== "Internship") return false;
    if (/\b(sales intern|telecalling|kitchen|culinary|housekeeping|front office|guest relations|pastry)\b/i.test(title)) return false;
  } else if (MODE === "gulf") {
    if (/\b(hotel|reservations agent|bell|front desk|kitchen|steward|commis|culinary|pastry|housekeeping|guest service|barista|lifeguard|spa)\b/i.test(title)) return false;
  } else if (MODE === "finance") {
    if (!FINANCE_SIGNAL_RE.test(title)) return false;
    if (/\b(collection agent|field collection|loan recovery|telesales|telecaller)\b/i.test(title)) return false;
  }

  return true;
}

function scoreJob(job) {
  let score = 0;
  const days = typeof job.posted_days_ago === "number" ? job.posted_days_ago : 20;
  score += Math.max(0, 45 - days) * 3;
  if (job.pay) score += 26;
  if (job.remote_scope === "remote_worldwide") score += 16;
  else if (job.work_mode === "Remote") score += 10;
  if (job.visa_sponsored) score += 10;
  if (["US", "GB", "DE", "SG", "CA", "AU", "AE", "SA", "QA", "REMOTE"].includes(job.country)) {
    score += 8;
  }
  return score;
}

async function callMcpSearch(args, attempt = 1) {
  try {
    const res = await fetch(MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Math.floor(Math.random() * 1e6),
        method: "tools/call",
        params: { name: "search_jobs", arguments: args },
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (res.status === 429) {
      const ra = Number(res.headers.get("retry-after") || 0);
      const waitMs = ra > 0 ? Math.min(ra * 1000, 30000) : 4000 * attempt;
      if (attempt < 5) {
        await new Promise((r) => setTimeout(r, waitMs));
        return callMcpSearch(args, attempt + 1);
      }
      throw new Error("HTTP 429 rate limited");
    }
    if (res.status >= 500) {
      throw new Error(`HTTP ${res.status}`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data?.result?.structuredContent?.jobs || [];
  } catch (err) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 2500 * attempt));
      return callMcpSearch(args, attempt + 1);
    }
    console.warn(`MCP query failed (${JSON.stringify(args)}): ${err.message}`);
    return [];
  }
}

async function resolveCanonicalUrl(jobId, attempt = 1) {
  const shortUrl = `https://tivrin.com/c/ai/${jobId}`;
  try {
    const res = await fetch(shortUrl, {
      method: "HEAD",
      redirect: "manual",
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    let loc = res.headers.get("location") || "";
    if (!loc && res.status === 405) {
      const resGet = await fetch(shortUrl, {
        method: "GET",
        redirect: "manual",
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(15000),
      });
      loc = resGet.headers.get("location") || "";
    }
    if (!loc) return null;
    const clean = loc.split("?")[0].trim();
    if (!clean.startsWith("https://tivrin.com/jobs/")) return null;
    return clean;
  } catch (err) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 1000 * attempt));
      return resolveCanonicalUrl(jobId, attempt + 1);
    }
    return null;
  }
}

async function mapConcurrent(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      results[cur] = await fn(items[cur], cur);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

function buildCsv(sections) {
  const header = ["category", "employer", "title", "location", "country", "work_mode", "pay", "posted_on", "url"];
  const lines = [header.join(",")];
  for (const s of sections) {
    for (const j of s.jobs) {
      lines.push(
        [
          s.title,
          j.employer,
          j.title,
          j.location,
          j.country || "",
          j.work_mode || "",
          j.pay || "",
          j.posted_on || "",
          j.url,
        ]
          .map(escapeCsv)
          .join(",")
      );
    }
  }
  return lines.join("\n") + "\n";
}

function buildReadme(sections, updatedIso) {
  const totalJobs = sections.reduce((sum, s) => sum + s.jobs.length, 0);
  const distinctEmployers = new Set(
    sections.flatMap((s) => s.jobs.map((j) => normalizeKey(j.employer)))
  ).size;
  const updatedHuman = new Date(updatedIso).toUTCString().replace("GMT", "UTC");

  const summaryRows = sections
    .map(
      (s) =>
        `| [${s.title}](#${s.anchor}) | **${s.jobs.length}** | ${s.blurb.split(".")[0]}. |`
    )
    .join("\n");

  const sectionBlocks = sections
    .map((s) => {
      const rows = s.jobs
        .map((j) => {
          return `| **${escapeMd(j.employer)}** | ${escapeMd(j.title)} | ${escapeMd(j.location)} | ${escapeMd(j.details)} | ${escapeMd(j.posted_short)} | [Apply →](${j.url}) |`;
        })
        .join("\n");

      return `## ${s.title}

> ${s.blurb}

| Company | Role | Location | Pay / Mode | Posted | Apply |
| :--- | :--- | :--- | :--- | :---: | :---: |
${rows}

<p align="right"><a href="#global-tech-ai--finance-internships-2026">↑ Back to top</a></p>`;
    })
    .join("\n\n---\n\n");

  return `<div align="center">

<a href="https://tivrin.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-white-2400.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-2400.png" />
    <img alt="Tivrin: AI Job Search & Hiring" src="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-on-ink-2400.png" width="220" />
  </picture>
</a>

# Global Tech, AI & Finance Internships (2026)

**Apply to any job in 1 click. Never fill out a career portal again.**

Daily auto-updated board of **${totalJobs} live, verified Global & Remote Software, AI/ML, Data, Product, and Finance internships** across **${distinctEmployers} employers**, synced directly from official company career portals via [**Tivrin**](https://tivrin.com) (**600,000+ open opportunities across 33,000+ employers**).

<p>
  <a href="https://chromewebstore.google.com/detail/ai-job-copilot-by-tivrin/lgbahmiopiikenffpkiddgokmfojeljo"><img src="https://img.shields.io/badge/Chrome_Extension-1--Click_Apply-111111?style=for-the-badge&logo=googlechrome&logoColor=FACC15" alt="Install Tivrin Chrome Extension" /></a>
  <a href="https://tivrin.com/internships"><img src="https://img.shields.io/badge/Browse_Internships-tivrin.com-111111?style=for-the-badge&logo=safari&logoColor=FACC15" alt="Browse Jobs on Tivrin" /></a>
  <a href="https://tivrin.com/off-campus"><img src="https://img.shields.io/badge/Off--Campus_Drives-tivrin.com-111111?style=for-the-badge&logo=globe&logoColor=FACC15" alt="Explore Tivrin Hub" /></a>
  <a href="https://t.me/tivrinjobs"><img src="https://img.shields.io/badge/Telegram_Alerts-@tivrinjobs-111111?style=for-the-badge&logo=telegram&logoColor=38BDF8" alt="Telegram Job Alerts" /></a>
  <a href="https://apps.apple.com/in/app/id6831881624"><img src="https://img.shields.io/badge/iOS-App_Store-111111?style=for-the-badge&logo=apple&logoColor=white" alt="Tivrin iOS App" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Verified_Openings-${totalJobs}-16a34a?style=flat-square" alt="Verified Openings" />
  <img src="https://img.shields.io/badge/Updates-Daily_at_05:30_UTC-2563eb?style=flat-square" alt="Daily Auto Update" />
  <img src="https://img.shields.io/badge/Formats-Markdown_%7C_JSON_%7C_CSV-111111?style=flat-square" alt="Open Data Formats" />
</p>

</div>

> **⚡ Apply in 1 click across Workday, Greenhouse, Lever, Ashby, and every company's careers site:** Install the [**AI Job Copilot by Tivrin Chrome Extension**](https://chromewebstore.google.com/detail/ai-job-copilot-by-tivrin/lgbahmiopiikenffpkiddgokmfojeljo) ([extension guide](https://tivrin.com/extension)). Star this repo to track fresh verified roles daily.

**Query live roles & stated salaries directly inside Claude, ChatGPT, or Cursor (MCP):**

\`\`\`bash
claude mcp add --transport http tivrin-public https://tivrin.com/mcp/public
\`\`\`

---

## Live Board Overview

- **Last synced:** \`${updatedHuman}\`
- **Live verified roles in this board:** **${totalJobs}** across **${distinctEmployers}** employers
- **Machine-readable exports:** [\`data/jobs.json\`](data/jobs.json) · [\`data/jobs.csv\`](data/jobs.csv)
- **More Tivrin Open-Source Boards:** [AI, ML & Data Engineering Jobs 2026](https://github.com/tivrin/ai-ml-engineering-jobs-2026) · [India Fresher & Off-Campus Jobs 2026](https://github.com/tivrin/india-fresher-off-campus-jobs-2026) · [Global Remote & UAE/GCC Jobs 2026](https://github.com/tivrin/global-remote-jobs-2026) · [Tivrin MCP Server](https://github.com/tivrin/tivrin-mcp-server)

| Track | Open Roles | Focus |
| :--- | :---: | :--- |
${summaryRows}

---

## Candidate & Developer Toolkit

- [**1-Click Autofill Chrome Extension**](https://chromewebstore.google.com/detail/ai-job-copilot-by-tivrin/lgbahmiopiikenffpkiddgokmfojeljo) — Fill Workday, Greenhouse, Lever, Ashby, and employer career portals in one click.
- [**ATS Resume Score & Tailor**](https://tivrin.com/tools/resume-score) — Match your resume against any job description and surface key skills.
- [**Salary & Compensation Calculator**](https://tivrin.com/tools/salary-calculator) — Compare stated compensation and take-home pay across roles.
- [**Job Authenticity Checker**](https://tivrin.com/check) — Verify job links and recruiter outreach against official company career portals.
- [**Query Live Jobs in Claude, ChatGPT or Cursor (MCP)**](https://github.com/tivrin/tivrin-mcp-server) — Connect \`https://tivrin.com/mcp/public\` with zero sign-in.

---

${sectionBlocks}

---

## How This Repository Stays Fresh

This repository refreshes automatically every day at **05:30 UTC** via GitHub Actions ([daily-update.yml](.github/workflows/daily-update.yml)) running [\`scripts/update_jobs.mjs\`](scripts/update_jobs.mjs):

1. Queries live verified openings directly from [Tivrin's public MCP endpoint](https://tivrin.com/mcp/public).
2. Deduplicates cross-posted roles, filters out low-signal third-party agencies, and balances employer diversity across every track.
3. Resolves and verifies every role's canonical \`https://tivrin.com/jobs/<slug>\` page.
4. Regenerates \`README.md\`, [\`data/jobs.json\`](data/jobs.json), and [\`data/jobs.csv\`](data/jobs.csv).

Want real-time job alerts? Join [**@tivrinjobs on Telegram**](https://t.me/tivrinjobs) or message [**@TivrinJobsBot**](https://t.me/TivrinJobsBot).

## Contributing & Community

Spot a top employer we should track or want to refine curation filters? See [CONTRIBUTING.md](CONTRIBUTING.md) or open an issue/PR.

<div align="center">

Built by [**Tivrin**](https://tivrin.com) · [Chrome Extension](https://chromewebstore.google.com/detail/ai-job-copilot-by-tivrin/lgbahmiopiikenffpkiddgokmfojeljo) · [iOS](https://apps.apple.com/in/app/id6831881624) · [Android](https://play.google.com/store/apps/details?id=com.highlisted.app) · [MCP Server](https://github.com/tivrin/tivrin-mcp-server) · [LinkedIn](https://www.linkedin.com/company/tivrin) · [YouTube](https://www.youtube.com/@tivrin)

</div>
`;
}

async function main() {
  console.log("Fetching live verified openings from Tivrin MCP for tech-internships-2026...");
  const globalSeenIds = new Set();
  const globalSeenPairs = new Set();
  const globalEmployerCounts = new Map();
  const selectedByCategory = [];

  for (const cat of CATEGORIES) {
    const rawPool = [];
    for (const q of cat.queries) {
      const jobs = await callMcpSearch(q);
      rawPool.push(...jobs);
      await new Promise((r) => setTimeout(r, 140));
    }

    const deduped = [];
    const localSeenIds = new Set();
    for (const job of rawPool) {
      if (!job || !job.job_id || localSeenIds.has(job.job_id) || globalSeenIds.has(job.job_id)) {
        continue;
      }
      if (!isAcceptableJob(job)) continue;
      localSeenIds.add(job.job_id);
      deduped.push(job);
    }

    deduped.sort((a, b) => scoreJob(b) - scoreJob(a));

    const picked = [];
    const localEmployerCounts = new Map();
    const desiredBuffer = Math.ceil(cat.target * 1.15);

    for (const job of deduped) {
      if (picked.length >= desiredBuffer) break;
      const employer = cleanEmployer(job.employer);
      const title = cleanTitle(job.title);
      const empKey = normalizeKey(employer);
      const pairKey = `${empKey}::${normalizeKey(title)}`;

      if (globalSeenPairs.has(pairKey)) continue;
      if ((localEmployerCounts.get(empKey) || 0) >= cat.maxPerEmployer) continue;
      if ((globalEmployerCounts.get(empKey) || 0) >= 4) continue;

      globalSeenIds.add(job.job_id);
      globalSeenPairs.add(pairKey);
      localEmployerCounts.set(empKey, (localEmployerCounts.get(empKey) || 0) + 1);
      globalEmployerCounts.set(empKey, (globalEmployerCounts.get(empKey) || 0) + 1);

      picked.push({
        job_id: job.job_id,
        employer,
        title,
        country: job.country || null,
        location: cleanLocation(job.location, job.country, job.work_mode),
        work_mode: job.work_mode || null,
        remote_scope: job.remote_scope || null,
        visa_sponsored: Boolean(job.visa_sponsored),
        pay: job.pay || null,
        details: formatDetails(job),
        posted_on: job.posted_on || null,
        posted_short: formatDate(job.posted_on),
      });
    }

    console.log(`Category "${cat.title}": pool=${rawPool.length}, candidates=${picked.length}`);
    selectedByCategory.push({ cat, picked });
  }

  const allPicked = selectedByCategory.flatMap((x) => x.picked);
  console.log(`Resolving canonical https://tivrin.com/jobs/<slug> URLs for ${allPicked.length} jobs (concurrency=${RESOLVE_CONCURRENCY})...`);

  const resolvedUrls = await mapConcurrent(allPicked, RESOLVE_CONCURRENCY, async (job) => {
    return resolveCanonicalUrl(job.job_id);
  });

  const urlMap = new Map();
  allPicked.forEach((job, i) => {
    if (resolvedUrls[i]) urlMap.set(job.job_id, resolvedUrls[i]);
  });

  const finalSections = selectedByCategory
    .map(({ cat, picked }) => {
      const valid = picked
        .filter((j) => urlMap.has(j.job_id))
        .slice(0, cat.target)
        .map((j) => ({ ...j, url: urlMap.get(j.job_id) }));
      return {
        id: cat.id,
        title: cat.title,
        anchor: cat.anchor,
        blurb: cat.blurb,
        jobs: valid,
      };
    })
    .filter((s) => s.jobs.length > 0);

  const totalFinal = finalSections.reduce((sum, s) => sum + s.jobs.length, 0);
  console.log(`Resolved ${totalFinal} live verified openings with canonical URLs.`);

  if (totalFinal < MIN_TOTAL_JOBS) {
    throw new Error(`Expected at least ${MIN_TOTAL_JOBS} verified jobs, got ${totalFinal}`);
  }

  const updatedIso = new Date().toISOString();
  const readme = buildReadme(finalSections, updatedIso);
  const csv = buildCsv(finalSections);

  await fs.mkdir(path.join(ROOT, "data"), { recursive: true });
  await fs.writeFile(path.join(ROOT, "README.md"), readme, "utf8");
  await fs.writeFile(path.join(ROOT, "data", "jobs.csv"), csv, "utf8");
  await fs.writeFile(
    path.join(ROOT, "data", "jobs.json"),
    JSON.stringify(
      {
        updated_at: updatedIso,
        source: "https://tivrin.com/mcp/public",
        total_jobs: totalFinal,
        categories: finalSections.map((s) => ({
          id: s.id,
          title: s.title,
          count: s.jobs.length,
          jobs: s.jobs,
        })),
      },
      null,
      2
    ) + "\n",
    "utf8"
  );

  for (const s of finalSections) {
    console.log(`  - ${s.title}: ${s.jobs.length}`);
  }
  console.log("Successfully updated README.md, data/jobs.json, and data/jobs.csv.");
}

main().catch((err) => {
  console.error("Update failed:", err);
  process.exit(1);
});
