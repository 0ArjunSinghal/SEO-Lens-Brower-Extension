# SEO Lens — Instant On-Page SEO Auditor & Remediation Toolkit

> A production-grade Google Chrome Manifest V3 browser extension that performs an instant, on-page SEO audit of any active website and generates an actionable diagnostic report detailing the exact code changes needed to improve search visibility.

![SEO Lens Architecture](icons/icon-128.png)

---

## 🌟 Key Features

### 1. 🔍 Real-Time DOM Inspection (Manifest V3)
- Extracts live page data directly in the browser without external crawlers or third-party API dependencies.
- **Metadata & Indexability**: Title length with pixel truncation warnings, meta description presence and bounds (120–160 chars), canonical URL verification, robots directives (`noindex` / `nofollow` blocker alerts), charset, and mobile viewport configuration.
- **Heading Hierarchy Visualizer**: Sequential analysis of all `<h1>` through `<h6>` tags, enforcing single primary `<h1>` rules, flagging empty headings, and detecting skipped levels (e.g., `<h1>` followed directly by `<h3>`).
- **Image Optimization & CLS Prevention**: Identifies missing `alt` attributes, checks for decorative `alt=""` markup, and flags missing `width`/`height` dimensions that trigger Cumulative Layout Shift penalties.
- **Link Profile & Security**: Audits internal vs. external links, catches non-descriptive anchor text (`click here`, `read more`, empty links), ensures `rel="noopener noreferrer"` on `_blank` links, and alerts on insecure `http://` links on HTTPS pages.
- **Structured Data & Social Cards**: Parses and validates Schema.org JSON-LD scripts (`@type` detection) and displays simulated live Google SERP desktop snippets and Open Graph social cards.

### 2. 📊 Weighted 0–100 SEO Health Scoring & Categorization
Evaluates findings against standard search engine guidelines, categorizing issues by severity:
- 🔴 **Critical (P0)**: Severe indexation roadblocks or ranking penalties (missing title, active `noindex` directive, missing `<h1>`, 100% missing image alt attributes, broken JSON-LD syntax).
- 🟡 **Warning (P1)**: Suboptimal configurations (title over 60 chars, missing meta description, skipped heading levels, external links missing `noopener`, generic anchor text).
- 🟢 **Passed**: Fully compliant elements adhering to Google Search Central best practices.

**Composite Health Score Algorithm:**
$$\text{Score} = \sum (\text{Category Score} \times \text{Weight})$$
- Metadata & Indexability: **30%**
- Content & Heading Structure: **25%**
- Images & Media Assets: **15%**
- Links & Navigation Architecture: **15%**
- Structured Data & Social Protocols: **15%**

Includes Letter Grade benchmarks: **Grade A** (90–100), **Grade B** (80–89), **Grade C** (70–79), **Grade D** (50–69), and **Grade F** (< 50).

### 3. 🛠️ Actionable Developer Remediation
Translates raw diagnostic findings into step-by-step developer directives:
- **Exact character counts**: e.g., *"Title is 82 characters (22 characters over the 60-character limit). Trim to 50–60 characters to avoid SERP truncation."*
- **Copy-ready HTML tags**: Pre-formatted `<meta>`, `<link rel="canonical">`, and `<script type="application/ld+json">` tags with one-click **"Copy Fix"** buttons.
- **Heading order fixes**: Pinpoints exact tags to re-order (e.g., *"Change `<h3>` to `<h2>` to maintain sequential hierarchy."*).

### 4. 📋 Exportable Reports & Task Checklists
- **Printable Executive PDF**: Full-page diagnostic report formatted with `@media print` CSS for print-to-PDF presentation.
- **Downloadable JSON**: Machine-readable audit schema containing raw metrics, scores, and developer tasks.
- **Markdown Task Checklist**: One-click copyable markdown with `- [ ]` checkboxes formatted for GitHub Issues, Notion, or Jira.
- **Downloadable CSV Spreadsheet**: Tabular export of all prioritized tasks and audit metrics for Excel and Google Sheets.
- **🎯 In-Page Element Locator**: One-click "Locate" button in Headings and Images tabs to scroll directly to and highlight flagged elements on the active webpage.

---

## 📁 Project Structure

```
seo-audit-extension/
├── manifest.json              # Chrome Manifest V3 configuration
├── package.json               # Project scripts & metadata
├── CHROMEWEBSTORE.md          # Store listing, permissions & privacy docs
├── README.md                  # Complete documentation & usage guide
├── generate-icons.js          # PNG icon generation script (no dependencies)
├── test-audit.js              # Automated verification test suite
│
├── icons/                     # Real pixel-perfect extension icons
│   ├── icon-16.png
│   ├── icon-32.png
│   ├── icon-48.png
│   └── icon-128.png
│
├── content/                   # Live DOM extraction
│   └── page-auditor.js        # In-page auditor (metadata, headings, images, links)
│
├── background/                # Manifest V3 service worker
│   └── service-worker.js      # Badge updates, storage coordination & tab management
│
├── popup/                     # Extension popup interface
│   ├── popup.html             # Sleek multi-tabbed interface
│   ├── popup.css              # Dark/light theme, SVG score meter, responsive tabs
│   └── popup.js               # UI controller, filtering & one-click fixes
│
├── report/                    # Full-page diagnostic & print-ready report
│   ├── report.html            # Standalone executive audit document
│   ├── report.css             # Print-optimized CSS (@media print) for crisp PDFs
│   └── report.js              # Interactive report controller & export actions
│
├── engine/                    # Core evaluation & scoring
│   ├── rules.js               # 20+ search engine guideline rules & fix snippets
│   └── scorer.js              # Weighted 0–100 scoring & task prioritization
│
├── utils/                     # Export helpers
│   └── export-helpers.js      # JSON formatter, Markdown checklist & file download
│
└── test-site/                 # Built-in local testing environment
    ├── good-seo.html          # High-scoring benchmark page (Grade A)
    ├── bad-seo.html           # Defective test page with common SEO flaws (Grade D/F)
    └── test-server.js         # Lightweight Node HTTP server for local testing
```

---

## 🚀 Installation & Loading into Google Chrome

1. Open Google Chrome and navigate to:
   ```text
   chrome://extensions/
   ```
2. Enable **"Developer mode"** via the toggle switch in the top-right corner.
3. Click the **"Load unpacked"** button in the top-left toolbar.
4. Select the project directory:
   ```text
   C:\Users\Lenovo\.gemini\antigravity\scratch\seo-audit-extension
   ```
5. The **SEO Lens** icon will now appear in your Chrome toolbar!

---

## 🧪 Testing the Extension

### Run Automated Unit Tests
To test the evaluation rules, scoring math, and report exports directly in Node.js:
```bash
node test-audit.js
```
*Output: Verifies 100% test pass rate across both optimized and defective pages.*

### Run the Local Test Server
Launch the test server to audit sample pages locally:
```bash
node test-site/test-server.js
```
Then open Chrome and visit:
- **Optimized Page:** `http://localhost:3000/good-seo.html` (Click SEO Lens popup to see Grade A 100/100)
- **Defective Page:** `http://localhost:3000/bad-seo.html` (Click SEO Lens popup to see Critical P0 directives)
- **Full Report Demo:** `http://localhost:3000/report`

---

## 🔒 Privacy & Security

- **100% Local Execution**: All DOM inspection and rule evaluations run strictly in the user's browser sandbox.
- **Zero Third-Party Telemetry**: No page content, cookies, or URLs are ever transmitted to any external server.
- **Manifest V3 Compliant**: Uses modern service workers and content messaging, completely free of insecure `eval()` or remote scripts.
