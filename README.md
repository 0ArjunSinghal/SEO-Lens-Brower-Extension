# SEO Lens — On-Page SEO Auditor for Chrome

SEO Lens is a Chrome Extension built with **Manifest V3** that inspects the active webpage's DOM, checks common on-page SEO signals, assigns a weighted diagnostic score, and produces developer-focused recommendations and exportable reports.

> **Scope:** SEO Lens is a technical auditing aid. Its score is an internal heuristic, not a Google ranking score or a guarantee of search performance. It does not replace Search Console, analytics, a crawler, or a full accessibility/security review.

## Features

### Page and metadata inspection
- Reads page information from the active tab in the browser.
- Checks title and meta description presence/length, canonical URL, robots directives, character encoding, language and viewport configuration.
- Reviews heading structure from `<h1>` through `<h6>`, including missing, empty and skipped heading levels.
- Checks image alternative text and whether width/height attributes are present.
- Reviews internal/external links, generic anchor text, insecure HTTP links on HTTPS pages, and `rel` attributes on links opened in a new tab.
- Extracts structured-data information from JSON-LD and previews Open Graph/social metadata.

### Scoring and recommendations
- Groups findings by severity (Critical, Warning and Passed).
- Calculates a weighted score across metadata, content/headings, images, links and structured data/social metadata.
- Provides actionable suggestions and copyable example markup where supported.
- Includes an in-page locator for selected heading and image findings.

### Reports and exports
- Opens a full-page audit report with print styles for saving as PDF through the browser.
- Supports JSON, CSV and Markdown checklist exports.
- Includes local sample pages and a Node-based test server for manual testing.

## Architecture

The extension is organised into separate layers for page inspection, evaluation, user interface, reporting and browser coordination.

```mermaid
flowchart TD
    A[Active webpage] --> B[Content script<br/>content/page-auditor.js]
    B <--> C[Popup UI<br/>popup/popup.js]
    C --> D[Audit rules<br/>engine/rules.js]
    D --> E[Weighted scorer<br/>engine/scorer.js]
    E --> F[Audit results]
    F --> G[Chrome local storage]
    G --> H[Full report<br/>report/report.js]
    F --> I[Export helpers<br/>utils/export-helpers.js]
    J[Service worker<br/>background/service-worker.js] <--> C
    J <--> G
```

### Main folders

| Path | Responsibility |
|---|---|
| `manifest.json` | Chrome Manifest V3 configuration, entry points and permissions |
| `background/` | Service worker and extension message coordination |
| `content/` | Extracts SEO-relevant information from the page DOM |
| `engine/` | Audit rules, finding generation and weighted scoring |
| `popup/` | Extension popup interface and audit interaction |
| `report/` | Full-page report presentation and report actions |
| `utils/` | Export formatting and download helpers |
| `icons/` | Extension icons |
| `test-site/` | Local sample pages and test server |
| `test-audit.js` | Automated audit/scoring/export test script |

## Tech stack

- JavaScript
- HTML5 and CSS3
- Chrome Extensions API — Manifest V3
- Chrome storage and messaging APIs
- Node.js for local testing
- jsdom (development dependency) for DOM-based tests

## Installation

1. Download or clone this repository.
2. Extract the downloaded ZIP if you downloaded it as an archive.
3. Open Google Chrome and visit `chrome://extensions/`.
4. Turn on **Developer mode**.
5. Select **Load unpacked**.
6. Choose the repository folder that contains `manifest.json`.
7. Pin **SEO Lens** to the Chrome toolbar if desired.

To use the extension, open a normal webpage and click the SEO Lens toolbar icon. Browser-internal pages such as `chrome://` pages cannot be audited like ordinary websites.

## Run the tests

Install the development dependency and run the test script from the repository root:

```bash
npm install
npm test
```

The test command runs `node test-audit.js`. The repository also includes a local sample-site server:

```bash
npm start
```

Then open these sample pages in Chrome and run the extension:

- Optimised sample: [http://localhost:3000/good-seo.html](http://localhost:3000/good-seo.html)
- Deliberately flawed sample: [http://localhost:3000/bad-seo.html](http://localhost:3000/bad-seo.html)
- Report demo: [http://localhost:3000/report/report.html](http://localhost:3000/report/report.html)

**Testing note:** Run the commands locally and check the terminal output before reporting a test-pass count. No test result is claimed here.

## Permissions and privacy

The extension manifest currently declares the following permissions:

- `activeTab`
- `scripting`
- `storage`
- `tabs`
- Host access and content-script matching for `<all_urls>`

These permissions allow the extension to inspect pages, coordinate tabs and store the latest audit data. Review the permissions in `manifest.json` before installing, and only use the extension on pages you are authorised to inspect.

The implementation is designed to perform its audit in the browser and does not require a third-party SEO API or remote crawler. This repository documentation is not a substitute for independently reviewing the code and browser permission behaviour.

## Limitations

- The audit is based on the DOM and signals available to the extension at the time it runs. It may not capture every server-rendered, dynamically loaded or crawler-visible condition.
- SEO recommendations are heuristics. Search engines use many signals that this extension does not measure.
- A missing HTML image dimension is a diagnostic signal; it does not by itself calculate actual Cumulative Layout Shift.
- SERP and social-card previews are simulations, not live Google or social-platform previews.
- The extension does not guarantee indexing, rankings, traffic growth or compliance with every search engine guideline.

## Future improvements

- Add verified screenshots and a short demonstration recording.
- Expand automated tests for edge cases and browser integration.
- Add a clearer audit history and comparison workflow.
- Continue reviewing permissions and DOM rendering safety.

## Contributing

Issues and pull requests are welcome. For a useful bug report, include the browser version, steps to reproduce, expected behaviour and actual behaviour. Avoid sharing private URLs, credentials or personal data from audited pages.

## Project status

This repository contains the extension source, documentation and local testing assets. Run the extension and test suite in your own Chrome/Node environment to verify behaviour before relying on audit results.

---

**SEO Lens** — a browser-based project for exploring technical on-page SEO auditing.
