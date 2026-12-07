# Chrome Web Store Listing — SEO Lens

> **Single Source of Truth** for the Chrome Web Store Developer Dashboard listing, permissions justifications, privacy disclosures, and store metadata.

---

## 1. Store Metadata

- **Extension Name:** SEO Lens - On-Page SEO Auditor & Fixes
- **Short Name:** SEO Lens
- **Version:** `1.0.1`
- **Default Language:** English (United States)
- **Primary Category:** Developer Tools
- **Secondary Category:** Search Tools / Productivity

---

## 2. Store Copy

### Short Summary (132 characters max)
> Instant on-page SEO audit of any webpage with live DOM extraction, 0–100 health scoring, and actionable developer code fixes.

### Detailed Description (Formatted for Chrome Web Store)
```text
Instantly audit any webpage's on-page SEO and get exact, copy-ready code fixes to boost your search rankings.

SEO Lens inspects the live, rendered DOM directly in your browser—without sending page content to external servers or waiting for slow crawlers. Perfect for web developers, technical SEOs, QA testers, and content teams who need immediate diagnostic feedback while building or browsing websites.

Key Capabilities:

🔍 REAL-TIME DOM INSPECTION
• Title & Meta Tags: Measures exact character counts, flags truncation risks, checks canonical tags, and alerts you if indexing is blocked by robots meta directives.
• Heading Hierarchy Tree: Inspects all H1–H6 elements, catches missing or duplicate H1s, and pinpoints skipped heading levels (e.g. H1 followed directly by H3).
• Image Optimization: Finds missing alt attributes, highlights missing width/height dimensions that trigger Cumulative Layout Shift (CLS), and tags decorative graphics.
• Link Health & Outbound Security: Discovers generic anchor text ("click here", "read more"), checks external links for rel="noopener noreferrer", and detects unencrypted HTTP links on HTTPS pages.
• Schema.org & Social Sharing: Validates JSON-LD structured data and previews live Google Desktop SERP snippets and Open Graph social sharing cards.

📊 COMPOSITE 0–100 HEALTH SCORE & CATEGORIZATION
• Calculates a weighted composite score across 5 essential categories:
  - Metadata & Indexability (30%)
  - Content & Heading Structure (25%)
  - Images & Media Assets (15%)
  - Links & Navigation Architecture (15%)
  - Structured Data & Social Protocols (15%)
• Clear letter grades (A through F) with issues prioritized by severity: Critical (P0), Warning (P1), and Passed.

🛠️ ACTIONABLE DEVELOPER DIRECTIVES
• Translates raw audit findings into exact character-trim instructions, missing HTML tag insertions, and semantic heading reordering.
• One-click "Copy Fix" button for copy-pasting corrected tags directly into your codebase.

📋 EXPORTABLE REPORTS & TASK CHECKLISTS
• Downloadable Diagnostic JSON: Ingest machine-readable audits into CI/CD pipelines, QA scripts, or internal dashboards.
• GitHub / Jira Markdown Checklist: Copy a formatted markdown checklist with task checkboxes straight into sprint tickets or Notion docs.
• Printable Executive PDF: Print or save a formatted, client-ready report with page-break optimizations.

🔒 PRIVACY & PERFORMANCE FIRST
• 100% Client-Side: Evaluates HTML directly in your active browser tab.
• Zero Data Tracking: We never collect, track, or transmit your URLs, browsing history, or personal data.
• Lightweight: Built on pure Chrome Manifest V3 with minimal footprint.
```

---

## 3. Permissions Justification

| Permission | Purpose & Plain-English Justification |
| :--- | :--- |
| `activeTab` | Required to inspect the DOM of the active webpage when the user opens the SEO Lens popup or clicks "Audit". This grants temporary access only to the tab the user explicitly invokes the extension on. |
| `scripting` | Required to inject and execute the lightweight in-page DOM analyzer (`page-auditor.js`) to read heading hierarchies, meta tags, image attributes, and link structures on the active tab. |
| `storage` | Required to cache the user's latest audit report locally on their device so they can switch between the popup and the full-page printable PDF report view without losing state. No data leaves the device. |
| `tabs` | Required to open the full-page printable diagnostic report in a new browser tab (`report/report.html`) and to display the target URL in the audit summary. |
| `host_permissions: ["<all_urls>"]` | Required so developers and site owners can perform on-page SEO audits on any website, staging environment, or `localhost` test server they navigate to. |

---

## 4. Privacy & Data Use Disclosure

- **Single Purpose:** Perform instant, on-page SEO audits and provide developer remediation code directives on the active webpage.
- **Does the extension collect personal data?** No.
- **Does the extension transmit data to third-party servers?** No. All DOM extraction, evaluation, and report generation execute entirely within the local browser environment.
- **Does the extension use analytics or tracking pixels?** No.
- **Account requirement:** No sign-up or credentials required.

---

## 5. Version History

- **v1.0.1 (2026-11-17):** Added in-page element locator (`🎯 Locate`), CSV spreadsheet exporter, live SERP character/pixel meters, directives search bar, image filter chips, and resilient multi-stage content extraction for dynamic SPAs.
- **v1.0.0 (2026-10-28):** Initial release featuring Manifest V3 DOM inspection, 0–100 weighted health scoring, prioritized developer remediation directives with code copy buttons, SERP/social previews, and JSON/PDF/Markdown exportable reports.
