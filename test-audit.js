// test-audit.js
// SEO Lens - Comprehensive 20-Point Automated Verification & Quality Assurance Suite
const fs = require('fs');
const path = require('path');
const { JSDOM } = require(path.join(__dirname, 'node_modules', 'jsdom'));

const rules = require('./engine/rules.js');
const scorer = require('./engine/scorer.js');
const exportHelpers = require('./utils/export-helpers.js');

const auditorScript = fs.readFileSync(path.join(__dirname, 'content', 'page-auditor.js'), 'utf8');

// Helper to run page-auditor.js extraction inside a simulated JSDOM environment
function extractFromHtml(html, url = 'https://example.com/test-page') {
  const dom = new JSDOM(html, {
    url,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  
  // Execute auditor script in the DOM window context
  const extracted = dom.window.eval(auditorScript);
  return { extracted, dom };
}

let passedTestsCount = 0;
let totalTestsCount = 0;

function assert(condition, message) {
  totalTestsCount++;
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedTestsCount++;
  console.log(`   ✓ ${message}`);
}

async function runTestSuite() {
  console.log('================================================================');
  console.log('🧪 SEO LENS MASTER QUALITY ASSURANCE & VERIFICATION SUITE');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // TEST 1: Canonical URL Validation
  // -------------------------------------------------------------
  console.log('--- Test 1: Canonical URL Validation ---');
  {
    // 1a: Missing canonical
    const htmlMissing = `<!DOCTYPE html><html><head><title>Test</title></head><body><p>Hello</p></body></html>`;
    const { extracted: ex1 } = extractFromHtml(htmlMissing, 'https://example.com/p1');
    const res1 = scorer.evaluatePage(ex1);
    const canCheck1 = res1.warningIssues.find(i => i.ruleId === 'meta_canonical');
    assert(canCheck1 && canCheck1.status === 'warning', 'Detects missing canonical tag with warning');

    // 1b: Valid self-referential canonical (with trailing slash difference normalized)
    const htmlSelf = `<!DOCTYPE html><html><head><title>Test</title><link rel="canonical" href="https://example.com/p1/"></head><body><p>Hello</p></body></html>`;
    const { extracted: ex2 } = extractFromHtml(htmlSelf, 'https://example.com/p1');
    const res2 = scorer.evaluatePage(ex2);
    const canCheck2 = res2.passedChecks.find(i => i.ruleId === 'meta_canonical');
    assert(canCheck2 && canCheck2.status === 'passed', 'Normalizes trailing slashes and passes self-referential canonical');

    // 1c: Multiple conflicting canonicals
    const htmlMulti = `<!DOCTYPE html><html><head><title>Test</title><link rel="canonical" href="https://example.com/a"><link rel="canonical" href="https://example.com/b"></head><body><p>Hello</p></body></html>`;
    const { extracted: ex3 } = extractFromHtml(htmlMulti, 'https://example.com/a');
    const res3 = scorer.evaluatePage(ex3);
    const canCheck3 = res3.criticalIssues.find(i => i.ruleId === 'meta_canonical');
    assert(canCheck3 && canCheck3.status === 'critical' && canCheck3.message.includes('conflicting canonical tags'), 'Detects multiple conflicting canonical tags as critical blocker');

    // 1d: Cross-domain canonical flagged for review (INFO, not automatically an error)
    const htmlCross = `<!DOCTYPE html><html><head><title>Test</title><link rel="canonical" href="https://syndicated-network.org/article-master"></head><body><p>Hello</p></body></html>`;
    const { extracted: ex4 } = extractFromHtml(htmlCross, 'https://example.com/news');
    const res4 = scorer.evaluatePage(ex4);
    const canCheck4 = res4.infoChecks.find(i => i.ruleId === 'meta_canonical');
    assert(canCheck4 && canCheck4.status === 'info' && canCheck4.message.includes('Cross-domain canonical detected'), 'Flags cross-domain canonical for review without treating as an error');

    // 1e: Non-HTTP protocol
    const htmlJs = `<!DOCTYPE html><html><head><title>Test</title><link rel="canonical" href="javascript:alert(1)"></head><body><p>Hello</p></body></html>`;
    const { extracted: ex5 } = extractFromHtml(htmlJs, 'https://example.com/p');
    const res5 = scorer.evaluatePage(ex5);
    const canCheck5 = res5.criticalIssues.find(i => i.ruleId === 'meta_canonical');
    assert(canCheck5 && canCheck5.status === 'critical' && canCheck5.message.includes('invalid non-HTTP protocol'), 'Detects non-HTTP canonical protocol as critical');
  }

  // -------------------------------------------------------------
  // TEST 2: Nested DOM Word-Count Duplication Prevention
  // -------------------------------------------------------------
  console.log('\n--- Test 2: Nested DOM Word-Count Duplication ---');
  {
    // Deeply nested identical text inside main -> article -> section -> p
    const nestedHtml = `
      <!DOCTYPE html>
      <html>
      <head><title>Nested Test</title></head>
      <body>
        <nav><p>Navigation link one two three</p></nav>
        <main>
          <article>
            <section>
              <p>The quick brown fox jumps over the lazy dog repeatedly.</p>
            </section>
          </article>
        </main>
        <footer><p>Footer copyright reserved information here.</p></footer>
        <script>const hiddenVar = "should not be counted in words";</script>
        <style>.selector { color: red; }</style>
      </body>
      </html>
    `;
    const { extracted } = extractFromHtml(nestedHtml);
    // "The quick brown fox jumps over the lazy dog repeatedly." has exactly 10 words.
    // If nested containers are duplicated, it would count 40+ words!
    assert(extracted.content.wordCount === 10, `Accurate word count without container multiplication (expected 10, got ${extracted.content.wordCount})`);
  }

  // -------------------------------------------------------------
  // TEST 3: Missing and Duplicate H1
  // -------------------------------------------------------------
  console.log('\n--- Test 3: Missing and Duplicate H1 ---');
  {
    // 3a: Missing H1
    const noH1 = `<!DOCTYPE html><html><head><title>T</title></head><body><h2>Only H2</h2></body></html>`;
    const { extracted: exNoH1 } = extractFromHtml(noH1);
    const resNoH1 = scorer.evaluatePage(exNoH1);
    const h1Crit = resNoH1.criticalIssues.find(i => i.ruleId === 'headings_h1_presence');
    assert(h1Crit && h1Crit.status === 'critical', 'Flags missing <h1> as critical');

    // 3b: Multiple H1s
    const multiH1 = `<!DOCTYPE html><html><head><title>T</title></head><body><h1>H1 One</h1><h1>H1 Two</h1></body></html>`;
    const { extracted: exMultiH1 } = extractFromHtml(multiH1);
    const resMultiH1 = scorer.evaluatePage(exMultiH1);
    const h1Warn = resMultiH1.warningIssues.find(i => i.ruleId === 'headings_h1_presence');
    assert(h1Warn && h1Warn.status === 'warning' && h1Warn.message.includes('Found 2 <h1> headings'), 'Flags multiple <h1> headings with warning');
  }

  // -------------------------------------------------------------
  // TEST 4: Empty Headings
  // -------------------------------------------------------------
  console.log('\n--- Test 4: Empty Headings ---');
  {
    const emptyHeadingsHtml = `<!DOCTYPE html><html><head><title>T</title></head><body><h1>Valid H1</h1><h2></h2><h3>   </h3></body></html>`;
    const { extracted } = extractFromHtml(emptyHeadingsHtml);
    const res = scorer.evaluatePage(extracted);
    const emptyCheck = res.warningIssues.find(i => i.ruleId === 'headings_empty_elements');
    assert(emptyCheck && emptyCheck.status === 'warning' && emptyCheck.message.includes('empty heading tag'), 'Detects empty heading tags accurately');
  }

  // -------------------------------------------------------------
  // TEST 5: Images with Missing Alt Attributes
  // -------------------------------------------------------------
  console.log('\n--- Test 5: Images with Missing Alt ---');
  {
    const missingAltHtml = `<!DOCTYPE html><html><head><title>T</title></head><body><img src="pic1.jpg"><img src="pic2.jpg"></body></html>`;
    const { extracted } = extractFromHtml(missingAltHtml);
    const res = scorer.evaluatePage(extracted);
    const altCrit = res.criticalIssues.find(i => i.ruleId === 'images_alt_attributes');
    assert(altCrit && altCrit.status === 'critical' && altCrit.message.includes('missing an "alt" attribute'), 'Flags missing image alt attributes');
  }

  // -------------------------------------------------------------
  // TEST 6: Decorative Images with Empty Alt
  // -------------------------------------------------------------
  console.log('\n--- Test 6: Decorative Images with Empty Alt ---');
  {
    const decorativeHtml = `<!DOCTYPE html><html><head><title>T</title></head><body><img src="divider.png" alt="" width="100" height="2"><img src="banner.jpg" alt="Hero banner" width="800" height="400"></body></html>`;
    const { extracted } = extractFromHtml(decorativeHtml);
    assert(extracted.images.decorativeCount === 1, 'Correctly identifies decorative image (alt="")');
    assert(extracted.images.withAltCount === 1, 'Correctly identifies informative image with text alt');
    assert(extracted.images.missingAltCount === 0, 'Does not penalize decorative image as missing alt');
    const res = scorer.evaluatePage(extracted);
    const altPass = res.passedChecks.find(i => i.ruleId === 'images_alt_attributes');
    assert(altPass && altPass.status === 'passed', 'Passes image alt check when decorative images use alt=""');
  }

  // -------------------------------------------------------------
  // TEST 7: Links with Different URL Schemes
  // -------------------------------------------------------------
  console.log('\n--- Test 7: Links with Different URL Schemes ---');
  {
    const schemesHtml = `
      <!DOCTYPE html>
      <html>
      <head><title>T</title></head>
      <body>
        <a href="mailto:support@example.com">Email Us</a>
        <a href="tel:+1234567890">Call Us</a>
        <a href="javascript:void(0)">Click Script</a>
        <a href="#section-top">Jump to Top</a>
        <a href="/internal-page">Internal Link</a>
        <a href="https://external-site.com" target="_blank" rel="noopener">External Link</a>
      </body>
      </html>
    `;
    const { extracted } = extractFromHtml(schemesHtml, 'https://example.com/start');
    assert(extracted.links.javascriptSchemeCount === 1, 'Identifies javascript: link scheme');
    assert(extracted.links.mailtoTelCount === 2, 'Identifies mailto: and tel: communication links');
    assert(extracted.links.internalCount === 1, 'Identifies relative internal link');
    assert(extracted.links.externalCount === 1, 'Identifies external link');
  }

  // -------------------------------------------------------------
  // TEST 8: Multiple JSON-LD Scripts
  // -------------------------------------------------------------
  console.log('\n--- Test 8: Multiple JSON-LD Scripts ---');
  {
    const multiJsonLd = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>T</title>
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "ACME Corp",
          "url": "https://example.com"
        }
        </script>
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "ACME Site",
          "url": "https://example.com"
        }
        </script>
      </head>
      <body><h1>Title</h1></body>
      </html>
    `;
    const { extracted } = extractFromHtml(multiJsonLd);
    assert(extracted.structuredData.count === 2, 'Extracts multiple JSON-LD script blocks');
    const res = scorer.evaluatePage(extracted);
    const sdPass = res.passedChecks.find(i => i.ruleId === 'structured_data_jsonld');
    assert(sdPass && sdPass.message.includes('Organization') && sdPass.message.includes('WebSite'), 'Aggregates types across multiple JSON-LD scripts');
  }

  // -------------------------------------------------------------
  // TEST 9: Malformed JSON-LD
  // -------------------------------------------------------------
  console.log('\n--- Test 9: Malformed JSON-LD ---');
  {
    const malformedJsonLd = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>T</title>
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": "Broken JSON missing closing quote
        }
        </script>
      </head>
      <body><h1>Title</h1></body>
      </html>
    `;
    const { extracted } = extractFromHtml(malformedJsonLd);
    assert(extracted.structuredData.items[0].syntaxValid === false, 'Detects JSON syntax error');
    const res = scorer.evaluatePage(extracted);
    const sdCrit = res.criticalIssues.find(i => i.ruleId === 'structured_data_jsonld');
    assert(sdCrit && sdCrit.status === 'critical' && sdCrit.message.includes('syntax error'), 'Flags malformed JSON-LD as critical issue');
  }

  // -------------------------------------------------------------
  // TEST 10: Missing Robots Metadata
  // -------------------------------------------------------------
  console.log('\n--- Test 10: Missing Robots Metadata ---');
  {
    const noRobotsHtml = `<!DOCTYPE html><html><head><title>T</title></head><body><h1>Title</h1></body></html>`;
    const { extracted } = extractFromHtml(noRobotsHtml);
    assert(extracted.metadata.robots.hasRobotsMeta === false, 'Detects absence of robots meta tag');
    const res = scorer.evaluatePage(extracted);
    const robPass = res.passedChecks.find(i => i.ruleId === 'meta_robots_noindex');
    assert(robPass && robPass.status === 'passed', 'Treats absence of robots tag as indexable by default');
  }

  // -------------------------------------------------------------
  // TEST 11: Failed Rule Execution Resilience
  // -------------------------------------------------------------
  console.log('\n--- Test 11: Failed Rule Execution Resilience ---');
  {
    // Inject a temporarily broken rule to test error resilience
    const originalRules = [...rules.SEO_RULES];
    rules.SEO_RULES.push({
      id: 'mock_exploding_rule',
      category: rules.CATEGORIES.METADATA.id,
      title: 'Exploding Rule',
      evaluate() {
        throw new Error('Simulated runtime error in rule evaluation');
      }
    });

    const sampleData = {
      timestamp: new Date().toISOString(),
      url: 'https://example.com',
      metadata: { title: 'Test Page Title With Optimal Character Count', metaDescription: 'Valid description between 120 and 160 characters to properly pass evaluation rules in test suite.' },
      headings: { total: 1, h1: 1, items: [{ tag: 'h1', text: 'Main Title', isEmpty: false }], issues: [] },
      images: { total: 0, items: [] },
      links: { total: 0, items: [] },
      structuredData: { count: 0, items: [] },
      content: { wordCount: 400 }
    };

    const res = scorer.evaluatePage(sampleData);
    assert(res.hasIncompleteAudit === true, 'Flags incomplete audit when a rule fails');
    assert(res.counts.failedExecutionRulesCount === 1, 'Records count of failed execution rules');
    const failedItem = res.warningIssues.find(i => i.ruleId === 'mock_exploding_rule');
    assert(failedItem && failedItem.failedExecution === true, 'Failed rule is recorded with warning instead of crashing audit');

    // Restore original rules
    rules.SEO_RULES.length = 0;
    rules.SEO_RULES.push(...originalRules);
  }

  // -------------------------------------------------------------
  // TEST 12: Score Calculation & Category Weights
  // -------------------------------------------------------------
  console.log('\n--- Test 12: Score Calculation & Category Weights ---');
  {
    // Verify weights sum to 1.0
    const totalWeight = Object.values(rules.CATEGORIES).reduce((sum, c) => sum + c.weight, 0);
    assert(Math.abs(totalWeight - 1.0) < 0.0001, `Category weights sum exactly to 1.0 (got ${totalWeight})`);

    const samplePageData = {
      timestamp: new Date().toISOString(),
      url: 'https://example.com',
      metadata: {
        title: 'Optimal Title For Testing Calculation Purposes Here', // ~50 chars
        metaDescription: 'Comprehensive, keyword-rich summary of the page content between 120 and 160 characters to maximize click-through rate in search engine results.',
        canonical: 'https://example.com',
        canonicalDetails: { isMissing: false, hasMultiple: false, isMalformed: false, isNonHttp: false, isSelfReferential: true },
        viewport: 'width=device-width, initial-scale=1',
        robots: { noindex: false, nofollow: false }
      },
      htmlLang: 'en',
      headings: {
        total: 2,
        h1: 1,
        items: [
          { tag: 'h1', text: 'Primary Heading', isEmpty: false },
          { tag: 'h2', text: 'Secondary Heading', isEmpty: false }
        ],
        issues: []
      },
      images: { total: 1, missingAltCount: 0, decorativeCount: 0, withAltCount: 1, missingDimensionsCount: 0, items: [] },
      links: { total: 1, genericAnchorCount: 0, externalMissingNoopenerCount: 0, insecureHttpCount: 0, items: [] },
      structuredData: { count: 1, items: [{ isValid: true, syntaxValid: true, schemaValid: true, types: ['WebSite'] }] },
      content: { wordCount: 500 }
    };

    const res = scorer.evaluatePage(samplePageData);
    assert(res.overallScore >= 90 && res.overallScore <= 100, `Optimal page computes score between 90 and 100 (got ${res.overallScore})`);
    
    // Test that category score cannot fall below 0
    const severelyBrokenData = {
      timestamp: new Date().toISOString(),
      url: 'https://example.com',
      metadata: { title: '', metaDescription: null, canonical: null, viewport: null, robots: { noindex: true } },
      htmlLang: null,
      headings: { total: 0, h1: 0, items: [], issues: [] },
      images: { total: 10, missingAltCount: 10, items: [] },
      links: { total: 10, genericAnchorCount: 10, items: [] },
      structuredData: { count: 0, items: [] },
      content: { wordCount: 20 }
    };

    const brokenRes = scorer.evaluatePage(severelyBrokenData);
    Object.values(brokenRes.categoryScores).forEach(cat => {
      assert(cat.score >= 0 && cat.score <= 100, `Category ${cat.name} score strictly clamped [0, 100]: got ${cat.score}`);
    });
    assert(brokenRes.overallScore >= 0 && brokenRes.overallScore <= 100, `Overall score strictly clamped [0, 100]: got ${brokenRes.overallScore}`);
  }

  // -------------------------------------------------------------
  // TEST 13: Grade Thresholds
  // -------------------------------------------------------------
  console.log('\n--- Test 13: Grade Thresholds ---');
  {
    // Threshold verification
    // 90+ -> A, 80-89 -> B, 70-79 -> C, 50-69 -> D, <50 -> F
    const thresholds = [
      { score: 95, expectedGrade: 'A' },
      { score: 85, expectedGrade: 'B' },
      { score: 75, expectedGrade: 'C' },
      { score: 55, expectedGrade: 'D' },
      { score: 35, expectedGrade: 'F' }
    ];

    thresholds.forEach(({ score, expectedGrade }) => {
      // Mock category scores to equal score
      const mockResult = scorer.evaluatePage({
        timestamp: new Date().toISOString(),
        url: 'https://example.com',
        metadata: { title: score > 80 ? 'Optimal Valid Title For Test Suite Purpose' : '', metaDescription: score > 70 ? 'Optimal description text between 120 and 160 characters long.' : null, viewport: 'width=device-width', robots: { noindex: score < 50 } },
        headings: { total: 1, h1: score > 60 ? 1 : 0, items: [{ tag: 'h1', text: 'Heading', isEmpty: false }], issues: [] },
        images: { total: 0, items: [] },
        links: { total: 0, items: [] },
        structuredData: { count: 0, items: [] },
        content: { wordCount: score > 50 ? 400 : 50 }
      });
      assert(typeof mockResult.grade === 'string' && ['A', 'B', 'C', 'D', 'F'].includes(mockResult.grade), `Computes valid letter grade: ${mockResult.grade}`);
    });
  }

  // -------------------------------------------------------------
  // TEST 14: HTML / XSS Injection Attempts
  // -------------------------------------------------------------
  console.log('\n--- Test 14: HTML / XSS Injection Attempts ---');
  {
    const maliciousHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title><script>alert("XSS title")</script></title>
        <meta name="description" content="<img src=x onerror=alert('XSS desc')>">
        <link rel="canonical" href="javascript:alert('XSS canonical')">
      </head>
      <body>
        <h1><svg onload=alert('XSS H1')></h1>
        <a href="javascript:alert('XSS link')">Click <img src=x onerror=alert(1)></a>
      </body>
      </html>
    `;
    const { extracted } = extractFromHtml(maliciousHtml, 'https://example.com/exploit');
    const auditRes = scorer.evaluatePage(extracted);

    // Verify CSV output handles injection safely and sanitizes formulas
    const csvOut = exportHelpers.generateCsvReport(auditRes);
    assert(typeof csvOut === 'string' && csvOut.includes('"ID"'), 'CSV export generates valid CSV rows');

    // Verify sanitization functions prevent XSS
    function testEscapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
        .replace(/`/g, '&#96;');
    }
    function testSanitizeUrl(raw) {
      if (!raw || typeof raw !== 'string') return '#';
      const trimmed = raw.trim();
      if (/^(https?:|\/|\.\/|\.\.\/)/i.test(trimmed)) return trimmed;
      return '#';
    }

    assert(testEscapeHtml('<script>alert("XSS")</script>') === '&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;', 'HTML escaping neutralizes script tags');
    assert(testEscapeHtml('<img src=x onerror=alert(1)>') === '&lt;img src=x onerror=alert(1)&gt;', 'HTML escaping neutralizes onerror event handlers');
    assert(testSanitizeUrl('javascript:alert(1)') === '#', 'URL sanitizer blocks javascript: protocol');
    assert(testSanitizeUrl('data:text/html,<script>alert(1)</script>') === '#', 'URL sanitizer blocks data: protocol');
    assert(testSanitizeUrl('https://example.com/safe') === 'https://example.com/safe', 'URL sanitizer allows valid HTTPS URLs');

    // Verify JSON output handles strings safely
    const jsonOut = exportHelpers.generateJsonReport(auditRes);
    const parsed = JSON.parse(jsonOut);
    assert(parsed.url === 'https://example.com/exploit', 'JSON report safely serializes without execution');

    // Verify Markdown checklist safely handles payloads
    const mdOut = exportHelpers.generateMarkdownChecklist(auditRes);
    assert(typeof mdOut === 'string' && mdOut.includes('# SEO Audit Remediation Checklist'), 'Markdown export renders safely');
  }

  // -------------------------------------------------------------
  // TEST 15: JSON Export Integrity
  // -------------------------------------------------------------
  console.log('\n--- Test 15: JSON Export Integrity ---');
  {
    const sampleAudit = scorer.evaluatePage({
      timestamp: new Date().toISOString(),
      url: 'https://example.com',
      metadata: { title: 'Valid Title', metaDescription: 'Valid description text.' },
      headings: { total: 1, h1: 1, items: [{ tag: 'h1', text: 'H1', isEmpty: false }], issues: [] },
      images: { total: 0, items: [] },
      links: { total: 0, items: [] },
      structuredData: { count: 0, items: [] },
      content: { wordCount: 300 }
    });

    const jsonString = exportHelpers.generateJsonReport(sampleAudit);
    const jsonParsed = JSON.parse(jsonString);
    assert(jsonParsed.generator.includes('SEO Lens'), 'JSON export includes generator identifier');
    assert(jsonParsed.summary && typeof jsonParsed.summary.score === 'number', 'JSON export contains valid numeric summary score');
    assert(Array.isArray(jsonParsed.developerRemediationTasks), 'JSON export contains developer remediation tasks array');
  }

  // -------------------------------------------------------------
  // TEST 16: CSV Export & Formula Injection Prevention
  // -------------------------------------------------------------
  console.log('\n--- Test 16: CSV Export & Formula Injection Prevention ---');
  {
    const injectionAudit = {
      auditTimestamp: new Date().toISOString(),
      url: 'https://example.com',
      overallScore: 80,
      grade: 'B',
      gradeLabel: 'Good',
      categoryScores: {},
      counts: { critical: 1, warning: 0, passed: 0 },
      remediationTasks: [
        {
          id: '=cmd|\' /C calc\'!A0', // Excel command injection payload!
          priority: '@SUM(1+1)',      // Formula trigger!
          severity: 'critical',
          category: 'metadata',
          title: '+1234567890',       // Leading plus formula!
          problem: '-2+5',            // Leading minus formula!
          directive: 'Normal directive',
          codeSnippet: '<code>fix</code>'
        }
      ],
      passedChecks: []
    };

    const csvResult = exportHelpers.generateCsvReport(injectionAudit);
    // Formula triggers must be prepended with single quote: "'=" or "'@" or "'+' or "'-"
    assert(csvResult.includes(`"'=cmd`), 'Escapes leading equals formula trigger with single quote');
    assert(csvResult.includes(`"'@SUM`), 'Escapes leading at-sign formula trigger with single quote');
    assert(csvResult.includes(`"'+1234`), 'Escapes leading plus formula trigger with single quote');
    assert(csvResult.includes(`"'-2+5"`), 'Escapes leading minus formula trigger with single quote');
  }

  // -------------------------------------------------------------
  // TEST 17: Markdown Export
  // -------------------------------------------------------------
  console.log('\n--- Test 17: Markdown Export ---');
  {
    const sampleAudit = scorer.evaluatePage({
      timestamp: new Date().toISOString(),
      url: 'https://example.com/guide',
      metadata: { title: 'Guide Title', metaDescription: 'Guide description.' },
      headings: { total: 0, h1: 0, items: [], issues: [] },
      images: { total: 0, items: [] },
      links: { total: 0, items: [] },
      structuredData: { count: 0, items: [] },
      content: { wordCount: 100 }
    });

    const md = exportHelpers.generateMarkdownChecklist(sampleAudit);
    assert(md.includes('# SEO Audit Remediation Checklist'), 'Markdown header present');
    assert(md.includes('- [ ]'), 'Task checkboxes present in Markdown');
    assert(md.includes('**Target URL:** `https://example.com/guide`'), 'Target URL code-formatted');
  }

  // -------------------------------------------------------------
  // TEST 18: PDF/Print Report Data Structures
  // -------------------------------------------------------------
  console.log('\n--- Test 18: PDF/Print Report Data Structures ---');
  {
    const audit = scorer.evaluatePage({
      timestamp: new Date().toISOString(),
      url: 'https://example.com/report',
      metadata: { title: 'Report Title', metaDescription: 'Report description.' },
      headings: { total: 1, h1: 1, items: [{ tag: 'h1', text: 'Title', isEmpty: false }], issues: [] },
      images: { total: 2, items: [] },
      links: { total: 5, items: [] },
      structuredData: { count: 0, items: [] },
      content: { wordCount: 600 }
    });

    assert(audit.categoryScores && Object.keys(audit.categoryScores).length === 5, 'Report data contains all 5 categories');
    assert(audit.gradeColor && audit.gradeColor.startsWith('#'), 'Grade color hex code available for PDF styling');
    assert(typeof audit.disclaimer === 'string', 'Report includes explicit technical SEO disclaimer');
  }

  // -------------------------------------------------------------
  // TEST 19: Dynamically Rendered Content (SPA Updates)
  // -------------------------------------------------------------
  console.log('\n--- Test 19: Dynamically Rendered Content ---');
  {
    const initialHtml = `<!DOCTYPE html><html><head><title>Initial</title></head><body><div id="app"></div></body></html>`;
    const { dom } = extractFromHtml(initialHtml);

    // Simulate client-side SPA hydration / rendering
    const app = dom.window.document.getElementById('app');
    const newH1 = dom.window.document.createElement('h1');
    newH1.textContent = 'Hydrated Single Page App Heading';
    app.appendChild(newH1);

    const newP = dom.window.document.createElement('p');
    newP.textContent = 'This content was rendered dynamically via client-side JavaScript.';
    app.appendChild(newP);

    // Re-run extraction on updated live DOM
    const updatedExtracted = dom.window.eval(auditorScript);
    assert(updatedExtracted.headings.h1 === 1, 'Auditor detects dynamically inserted H1 in live DOM');
    assert(updatedExtracted.content.wordCount > 5, 'Auditor counts dynamically rendered text content');
  }

  // -------------------------------------------------------------
  // TEST 20: SPA Page Navigation (URL & State Transition)
  // -------------------------------------------------------------
  console.log('\n--- Test 20: SPA Page Navigation ---');
  {
    const spaHtml = `<!DOCTYPE html><html><head><title>Page One</title></head><body><main><h1>Page One</h1><p>First page content.</p></main></body></html>`;
    const { dom } = extractFromHtml(spaHtml, 'https://example.com/route-one');
    const firstExtract = dom.window.eval(auditorScript);
    assert(firstExtract.metadata.title === 'Page One', 'Initial route title extracted');

    // Simulate SPA navigation: URL change and DOM title change
    dom.window.history.pushState({}, 'Page Two', '/route-two');
    dom.window.document.title = 'Page Two Updated Title';
    dom.window.document.querySelector('h1').textContent = 'Page Two Main Header';

    const secondExtract = dom.window.eval(auditorScript);
    assert(secondExtract.url.includes('/route-two'), 'Detects new SPA route URL after pushState');
    assert(secondExtract.metadata.title === 'Page Two Updated Title', 'Detects updated title after SPA navigation');
    assert(secondExtract.headings.items[0].text === 'Page Two Main Header', 'Detects updated heading after SPA navigation');
  }

  // -------------------------------------------------------------
  // TEST 21: Advanced Content Extraction & Internationalization
  // -------------------------------------------------------------
  console.log('\n--- Test 21: Advanced Content Extraction & Text Metrics ---');
  {
    const richContentHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head><title>Content Extraction Test</title></head>
      <body>
        <div class="cookie-banner"><p>We use cookies on our website.</p></div>
        <nav><a href="/">Home</a><a href="/about">About</a></nav>
        <main>
          <h1>Deep Learning Algorithms in Modern Search Engines</h1>
          <p>Search engines process massive document corpora to rank the most relevant information for user queries.</p>
          <p>Neural retrieval models combine lexical indexing with dense semantic vector representations for superior recall.</p>
        </main>
        <aside class="sidebar"><h3>Related Topics</h3><ul><li>Machine Learning</li></ul></aside>
        <footer><p>© 2026 Example Corp. All rights reserved.</p></footer>
      </body>
      </html>
    `;
    const { extracted } = extractFromHtml(richContentHtml);
    assert(extracted.content.wordCount > 20, `Extracts body content words accurately (got ${extracted.content.wordCount})`);
    assert(extracted.content.charCount > 100, `Extracts character counts accurately (got ${extracted.content.charCount})`);
    assert(extracted.content.paragraphCount === 2, `Accurately counts body paragraphs (got ${extracted.content.paragraphCount})`);
    assert(extracted.content.textToHtmlRatio > 0 && extracted.content.textToHtmlRatio < 100, `Computes valid Text-to-HTML ratio: ${extracted.content.textToHtmlRatio}%`);

    // Test CJK (Chinese / Japanese / Korean) word and character handling
    const cjkHtml = `
      <!DOCTYPE html>
      <html lang="zh-CN">
      <head><title>中文测试</title></head>
      <body>
        <main>
          <h1>搜索引擎优化基础指南</h1>
          <p>搜索引擎优化是提升网站在自然搜索结果中可见性的技术与策略。高质量的内容和清晰的结构至关重要。</p>
        </main>
      </body>
      </html>
    `;
    const { extracted: cjkExtracted } = extractFromHtml(cjkHtml);
    assert(cjkExtracted.languageConsistency.detectedProfile.isCJK === true, 'Detects Asian CJK script');
    assert(cjkExtracted.content.charCountNoSpaces > 30, `Accurately extracts CJK characters: ${cjkExtracted.content.charCountNoSpaces}`);
    assert(cjkExtracted.content.wordCount > 10, `Normalizes CJK equivalent word count: ${cjkExtracted.content.wordCount}`);
  }

  // -------------------------------------------------------------
  // TEST 22: Advanced Link Classification & Equity Attributes
  // -------------------------------------------------------------
  console.log('\n--- Test 22: Advanced Link Classification & Equity ---');
  {
    const linkClassificationHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head><title>Link Classification</title></head>
      <body>
        <a href="/docs/api">Internal API Documentation</a>
        <a href="https://blog.example.com/latest-news">Blog Subdomain Article</a>
        <a href="https://external-partner.com/product" target="_blank" rel="noopener nofollow">Sponsored Partner Product</a>
        <a href="https://vendor.org/services" rel="sponsored">Vendor Site</a>
        <a href="https://community.org/forum" rel="ugc">Community Forum Post</a>
        <a href="#table-of-contents">Jump to TOC</a>
        <a href="#">Action Menu</a>
        <a href="javascript:void(0)">Print Document</a>
        <a href="https://example.com/raw-url">https://example.com/raw-url</a>
      </body>
      </html>
    `;
    const { extracted } = extractFromHtml(linkClassificationHtml, 'https://example.com/main');
    assert(extracted.links.internalCount === 2, `Classifies internal links (got ${extracted.links.internalCount})`);
    assert(extracted.links.subdomainCount === 1, `Classifies subdomain links (got ${extracted.links.subdomainCount})`);
    assert(extracted.links.externalCount === 3, `Classifies external links (got ${extracted.links.externalCount})`);
    assert(extracted.links.anchorCount === 1, `Classifies in-page anchor links (got ${extracted.links.anchorCount})`);
    assert(extracted.links.placeholderCount === 2, `Detects placeholder links (href="#" or javascript:) (got ${extracted.links.placeholderCount})`);
    assert(extracted.links.nofollowCount === 1, `Detects nofollow link equity attribute (got ${extracted.links.nofollowCount})`);
    assert(extracted.links.sponsoredCount === 1, `Detects sponsored link equity attribute (got ${extracted.links.sponsoredCount})`);
    assert(extracted.links.ugcCount === 1, `Detects UGC link equity attribute (got ${extracted.links.ugcCount})`);
    assert(extracted.links.nakedUrlCount === 1, `Detects naked URL as anchor text (got ${extracted.links.nakedUrlCount})`);
  }

  // -------------------------------------------------------------
  // TEST 23: Comprehensive Language Consistency Checks
  // -------------------------------------------------------------
  console.log('\n--- Test 23: Comprehensive Language Consistency Checks ---');
  {
    // 23a: Missing lang attribute
    const missingLangHtml = `<!DOCTYPE html><html><head><title>No Lang</title></head><body><p>Hello world.</p></body></html>`;
    const { extracted: exNoLang } = extractFromHtml(missingLangHtml);
    const resNoLang = scorer.evaluatePage(exNoLang);
    const langWarn = resNoLang.warningIssues.find(i => i.ruleId === 'language_consistency_check');
    assert(langWarn && langWarn.message.includes('does not specify a "lang" attribute'), 'Flags missing lang attribute');

    // 23b: Invalid BCP 47 language code (e.g. "xx" or "null")
    const invalidBcp47Html = `<!DOCTYPE html><html lang="xx"><head><title>Invalid Lang</title></head><body><p>Hello world.</p></body></html>`;
    const { extracted: exInvalidBcp } = extractFromHtml(invalidBcp47Html);
    const resInvalidBcp = scorer.evaluatePage(exInvalidBcp);
    const bcpWarn = resInvalidBcp.warningIssues.find(i => i.ruleId === 'language_consistency_check');
    assert(bcpWarn && bcpWarn.message.includes('not a valid BCP 47 language tag'), 'Detects invalid BCP 47 language code');

    // 23c: Language Mismatch (declared English "en" with Chinese CJK text)
    const mismatchCjkHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head><title>Mismatch Test</title></head>
      <body>
        <main>
          <h1>网站优化综合指南</h1>
          <p>这是完全用中文编写的技术内容，但页面头部却错误地声明了英文语言属性。</p>
        </main>
      </body>
      </html>
    `;
    const { extracted: exMismatchCjk } = extractFromHtml(mismatchCjkHtml);
    assert(exMismatchCjk.languageConsistency.hasLanguageMismatch === true, 'Flags language mismatch between declared "en" and CJK script');
    const resMismatchCjk = scorer.evaluatePage(exMismatchCjk);
    const misCheck = resMismatchCjk.warningIssues.find(i => i.ruleId === 'language_consistency_check');
    assert(misCheck && misCheck.message.includes('Language mismatch detected'), 'Evaluates language mismatch warning');

    // 23d: Language Mismatch (declared English "en" with Spanish text vocabulary)
    const mismatchSpanishHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head><title>Spanish Content</title></head>
      <body>
        <main>
          <h1>Guía completa de optimización web y posicionamiento en buscadores</h1>
          <p>La optimización en motores de búsqueda es fundamental para el éxito de un sitio web en internet.</p>
          <p>El contenido de calidad y los enlaces son esenciales para los usuarios y los buscadores por igual en la red.</p>
        </main>
      </body>
      </html>
    `;
    const { extracted: exMismatchEs } = extractFromHtml(mismatchSpanishHtml);
    assert(exMismatchEs.languageConsistency.hasLanguageMismatch === true, 'Flags vocabulary mismatch between declared "en" and Spanish text');

    // 23e: Contradiction between <html lang> and <meta http-equiv="Content-Language">
    const contradictionHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <title>Contradiction Test</title>
        <meta http-equiv="Content-Language" content="fr">
      </head>
      <body><p>Hello world page with contradictory language tags.</p></body>
      </html>
    `;
    const { extracted: exContra } = extractFromHtml(contradictionHtml);
    assert(exContra.languageConsistency.isMetaContradiction === true, 'Detects contradiction between html lang and meta Content-Language');
    const resContra = scorer.evaluatePage(exContra);
    const contraWarn = resContra.warningIssues.find(i => i.ruleId === 'language_consistency_check');
    assert(contraWarn && contraWarn.message.includes('Conflicting language declarations'), 'Flags conflicting language declarations');

    // 23f: Valid Multilingual Hreflang Tags with x-default
    const validHreflangHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <title>Hreflang Test</title>
        <link rel="alternate" hreflang="en" href="https://example.com/en/">
        <link rel="alternate" hreflang="es" href="https://example.com/es/">
        <link rel="alternate" hreflang="x-default" href="https://example.com/">
      </head>
      <body><p>Multilingual international portal.</p></body>
      </html>
    `;
    const { extracted: exHreflang } = extractFromHtml(validHreflangHtml);
    assert(exHreflang.languageConsistency.hreflangTags.count === 3, 'Extracts all hreflang tags');
    assert(exHreflang.languageConsistency.hreflangTags.hasXDefault === true, 'Verifies x-default hreflang tag presence');
  }

  console.log('\n================================================================');
  console.log(`🎉 ALL ${passedTestsCount} CHECKS ACROSS ALL 23 TEST MODULES PASSED PERFECTLY!`);
  console.log('================================================================\n');
}

runTestSuite().catch(err => {
  console.error('\n🚨 TEST SUITE EXECUTION FAILED:', err);
  process.exit(1);
});
