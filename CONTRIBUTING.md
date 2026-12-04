# Contributing to Global Tech, AI & Finance Internships (2026)

Thanks for helping keep this live board of Global & Remote Software, AI/ML, Data, Product, and Finance internships accurate and high-signal.

## How Listings Work

Listings in `README.md`, `data/jobs.json`, and `data/jobs.csv` are regenerated daily by [`scripts/update_jobs.mjs`](scripts/update_jobs.mjs) from live verified employer career portals indexed on [Tivrin](https://tivrin.com).

## Ways to Contribute

1. **Report expired, inaccurate, or off-topic listings**: Open an issue with the employer and role title so we can tighten the automated curation rules in `scripts/update_jobs.mjs`.
2. **Suggest a direct employer career portal**: Open an issue with the company's official career portal URL.
3. **Improve the updater script**: Pull requests improving role filtering, regional coverage, or export formats in `scripts/update_jobs.mjs` are welcome.

## Local Testing

Requires Node.js 20+:

```bash
node scripts/update_jobs.mjs
```

## Contact

Questions or partnership inquiries: [team@tivrin.com](mailto:team@tivrin.com) · [support@tivrin.com](mailto:support@tivrin.com)
