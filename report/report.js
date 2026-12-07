// report/report.js
// SEO Lens - Comprehensive Diagnostic Report Controller & PDF/JSON Export (Hardened & Secure)

document.addEventListener('DOMContentLoaded', async () => {
  let auditData = null;

  const targetUrlEl = document.getElementById('report-target-url');
  const reportDateEl = document.getElementById('report-date');
  const scoreNumEl = document.getElementById('rep-score-num');
  const gradeBadgeEl = document.getElementById('rep-grade-badge');
  const gradeLabelEl = document.getElementById('rep-grade-label');

  // KPI elements
  const kpiCritEl = document.getElementById('kpi-crit-count');
  const kpiWarnEl = document.getElementById('kpi-warn-count');
  const kpiPassEl = document.getElementById('kpi-pass-count');
  const kpiWordsEl = document.getElementById('kpi-words-count');
  const kpiImagesEl = document.getElementById('kpi-images-count');
  const kpiLinksEl = document.getElementById('kpi-links-count');

  // Containers
  const categoryGridEl = document.getElementById('category-cards-grid');
  const criticalContainerEl = document.getElementById('critical-tasks-container');
  const warningContainerEl = document.getElementById('warning-tasks-container');
  const headingsChipsEl = document.getElementById('rep-heading-chips');
  const headingsListEl = document.getElementById('rep-headings-list');
  const imagesSummaryEl = document.getElementById('rep-images-summary');
  const linksSummaryEl = document.getElementById('rep-links-summary');
  const passedGridEl = document.getElementById('passed-checks-container');
  const toastEl = document.getElementById('toast');

  // Action Buttons
  const btnPrintPdf = document.getElementById('btn-print-pdf');
  const btnExportJson = document.getElementById('btn-export-json');
  const btnExportCsv = document.getElementById('btn-export-csv');
  const btnCopyMd = document.getElementById('btn-copy-markdown');

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    setTimeout(() => toastEl.classList.add('hidden'), 2200);
  }

  async function copyToClipboard(text, label = 'Copied to clipboard!') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast(label);
    }
  }

  // ================= SECURITY & SANITIZATION =================
  function sanitizeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '#';
    const trimmed = rawUrl.trim();
    if (/^(https?:|\/|\.\/|\.\.\/)/i.test(trimmed)) {
      return trimmed;
    }
    return '#';
  }

  // Load audit from storage
  let autoPrint = false;
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    const stored = await chrome.storage.local.get(['latestAudit', 'autoPrint']);
    auditData = stored.latestAudit;
    autoPrint = Boolean(stored.autoPrint);
    if (autoPrint) {
      await chrome.storage.local.remove('autoPrint');
    }
  }

  // Fallback demo data if opened standalone without previous audit
  if (!auditData) {
    auditData = getDemoAuditData();
  }

  renderReport(auditData);

  if (autoPrint) {
    setTimeout(() => {
      window.print();
    }, 600);
  }

  // Render Full Report (Safe DOM creation)
  function renderReport(audit) {
    document.title = `SEO Diagnostic Report — ${audit.url}`;
    targetUrlEl.textContent = audit.url;
    targetUrlEl.href = sanitizeUrl(audit.url);

    const formattedDate = new Date(audit.auditTimestamp || Date.now()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    reportDateEl.textContent = formattedDate;

    // Hero Score
    scoreNumEl.textContent = audit.overallScore;
    scoreNumEl.style.color = audit.gradeColor;
    gradeBadgeEl.textContent = audit.grade;
    gradeBadgeEl.style.backgroundColor = audit.gradeColor;
    gradeLabelEl.textContent = audit.gradeLabel;
    gradeLabelEl.style.color = audit.gradeColor;

    // KPI
    kpiCritEl.textContent = audit.counts.critical;
    kpiWarnEl.textContent = audit.counts.warning;
    kpiPassEl.textContent = audit.counts.passed;
    kpiWordsEl.textContent = (audit.rawData?.content?.wordCount || 0).toLocaleString();
    kpiImagesEl.textContent = audit.rawData?.images?.total || 0;
    kpiLinksEl.textContent = audit.rawData?.links?.total || 0;

    // Categories
    categoryGridEl.innerHTML = '';
    Object.values(audit.categoryScores).forEach(cat => {
      let fillColor = '#10B981';
      if (cat.score < 60) fillColor = '#EF4444';
      else if (cat.score < 80) fillColor = '#F59E0B';

      const card = document.createElement('div');
      card.className = 'category-card';

      const top = document.createElement('div');
      top.className = 'category-card-top';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'category-card-name';
      nameSpan.textContent = cat.name;

      const scoreSpan = document.createElement('span');
      scoreSpan.className = 'category-card-score';
      scoreSpan.style.color = fillColor;
      scoreSpan.textContent = cat.score;

      top.appendChild(nameSpan);
      top.appendChild(scoreSpan);

      const track = document.createElement('div');
      track.className = 'category-bar-track';
      const fill = document.createElement('div');
      fill.className = 'category-bar-fill';
      fill.style.width = `${cat.score}%`;
      fill.style.backgroundColor = fillColor;
      track.appendChild(fill);

      card.appendChild(top);
      card.appendChild(track);
      categoryGridEl.appendChild(card);
    });

    // Critical Directives
    criticalContainerEl.innerHTML = '';
    const critTasks = audit.remediationTasks.filter(t => t.severity === 'critical');
    if (critTasks.length === 0) {
      const p = document.createElement('p');
      p.style.color = '#10b981';
      p.style.fontWeight = '600';
      p.textContent = '✓ No critical blockers detected!';
      criticalContainerEl.appendChild(p);
    } else {
      critTasks.forEach(task => {
        criticalContainerEl.appendChild(createTaskCard(task, 'badge-p0'));
      });
    }

    // Warning Directives
    warningContainerEl.innerHTML = '';
    const warnTasks = audit.remediationTasks.filter(t => t.severity === 'warning');
    if (warnTasks.length === 0) {
      const p = document.createElement('p');
      p.style.color = '#10b981';
      p.style.fontWeight = '600';
      p.textContent = '✓ No optimization warnings detected!';
      warningContainerEl.appendChild(p);
    } else {
      warnTasks.forEach(task => {
        warningContainerEl.appendChild(createTaskCard(task, 'badge-p1'));
      });
    }

    // Headings
    const headingsData = audit.rawData?.headings;
    if (headingsData) {
      headingsChipsEl.innerHTML = '';
      const chips = [
        `H1: ${headingsData.h1}`,
        `H2: ${headingsData.h2}`,
        `H3: ${headingsData.h3}`,
        `H4: ${headingsData.h4}`,
        `Total Headings: ${headingsData.total}`
      ];
      chips.forEach(text => {
        const span = document.createElement('span');
        span.className = 'rep-h-chip';
        span.textContent = text;
        headingsChipsEl.appendChild(span);
      });

      headingsListEl.innerHTML = '';
      (headingsData.items || []).slice(0, 40).forEach(h => {
        const item = document.createElement('div');
        item.className = 'rep-heading-item';

        const tagSpan = document.createElement('span');
        tagSpan.className = `rep-h-tag pill-${h.tag}`;
        tagSpan.textContent = (h.tag || '').toUpperCase();

        const textSpan = document.createElement('span');
        textSpan.textContent = h.text || '<empty>';

        item.appendChild(tagSpan);
        item.appendChild(textSpan);
        headingsListEl.appendChild(item);
      });
    }

    // Media & Links Summaries
    const rawImg = audit.rawData?.images || {};
    imagesSummaryEl.innerHTML = '';
    function addSummaryItem(parent, label, count, alertColor) {
      const li = document.createElement('li');
      const lSpan = document.createElement('span');
      lSpan.textContent = label;
      const rStrong = document.createElement('strong');
      if (alertColor) rStrong.style.color = alertColor;
      rStrong.textContent = count;
      li.appendChild(lSpan);
      li.appendChild(rStrong);
      parent.appendChild(li);
    }

    addSummaryItem(imagesSummaryEl, 'Total Images on Page:', rawImg.total || 0);
    addSummaryItem(imagesSummaryEl, 'Images with Valid Alt:', rawImg.withAltCount || 0);
    addSummaryItem(imagesSummaryEl, 'Images Missing Alt:', rawImg.missingAltCount || 0, rawImg.missingAltCount > 0 ? '#ef4444' : null);
    addSummaryItem(imagesSummaryEl, 'Decorative (alt=""):', rawImg.decorativeCount || 0);
    addSummaryItem(imagesSummaryEl, 'Missing Explicit Dimensions:', rawImg.missingDimensionsCount || 0);

    const rawLinks = audit.rawData?.links || {};
    linksSummaryEl.innerHTML = '';
    addSummaryItem(linksSummaryEl, 'Total Links Detected:', rawLinks.total || 0);
    addSummaryItem(linksSummaryEl, 'Internal Links:', rawLinks.internalCount || 0);
    addSummaryItem(linksSummaryEl, 'Subdomain Links:', rawLinks.subdomainCount || 0);
    addSummaryItem(linksSummaryEl, 'External Links:', rawLinks.externalCount || 0);
    addSummaryItem(linksSummaryEl, 'Nofollow / Sponsored:', (rawLinks.nofollowCount || 0) + (rawLinks.sponsoredCount || 0));
    addSummaryItem(linksSummaryEl, 'Generic Anchor Text:', rawLinks.genericAnchorCount || 0, rawLinks.genericAnchorCount > 0 ? '#f59e0b' : null);
    addSummaryItem(linksSummaryEl, 'External Missing rel="noopener":', rawLinks.externalMissingNoopenerCount || 0);
    addSummaryItem(linksSummaryEl, 'Insecure HTTP on HTTPS:', rawLinks.insecureHttpCount || 0, rawLinks.insecureHttpCount > 0 ? '#ef4444' : null);

    // Passed Checks
    passedGridEl.innerHTML = '';
    (audit.passedChecks || []).forEach(check => {
      const card = document.createElement('div');
      card.className = 'passed-card';

      const iconSpan = document.createElement('span');
      iconSpan.className = 'passed-check-icon';
      iconSpan.textContent = '✓';

      const contentDiv = document.createElement('div');
      const titleDiv = document.createElement('div');
      titleDiv.className = 'passed-title';
      titleDiv.textContent = check.ruleTitle || 'Passed Check';

      const msgDiv = document.createElement('div');
      msgDiv.className = 'passed-msg';
      msgDiv.textContent = check.message || '';

      contentDiv.appendChild(titleDiv);
      contentDiv.appendChild(msgDiv);

      card.appendChild(iconSpan);
      card.appendChild(contentDiv);
      passedGridEl.appendChild(card);
    });
  }

  // Create Task Card using safe DOM creation
  function createTaskCard(task, badgeClass) {
    const card = document.createElement('div');
    card.className = 'rep-task-card';

    // Header
    const header = document.createElement('div');
    header.className = 'rep-task-card-header';

    const titleWrap = document.createElement('div');
    titleWrap.style.display = 'flex';
    titleWrap.style.alignItems = 'center';

    const pill = document.createElement('span');
    pill.className = `task-badge-pill ${badgeClass}`;
    pill.textContent = task.priority || 'Task';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'rep-task-title';
    titleSpan.textContent = task.title || '';

    titleWrap.appendChild(pill);
    titleWrap.appendChild(titleSpan);

    const checkLabel = document.createElement('label');
    checkLabel.className = 'rep-task-checkbox';
    const checkInput = document.createElement('input');
    checkInput.type = 'checkbox';
    checkInput.className = 'task-check-input';
    const checkSpan = document.createElement('span');
    checkSpan.textContent = 'Mark as Fixed';

    checkLabel.appendChild(checkInput);
    checkLabel.appendChild(checkSpan);

    header.appendChild(titleWrap);
    header.appendChild(checkLabel);
    card.appendChild(header);

    // Problem description
    const problemP = document.createElement('p');
    problemP.className = 'rep-task-problem';
    problemP.textContent = task.problem || '';
    card.appendChild(problemP);

    // Directive Box
    if (task.directive) {
      const dirBox = document.createElement('div');
      dirBox.className = 'rep-directive-box';

      const dirLabel = document.createElement('span');
      dirLabel.className = 'rep-directive-label';
      dirLabel.textContent = 'Actionable Directive';

      const dirText = document.createElement('p');
      dirText.className = 'rep-directive-text';
      dirText.textContent = task.directive;

      dirBox.appendChild(dirLabel);
      dirBox.appendChild(dirText);
      card.appendChild(dirBox);
    }

    // Code Snippet Box
    if (task.codeSnippet) {
      const codeBox = document.createElement('div');
      codeBox.className = 'rep-code-box';

      const codeContent = document.createElement('code');
      codeContent.className = 'rep-code-content';
      codeContent.textContent = task.codeSnippet;

      const copyBtn = document.createElement('button');
      copyBtn.className = 'rep-copy-btn';
      copyBtn.textContent = 'Copy Fix';
      copyBtn.addEventListener('click', () => {
        copyToClipboard(task.codeSnippet, 'Code snippet copied!');
      });

      codeBox.appendChild(codeContent);
      codeBox.appendChild(copyBtn);
      card.appendChild(codeBox);
    }

    checkInput.addEventListener('change', () => {
      if (checkInput.checked) {
        card.style.opacity = '0.5';
        card.style.textDecoration = 'line-through';
      } else {
        card.style.opacity = '1';
        card.style.textDecoration = 'none';
      }
    });

    return card;
  }

  // Action listeners
  btnPrintPdf.addEventListener('click', () => {
    window.print();
  });

  btnExportJson.addEventListener('click', () => {
    if (!auditData) return;
    const jsonStr = SEOExport.generateJsonReport(auditData);
    let host = 'audit';
    try { host = new URL(auditData.url).hostname; } catch {}
    SEOExport.downloadFile(jsonStr, `seo-diagnostic-${host}-${Date.now()}.json`, 'application/json');
    showToast('JSON report downloaded!');
  });

  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', () => {
      if (!auditData) return;
      const csvStr = SEOExport.generateCsvReport(auditData);
      let host = 'audit';
      try { host = new URL(auditData.url).hostname; } catch {}
      SEOExport.downloadFile(csvStr, `seo-diagnostic-${host}-${Date.now()}.csv`, 'text/csv');
      showToast('CSV spreadsheet downloaded!');
    });
  }

  btnCopyMd.addEventListener('click', async () => {
    if (!auditData) return;
    const md = SEOExport.generateMarkdownChecklist(auditData);
    await copyToClipboard(md, 'Markdown checklist copied to clipboard!');
  });

  // Fallback demo data if opened directly in browser tab
  function getDemoAuditData() {
    return {
      auditTimestamp: new Date().toISOString(),
      url: 'https://example.com/demo-page',
      overallScore: 78,
      grade: 'C',
      gradeLabel: 'Needs Work',
      gradeColor: '#f59e0b',
      categoryScores: {
        metadata: { id: 'metadata', name: 'Metadata & Indexability', weight: 0.3, score: 82 },
        headings: { id: 'headings', name: 'Content & Headings', weight: 0.25, score: 75 },
        images: { id: 'images', name: 'Images & Media', weight: 0.15, score: 70 },
        links: { id: 'links', name: 'Links & Navigation', weight: 0.15, score: 80 },
        structured_data: { id: 'structured_data', name: 'Structured Data & Social', weight: 0.15, score: 78 }
      },
      counts: {
        totalChecks: 18,
        critical: 1,
        warning: 3,
        passed: 14,
        tasksCount: 4
      },
      criticalIssues: [
        {
          ruleTitle: 'Primary <h1> Heading',
          category: 'headings',
          message: 'No <h1> heading was found on the page.',
          directive: 'Add exactly one <h1> element near top of main content area summarizing the core topic.',
          codeSnippet: '<h1>Instant On-Page SEO Auditor & Remediation Toolkit</h1>',
          status: 'critical'
        }
      ],
      warningIssues: [
        {
          ruleTitle: 'Title Tag Length',
          category: 'metadata',
          message: 'Title is too long (74 characters). Titles exceeding 60 characters risk being truncated in Google SERP results.',
          directive: 'Trim 14 characters to keep title within 50–60 characters. Place important keywords first.',
          codeSnippet: '<title>SEO Lens: Instant On-Page SEO Auditor & Developer Fixes</title>',
          status: 'warning'
        },
        {
          ruleTitle: 'Heading Hierarchy Sequence',
          category: 'headings',
          message: 'Heading level skipped: H1 is directly followed by H3 (missing H2).',
          directive: 'Fix heading order: change H3 to H2 so that headings nest incrementally without skipping levels.',
          codeSnippet: '<h2>Core Capabilities</h2>',
          status: 'warning'
        }
      ],
      passedChecks: [
        { ruleTitle: 'Canonical URL Validation', message: 'Valid self-referential canonical tag detected.' },
        { ruleTitle: 'Mobile Viewport Configuration', message: 'Mobile viewport tag is properly configured for responsive mobile-first indexing.' },
        { ruleTitle: 'HTML Language Attribute', message: 'Language attribute declared: lang="en".' },
        { ruleTitle: 'HTTPS Protocol', message: 'Page is served over encrypted HTTPS.' }
      ],
      remediationTasks: [
        {
          priority: 'P0 - Critical',
          severity: 'critical',
          category: 'headings',
          title: 'Primary <h1> Heading',
          problem: 'No <h1> heading was found on the page.',
          directive: 'Add exactly one <h1> element near top of main content area summarizing the core topic.',
          codeSnippet: '<h1>Instant On-Page SEO Auditor & Remediation Toolkit</h1>'
        },
        {
          priority: 'P1 - Warning',
          severity: 'warning',
          category: 'metadata',
          title: 'Title Tag Length',
          problem: 'Title is too long (74 characters). Titles exceeding 60 characters risk being truncated in Google SERP results.',
          directive: 'Trim 14 characters to keep title within 50–60 characters.',
          codeSnippet: '<title>SEO Lens: Instant On-Page SEO Auditor & Developer Fixes</title>'
        }
      ],
      rawData: {
        content: { wordCount: 840 },
        headings: {
          total: 8,
          h1: 0,
          h2: 4,
          h3: 3,
          h4: 1,
          items: [
            { tag: 'h2', text: 'Overview of Core SEO Engine' },
            { tag: 'h3', text: 'Real-Time DOM Inspection' },
            { tag: 'h3', text: 'Actionable Developer Directives' },
            { tag: 'h2', text: 'Exportable Reports' }
          ]
        },
        images: { total: 5, withAltCount: 4, missingAltCount: 1, decorativeCount: 0, missingDimensionsCount: 1 },
        links: { total: 18, internalCount: 14, externalCount: 4, genericAnchorCount: 1, externalMissingNoopenerCount: 1, insecureHttpCount: 0 }
      }
    };
  }
});
