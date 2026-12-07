// popup/popup.js
// SEO Lens - Popup Controller, Real-time DOM Inspection & In-Page Diagnostics (Hardened & Secure)

document.addEventListener('DOMContentLoaded', async () => {
  let currentAuditResult = null;
  let activeFilter = 'all';
  let activeImgFilter = 'all';
  let activeLinkFilter = 'all';

  // DOM Elements
  const currentUrlEl = document.getElementById('current-url');
  const btnReaudit = document.getElementById('btn-reaudit');
  const btnFullReport = document.getElementById('btn-full-report');
  const scoreNumberEl = document.getElementById('score-number');
  const scoreMeterEl = document.getElementById('score-meter');
  const scoreGradeEl = document.getElementById('score-grade');
  const scoreStatusEl = document.getElementById('score-status');
  const pillCriticalEl = document.getElementById('pill-critical');
  const pillWarningEl = document.getElementById('pill-warning');
  const pillPassedEl = document.getElementById('pill-passed');
  const categoryBarsEl = document.getElementById('category-bars');
  const tasksListEl = document.getElementById('tasks-list');
  const toastEl = document.getElementById('toast');
  const directivesSearchInput = document.getElementById('directives-search');

  // Counts
  const countAllEl = document.getElementById('count-all');
  const countCritEl = document.getElementById('count-crit');
  const countWarnEl = document.getElementById('count-warn');
  const countPassEl = document.getElementById('count-pass');

  // Headings & Media elements
  const headingCountsEl = document.getElementById('heading-counts');
  const headingsTreeEl = document.getElementById('headings-tree');
  const imageStatsRowEl = document.getElementById('image-stats-row');
  const imagesListEl = document.getElementById('images-list');
  const imgFilterBtns = document.querySelectorAll('.img-filter-btn');
  const linkStatsRowEl = document.getElementById('link-stats-row');
  const linksListEl = document.getElementById('links-list');
  const linksSearchInput = document.getElementById('links-search');

  // SERP & Social elements
  const serpSiteEl = document.getElementById('serp-site');
  const serpUrlEl = document.getElementById('serp-url');
  const serpTitleEl = document.getElementById('serp-title');
  const serpDescEl = document.getElementById('serp-desc');
  const serpTitleLenEl = document.getElementById('serp-title-len');
  const serpTitleBarEl = document.getElementById('serp-title-bar');
  const serpTitleStatusEl = document.getElementById('serp-title-status');
  const serpDescLenEl = document.getElementById('serp-desc-len');
  const serpDescBarEl = document.getElementById('serp-desc-bar');
  const serpDescStatusEl = document.getElementById('serp-desc-status');

  const socialImgBox = document.getElementById('social-img-preview');
  const socialDomainEl = document.getElementById('social-domain');
  const socialTitleEl = document.getElementById('social-title');
  const socialDescEl = document.getElementById('social-desc');

  // Export buttons
  const btnExportPdf = document.getElementById('btn-export-pdf');
  const btnExportJson = document.getElementById('btn-export-json');
  const btnExportMd = document.getElementById('btn-export-markdown');
  const btnExportCsv = document.getElementById('btn-export-csv');

  // Navigation Tabs
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const targetPane = document.getElementById(btn.dataset.tab);
      if (targetPane) targetPane.classList.add('active');
    });
  });

  // Filter Buttons
  const filterBtns = document.querySelectorAll('.filter-btn:not(.img-filter-btn):not(.link-filter-btn)');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderTasks(currentAuditResult);
    });
  });

  // Directives Search Listener
  if (directivesSearchInput) {
    directivesSearchInput.addEventListener('input', () => {
      renderTasks(currentAuditResult);
    });
  }

  // Images Filter Chips
  imgFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      imgFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeImgFilter = btn.dataset.imgFilter || 'all';
      renderImages(currentAuditResult);
    });
  });

  // Links Filter Chips
  const linkFilterBtns = document.querySelectorAll('.link-filter-btn');
  linkFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      linkFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeLinkFilter = btn.dataset.linkFilter || 'all';
      renderLinks(currentAuditResult);
    });
  });

  // ================= SECURITY & SANITIZATION HELPERS =================
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/`/g, '&#96;');
  }

  function sanitizeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '#';
    const trimmed = rawUrl.trim();
    // Allow safe protocols only: http, https, relative paths; strictly reject javascript:, data:, vbscript:
    if (/^(https?:|\/|\.\/|\.\.\/)/i.test(trimmed)) {
      return trimmed;
    }
    return '#';
  }

  function safeImageUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (/^https?:\/\/[^\s"']+/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  // Toast feedback helper
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2200);
  }

  // Helper to copy text to clipboard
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

  // In-Page Element Locator & Highlighter (Safe DOM Creation)
  async function locateElementInTab(selector, index, matchText) {
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab || !activeTab.id) return;

      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: (sel, idx, text) => {
          const oldBadge = document.getElementById('__seolens_highlight_badge');
          if (oldBadge) oldBadge.remove();

          const elements = Array.from(document.querySelectorAll(sel));
          let target = null;
          if (text) {
            target = elements.find(el => (el.innerText || el.textContent || '').trim().includes(text));
          }
          if (!target && elements.length > idx) {
            target = elements[idx];
          }
          if (!target && elements.length > 0) {
            target = elements[0];
          }
          if (!target) return false;

          target.scrollIntoView({ behavior: 'smooth', block: 'center' });

          const origOutline = target.style.outline;
          const origShadow = target.style.boxShadow;
          const origTransition = target.style.transition;

          target.style.transition = 'outline 0.2s, box-shadow 0.2s';
          target.style.outline = '4px solid #10b981';
          target.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.9)';

          const badge = document.createElement('div');
          badge.id = '__seolens_highlight_badge';
          badge.textContent = '🎯 SEO Lens: Element Located';
          badge.style.position = 'fixed';
          badge.style.top = '16px';
          badge.style.right = '16px';
          badge.style.zIndex = '2147483647';
          badge.style.background = '#0f172a';
          badge.style.color = '#38bdf8';
          badge.style.border = '2px solid #10b981';
          badge.style.padding = '8px 16px';
          badge.style.borderRadius = '24px';
          badge.style.fontSize = '12px';
          badge.style.fontWeight = 'bold';
          badge.style.fontFamily = '-apple-system, BlinkMacSystemFont, sans-serif';
          badge.style.boxShadow = '0 4px 16px rgba(0,0,0,0.5)';
          document.body.appendChild(badge);

          setTimeout(() => {
            target.style.outline = origOutline;
            target.style.boxShadow = origShadow;
            target.style.transition = origTransition;
            if (badge && badge.parentNode) badge.remove();
          }, 3500);

          return true;
        },
        args: [selector, index, matchText || '']
      });
      showToast('Element highlighted on active page!');
    } catch (err) {
      console.warn('Locate failed:', err);
      showToast('Unable to highlight element.');
    }
  }

  // Run audit on active tab
  async function performAudit() {
    scoreStatusEl.textContent = 'Auditing page...';
    scoreGradeEl.textContent = '--';
    scoreGradeEl.style.backgroundColor = '#64748b';

    tasksListEl.innerHTML = '';
    const loadingState = document.createElement('div');
    loadingState.className = 'loading-state';
    loadingState.innerHTML = '<div class="spinner"></div><p>Auditing live page DOM...</p>';
    tasksListEl.appendChild(loadingState);

    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!activeTab || !activeTab.id) {
        throw new Error('Unable to identify active browser tab.');
      }

      const tabUrl = activeTab.url || '';
      currentUrlEl.textContent = tabUrl || 'Active Tab';

      if (!tabUrl || tabUrl.startsWith('chrome://') || tabUrl.startsWith('chrome-extension://') || tabUrl.startsWith('edge://') || tabUrl.startsWith('about:') || tabUrl.startsWith('view-source:')) {
        scoreStatusEl.textContent = 'System Page';
        scoreGradeEl.textContent = '!';
        scoreGradeEl.style.backgroundColor = '#f59e0b';
        tasksListEl.innerHTML = `
          <div class="empty-state">
            <p><strong>Browser System Page</strong></p>
            <p style="margin-top:6px; font-size:11px;">Chrome internal pages cannot be audited. Switch to any live website or localhost tab and click Audit.</p>
          </div>
        `;
        return;
      }

      let extractedData = null;

      // Primary Strategy: Execute script directly in tab & retrieve data instantly
      try {
        const results = await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          files: ['content/page-auditor.js']
        });
        if (results && results[0] && results[0].result) {
          extractedData = results[0].result;
        }
      } catch (scriptErr) {
        console.warn('Direct script execution failed, trying messaging fallback:', scriptErr);
      }

      // Secondary Strategy: Fast function execution if script was pre-injected
      if (!extractedData) {
        try {
          const evalResults = await chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            func: () => {
              if (typeof window.__SEOLens_extract === 'function') {
                return window.__SEOLens_extract();
              }
              return null;
            }
          });
          if (evalResults && evalResults[0] && evalResults[0].result) {
            extractedData = evalResults[0].result;
          }
        } catch (evalErr) {
          console.warn('Eval check failed:', evalErr);
        }
      }

      // Tertiary Strategy: Messaging fallback
      if (!extractedData) {
        try {
          const response = await chrome.tabs.sendMessage(activeTab.id, { type: 'RUN_SEO_AUDIT' });
          if (response && response.success && response.data) {
            extractedData = response.data;
          }
        } catch (msgErr) {
          console.warn('Messaging fallback also failed:', msgErr);
        }
      }

      if (!extractedData) {
        throw new Error('Failed to extract DOM metrics from page. The page may still be loading or has strict CSP headers. Refresh the page and try again.');
      }

      // Evaluate raw DOM data with scoring engine
      currentAuditResult = SEOScorer.evaluatePage(extractedData);

      // Save to chrome.storage.local
      await chrome.storage.local.set({ latestAudit: currentAuditResult });

      // Update badge
      try {
        await chrome.runtime.sendMessage({
          action: 'UPDATE_BADGE_SCORE',
          score: currentAuditResult.overallScore
        });
      } catch (badgeErr) {
        console.warn('Badge update failed:', badgeErr);
      }

      // Render all views
      renderAudit(currentAuditResult);

    } catch (err) {
      console.error('Audit execution error:', err);
      scoreStatusEl.textContent = 'Audit Failed';
      scoreGradeEl.textContent = '!';
      scoreGradeEl.style.backgroundColor = '#ef4444';
      tasksListEl.innerHTML = '';
      
      const errBox = document.createElement('div');
      errBox.className = 'empty-state';
      errBox.style.color = '#ef4444';

      const strong = document.createElement('strong');
      strong.textContent = 'Audit Error';
      const p = document.createElement('p');
      p.style.marginTop = '6px';
      p.style.fontSize = '11px';
      p.textContent = err.message;

      const retryBtn = document.createElement('button');
      retryBtn.className = 'btn btn-secondary';
      retryBtn.style.marginTop = '12px';
      retryBtn.textContent = 'Try Again';
      retryBtn.addEventListener('click', performAudit);

      errBox.appendChild(strong);
      errBox.appendChild(p);
      errBox.appendChild(retryBtn);
      tasksListEl.appendChild(errBox);
    }
  }

  // Render Full UI
  function renderAudit(result) {
    if (!result) return;

    // 1. Overall Score & Meter
    const score = result.overallScore;
    scoreNumberEl.textContent = score;
    scoreGradeEl.textContent = result.grade;
    scoreGradeEl.style.backgroundColor = result.gradeColor;
    scoreStatusEl.textContent = result.gradeLabel;

    // Incomplete audit warning indicator if any rules failed execution
    if (result.hasIncompleteAudit) {
      scoreStatusEl.textContent = `${result.gradeLabel} (Incomplete Audit)`;
      scoreStatusEl.title = 'Some checks encountered DOM layout errors during execution.';
    }

    // Animate radial meter (circumference = 2 * PI * 40 = 251.2)
    const offset = 251.2 * (1 - score / 100);
    scoreMeterEl.style.strokeDashoffset = offset;
    scoreMeterEl.style.stroke = result.gradeColor;

    // Summary Pills
    pillCriticalEl.textContent = `${result.counts.critical} Critical`;
    pillWarningEl.textContent = `${result.counts.warning} Warnings`;
    pillPassedEl.textContent = `${result.counts.passed} Passed`;

    // Filter counts
    countAllEl.textContent = result.counts.critical + result.counts.warning + result.counts.passed;
    countCritEl.textContent = result.counts.critical;
    countWarnEl.textContent = result.counts.warning;
    countPassEl.textContent = result.counts.passed;

    // 2. Category Mini Bars
    categoryBarsEl.innerHTML = '';
    Object.values(result.categoryScores).forEach(cat => {
      let fillColor = '#10B981';
      if (cat.score < 60) fillColor = '#EF4444';
      else if (cat.score < 80) fillColor = '#F59E0B';

      const catItem = document.createElement('div');
      catItem.className = 'cat-item';

      const labelRow = document.createElement('div');
      labelRow.className = 'cat-label-row';

      const catName = document.createElement('span');
      catName.textContent = cat.name.split(' ')[0];
      const catScore = document.createElement('strong');
      catScore.textContent = cat.score;

      labelRow.appendChild(catName);
      labelRow.appendChild(catScore);

      const track = document.createElement('div');
      track.className = 'cat-track';
      const fill = document.createElement('div');
      fill.className = 'cat-fill';
      fill.style.width = `${cat.score}%`;
      fill.style.backgroundColor = fillColor;
      track.appendChild(fill);

      catItem.appendChild(labelRow);
      catItem.appendChild(track);
      categoryBarsEl.appendChild(catItem);
    });

    // 3. Render Directives / Tasks
    renderTasks(result);

    // 4. Render Headings Tree
    renderHeadings(result);

    // 5. Render Images
    renderImages(result);

    // 6. Render Links
    renderLinks(result);

    // 7. Render SERP & Social Previews
    renderPreviews(result);
  }

  // Render Tasks / Remediation Directives (Safe DOM Creation)
  function renderTasks(result) {
    if (!result) return;
    tasksListEl.innerHTML = '';

    const query = directivesSearchInput ? directivesSearchInput.value.toLowerCase().trim() : '';

    let itemsToDisplay = [];
    if (activeFilter === 'all') {
      itemsToDisplay = [...result.criticalIssues, ...result.warningIssues, ...result.passedChecks, ...(result.infoChecks || [])];
    } else if (activeFilter === 'critical') {
      itemsToDisplay = result.criticalIssues;
    } else if (activeFilter === 'warning') {
      itemsToDisplay = result.warningIssues;
    } else if (activeFilter === 'passed') {
      itemsToDisplay = result.passedChecks;
    }

    if (query) {
      itemsToDisplay = itemsToDisplay.filter(item => {
        return (item.ruleTitle && item.ruleTitle.toLowerCase().includes(query)) ||
               (item.message && item.message.toLowerCase().includes(query)) ||
               (item.directive && item.directive.toLowerCase().includes(query));
      });
    }

    if (itemsToDisplay.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-state';
      const p = document.createElement('p');
      p.textContent = `No directives matching filter: ${activeFilter}`;
      emptyDiv.appendChild(p);
      tasksListEl.appendChild(emptyDiv);
      return;
    }

    itemsToDisplay.forEach(item => {
      const card = document.createElement('div');
      const isCrit = item.status === 'critical';
      const isWarn = item.status === 'warning';
      const isInfo = item.status === 'info' || item.status === 'not_applicable';

      const borderClass = isCrit ? 'border-crit' : (isWarn ? 'border-warn' : (isInfo ? 'border-info' : 'border-pass'));
      const badgeClass = isCrit ? 'task-badge-crit' : (isWarn ? 'task-badge-warn' : (isInfo ? 'task-badge-info' : 'task-badge-pass'));
      const badgeText = isCrit ? 'Critical P0' : (isWarn ? 'Warning P1' : (isInfo ? 'Info' : 'Passed'));

      card.className = `task-card ${borderClass}`;

      // Card Header
      const header = document.createElement('div');
      header.className = 'task-card-header';

      const titleGroup = document.createElement('div');
      titleGroup.className = 'task-title-group';

      const badge = document.createElement('span');
      badge.className = `task-badge ${badgeClass}`;
      badge.textContent = badgeText;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'task-title';
      titleSpan.textContent = item.ruleTitle || 'SEO Rule';

      titleGroup.appendChild(badge);
      titleGroup.appendChild(titleSpan);

      const categorySpan = document.createElement('span');
      categorySpan.className = 'task-category';
      categorySpan.textContent = (item.category || '').replace(/_/g, ' ');

      header.appendChild(titleGroup);
      header.appendChild(categorySpan);
      card.appendChild(header);

      // Problem description (safe textContent prevents XSS)
      const problemP = document.createElement('p');
      problemP.className = 'task-problem';
      problemP.textContent = item.message;
      card.appendChild(problemP);

      // Directive Box
      if (item.directive) {
        const dirBox = document.createElement('div');
        dirBox.className = 'task-directive-box';

        const dirLabel = document.createElement('span');
        dirLabel.className = 'directive-label';
        dirLabel.textContent = 'Developer Directive';

        const dirText = document.createElement('p');
        dirText.className = 'directive-text';
        dirText.textContent = item.directive;

        dirBox.appendChild(dirLabel);
        dirBox.appendChild(dirText);
        card.appendChild(dirBox);
      }

      // Code Snippet Box
      if (item.codeSnippet) {
        const snippetBox = document.createElement('div');
        snippetBox.className = 'snippet-box';

        const codeEl = document.createElement('code');
        codeEl.className = 'snippet-code';
        codeEl.textContent = item.codeSnippet;

        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn-copy-code';
        copyBtn.textContent = 'Copy Fix';
        copyBtn.addEventListener('click', () => {
          copyToClipboard(item.codeSnippet, 'Code snippet copied!');
        });

        snippetBox.appendChild(codeEl);
        snippetBox.appendChild(copyBtn);
        card.appendChild(snippetBox);
      }

      tasksListEl.appendChild(card);
    });
  }

  // Render Headings Tree (Safe DOM construction)
  function renderHeadings(result) {
    const rawHeadings = result?.rawData?.headings;
    if (!rawHeadings) return;

    headingCountsEl.innerHTML = '';
    const levels = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    levels.forEach(tag => {
      const badge = document.createElement('span');
      badge.className = 'h-badge';
      badge.textContent = `${tag.toUpperCase()} `;
      const countSpan = document.createElement('span');
      countSpan.className = 'h-badge-count';
      countSpan.textContent = rawHeadings[tag] || 0;
      badge.appendChild(countSpan);
      headingCountsEl.appendChild(badge);
    });

    headingsTreeEl.innerHTML = '';
    if (!rawHeadings.items || rawHeadings.items.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-state';
      emptyDiv.innerHTML = '<p>No heading elements (H1–H6) detected on this page.</p>';
      headingsTreeEl.appendChild(emptyDiv);
      return;
    }

    rawHeadings.items.forEach(h => {
      const itemEl = document.createElement('div');
      itemEl.className = `heading-tree-item level-${h.level}`;

      // Check if this heading has a jump issue
      const isJump = rawHeadings.issues.some(issue => issue.type === 'level_jump' && issue.index === h.index);
      if (isJump) itemEl.classList.add('item-jump');

      const tagPill = document.createElement('span');
      tagPill.className = `h-tag-pill pill-${h.tag}`;
      tagPill.textContent = h.tag.toUpperCase();

      const textSpan = document.createElement('span');
      textSpan.className = 'heading-tree-text';
      textSpan.textContent = h.text || '<empty heading>';
      textSpan.title = h.text || '';

      itemEl.appendChild(tagPill);
      itemEl.appendChild(textSpan);

      if (isJump) {
        const jumpAlert = document.createElement('span');
        jumpAlert.className = 'heading-jump-alert';
        jumpAlert.textContent = '⚠️ Skip';
        itemEl.appendChild(jumpAlert);
      }

      const locateBtn = document.createElement('button');
      locateBtn.className = 'btn-locate btn-locate-heading';
      locateBtn.textContent = '🎯 Locate';
      locateBtn.title = 'Locate element in page';
      locateBtn.addEventListener('click', () => {
        locateElementInTab(h.tag, h.index, h.text || '');
      });
      itemEl.appendChild(locateBtn);

      headingsTreeEl.appendChild(itemEl);
    });
  }

  // Render Images (Safe DOM construction & secure URL handling)
  function renderImages(result) {
    const rawImages = result?.rawData?.images;
    if (!rawImages) return;

    imageStatsRowEl.innerHTML = '';
    
    function createStatPill(label, count, alertColor) {
      const pill = document.createElement('div');
      pill.className = 'stat-pill';
      if (alertColor) pill.style.color = alertColor;
      pill.textContent = `${label}: `;
      const strong = document.createElement('strong');
      strong.textContent = count;
      pill.appendChild(strong);
      return pill;
    }

    imageStatsRowEl.appendChild(createStatPill('Total', rawImages.total));
    imageStatsRowEl.appendChild(createStatPill('Missing Alt', rawImages.missingAltCount, rawImages.missingAltCount > 0 ? '#f87171' : null));
    imageStatsRowEl.appendChild(createStatPill('Decorative', rawImages.decorativeCount));
    imageStatsRowEl.appendChild(createStatPill('Missing Dimensions', rawImages.missingDimensionsCount, rawImages.missingDimensionsCount > 0 ? '#fbbf24' : null));

    imagesListEl.innerHTML = '';
    let filteredImages = rawImages.items || [];
    if (activeImgFilter === 'missing-alt') {
      filteredImages = filteredImages.filter(img => img.missingAlt);
    } else if (activeImgFilter === 'missing-dim') {
      filteredImages = filteredImages.filter(img => !img.hasDimensions);
    }

    if (filteredImages.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-state';
      const p = document.createElement('p');
      p.textContent = `No images matching filter: ${activeImgFilter}`;
      emptyDiv.appendChild(p);
      imagesListEl.appendChild(emptyDiv);
      return;
    }

    filteredImages.forEach(img => {
      const card = document.createElement('div');
      card.className = 'image-card';

      // Thumbnail with safe URL
      const thumb = document.createElement('img');
      thumb.className = 'image-thumb';
      const safeSrc = sanitizeUrl(img.resolvedSrc);
      thumb.src = safeSrc !== '#' ? safeSrc : '../icons/icon-48.png';
      thumb.onerror = () => { thumb.src = '../icons/icon-48.png'; };
      card.appendChild(thumb);

      const details = document.createElement('div');
      details.className = 'image-details';

      const srcSpan = document.createElement('span');
      srcSpan.className = 'image-src';
      srcSpan.textContent = img.src || 'inline-image';
      srcSpan.title = img.src || '';
      details.appendChild(srcSpan);

      const altDiv = document.createElement('div');
      altDiv.className = 'image-alt-text';
      altDiv.textContent = 'Alt: ';
      if (img.missingAlt) {
        const missSpan = document.createElement('span');
        missSpan.style.color = '#f87171';
        missSpan.style.fontWeight = '700';
        missSpan.textContent = 'Missing alt attribute!';
        altDiv.appendChild(missSpan);
      } else if (img.isDecorative) {
        const decSpan = document.createElement('span');
        decSpan.style.color = '#94a3b8';
        decSpan.style.fontStyle = 'italic';
        decSpan.textContent = 'alt="" (Decorative)';
        altDiv.appendChild(decSpan);
      } else {
        const altTextSpan = document.createElement('span');
        altTextSpan.textContent = img.alt || '';
        altDiv.appendChild(altTextSpan);
      }
      details.appendChild(altDiv);

      const badges = document.createElement('div');
      badges.className = 'image-badges';

      if (img.missingAlt) {
        const b = document.createElement('span');
        b.className = 'pill pill-critical';
        b.textContent = 'Missing Alt';
        badges.appendChild(b);
      }
      if (!img.hasDimensions) {
        const b = document.createElement('span');
        b.className = 'pill pill-warning';
        b.textContent = 'No Dimensions';
        badges.appendChild(b);
      }

      const dimPill = document.createElement('span');
      dimPill.className = 'pill';
      dimPill.style.background = '#334155';
      dimPill.style.color = '#cbd5e1';
      dimPill.textContent = `${img.renderedWidth || 0} × ${img.renderedHeight || 0}px`;
      badges.appendChild(dimPill);

      const locateBtn = document.createElement('button');
      locateBtn.className = 'btn-locate btn-locate-img';
      locateBtn.textContent = '🎯 Locate';
      locateBtn.title = 'Locate image on page';
      locateBtn.addEventListener('click', () => {
        locateElementInTab('img', img.index);
      });
      badges.appendChild(locateBtn);

      details.appendChild(badges);
      card.appendChild(details);
      imagesListEl.appendChild(card);
    });
  }

  // Render Links (Safe DOM construction & protocol display)
  function renderLinks(result) {
    const rawLinks = result?.rawData?.links;
    if (!rawLinks) return;

    linkStatsRowEl.innerHTML = '';
    function createStatPill(label, count, alertColor) {
      const pill = document.createElement('div');
      pill.className = 'stat-pill';
      if (alertColor) pill.style.color = alertColor;
      pill.textContent = `${label}: `;
      const strong = document.createElement('strong');
      strong.textContent = count;
      pill.appendChild(strong);
      return pill;
    }

    linkStatsRowEl.appendChild(createStatPill('Total', rawLinks.total));
    linkStatsRowEl.appendChild(createStatPill('Internal', rawLinks.internalCount));
    linkStatsRowEl.appendChild(createStatPill('Subdomain', rawLinks.subdomainCount || 0));
    linkStatsRowEl.appendChild(createStatPill('External', rawLinks.externalCount));
    linkStatsRowEl.appendChild(createStatPill('Nofollow', rawLinks.nofollowCount || 0));
    linkStatsRowEl.appendChild(createStatPill('Generic', rawLinks.genericAnchorCount, rawLinks.genericAnchorCount > 0 ? '#fbbf24' : null));

    function filterAndDisplayLinks(query = '') {
      linksListEl.innerHTML = '';
      let items = rawLinks.items || [];

      if (activeLinkFilter === 'internal') {
        items = items.filter(l => l.domainType === 'internal');
      } else if (activeLinkFilter === 'subdomain') {
        items = items.filter(l => l.domainType === 'subdomain');
      } else if (activeLinkFilter === 'external') {
        items = items.filter(l => l.domainType === 'external');
      } else if (activeLinkFilter === 'generic') {
        items = items.filter(l => l.isGeneric);
      } else if (activeLinkFilter === 'nofollow') {
        items = items.filter(l => l.isNofollow);
      }

      if (query) {
        items = items.filter(l => {
          return (l.text && l.text.toLowerCase().includes(query)) || (l.href && l.href.toLowerCase().includes(query));
        });
      }

      if (items.length === 0) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'empty-state';
        emptyDiv.innerHTML = '<p>No links matching current filter or search.</p>';
        linksListEl.appendChild(emptyDiv);
        return;
      }

      items.forEach(l => {
        const card = document.createElement('div');
        card.className = 'link-card';

        const row = document.createElement('div');
        row.className = 'link-row';

        const textSpan = document.createElement('span');
        textSpan.className = 'link-text';
        textSpan.textContent = l.text || '<empty anchor text>';
        textSpan.title = l.text || '';
        row.appendChild(textSpan);

        const pillContainer = document.createElement('div');
        if (l.isGeneric) {
          const p = document.createElement('span');
          p.className = 'pill pill-warning';
          p.textContent = 'Generic Text';
          pillContainer.appendChild(p);
        }

        const domainPill = document.createElement('span');
        domainPill.className = 'pill';
        if (l.domainType === 'external') {
          domainPill.style.background = '#1e3a8a';
          domainPill.style.color = '#93c5fd';
          domainPill.textContent = 'External';
        } else if (l.domainType === 'subdomain') {
          domainPill.style.background = '#3730a3';
          domainPill.style.color = '#c7d2fe';
          domainPill.textContent = 'Subdomain';
        } else if (l.domainType === 'anchor') {
          domainPill.style.background = '#334155';
          domainPill.style.color = '#cbd5e1';
          domainPill.textContent = 'Anchor';
        } else {
          domainPill.style.background = '#064e3b';
          domainPill.style.color = '#6ee7b7';
          domainPill.textContent = 'Internal';
        }
        pillContainer.appendChild(domainPill);

        if (l.isNofollow) {
          const nf = document.createElement('span');
          nf.className = 'pill';
          nf.style.background = '#475569';
          nf.style.color = '#f1f5f9';
          nf.textContent = 'nofollow';
          pillContainer.appendChild(nf);
        }

        if (l.isInsecureHttp) {
          const p = document.createElement('span');
          p.className = 'pill pill-critical';
          p.textContent = 'Insecure HTTP';
          pillContainer.appendChild(p);
        }

        row.appendChild(pillContainer);
        card.appendChild(row);

        const urlSpan = document.createElement('span');
        urlSpan.className = 'link-url';
        urlSpan.textContent = l.href || '';
        urlSpan.title = l.href || '';
        card.appendChild(urlSpan);

        linksListEl.appendChild(card);
      });
    }

    filterAndDisplayLinks();

    if (linksSearchInput) {
      linksSearchInput.addEventListener('input', (e) => {
        filterAndDisplayLinks(e.target.value.toLowerCase().trim());
      });
    }
  }

  // Render Previews (SERP & Social) with Safe Text Insertion
  function renderPreviews(result) {
    const meta = result?.rawData?.metadata;
    if (!meta) return;

    try {
      const urlObj = new URL(result.url);
      serpSiteEl.textContent = urlObj.hostname;
      serpUrlEl.textContent = `${urlObj.origin} › ${urlObj.pathname.split('/').filter(Boolean).join(' › ') || ''}`;
      socialDomainEl.textContent = urlObj.hostname.toUpperCase();
    } catch {
      serpSiteEl.textContent = 'example.com';
      serpUrlEl.textContent = result.url || '';
    }

    const titleText = meta.title || 'No Title Tag Found';
    const titleLen = meta.titleLength || titleText.length;
    serpTitleEl.textContent = titleText;
    if (serpTitleLenEl) serpTitleLenEl.textContent = titleLen;

    if (serpTitleBarEl) {
      const pct = Math.min(100, Math.round((titleLen / 60) * 100));
      serpTitleBarEl.style.width = `${pct}%`;
      if (titleLen < 30) {
        serpTitleBarEl.style.backgroundColor = '#f59e0b';
        if (serpTitleStatusEl) { serpTitleStatusEl.textContent = 'Too Short'; serpTitleStatusEl.style.color = '#f59e0b'; }
      } else if (titleLen <= 60) {
        serpTitleBarEl.style.backgroundColor = '#10b981';
        if (serpTitleStatusEl) { serpTitleStatusEl.textContent = 'Optimal (30–60)'; serpTitleStatusEl.style.color = '#10b981'; }
      } else {
        serpTitleBarEl.style.backgroundColor = '#ef4444';
        if (serpTitleStatusEl) { serpTitleStatusEl.textContent = 'Truncated (>60)'; serpTitleStatusEl.style.color = '#ef4444'; }
      }
    }

    const descText = meta.metaDescription || 'No meta description found. Search engines will automatically generate a snippet from body content.';
    const descLen = meta.descriptionLength || (meta.metaDescription ? meta.metaDescription.length : 0);
    serpDescEl.textContent = descText;
    if (serpDescLenEl) serpDescLenEl.textContent = descLen;

    if (serpDescBarEl) {
      const pctDesc = Math.min(100, Math.round((descLen / 160) * 100));
      serpDescBarEl.style.width = `${pctDesc}%`;
      if (descLen === 0) {
        serpDescBarEl.style.backgroundColor = '#ef4444';
        if (serpDescStatusEl) { serpDescStatusEl.textContent = 'Missing'; serpDescStatusEl.style.color = '#ef4444'; }
      } else if (descLen < 120) {
        serpDescBarEl.style.backgroundColor = '#f59e0b';
        if (serpDescStatusEl) { serpDescStatusEl.textContent = 'Short (<120)'; serpDescStatusEl.style.color = '#f59e0b'; }
      } else if (descLen <= 160) {
        serpDescBarEl.style.backgroundColor = '#10b981';
        if (serpDescStatusEl) { serpDescStatusEl.textContent = 'Optimal (120–160)'; serpDescStatusEl.style.color = '#10b981'; }
      } else {
        serpDescBarEl.style.backgroundColor = '#ef4444';
        if (serpDescStatusEl) { serpDescStatusEl.textContent = 'Truncated (>160)'; serpDescStatusEl.style.color = '#ef4444'; }
      }
    }

    // Social Preview (Safe text and sanitized background image)
    const og = meta.openGraph || {};
    socialTitleEl.textContent = og['og:title'] || meta.title || 'Page Title';
    socialDescEl.textContent = og['og:description'] || meta.metaDescription || 'No description available.';

    const safeOgImg = safeImageUrl(og['og:image']);
    if (safeOgImg) {
      socialImgBox.style.backgroundImage = `url("${encodeURI(safeOgImg)}")`;
      socialImgBox.textContent = '';
    } else {
      socialImgBox.style.backgroundImage = 'none';
      socialImgBox.innerHTML = '<span class="no-img-text">No og:image specified</span>';
    }
  }

  // Header Button Actions
  btnReaudit.addEventListener('click', performAudit);

  btnFullReport.addEventListener('click', async () => {
    if (currentAuditResult) {
      await chrome.storage.local.set({ latestAudit: currentAuditResult });
    }
    await chrome.runtime.sendMessage({ action: 'OPEN_FULL_REPORT' });
  });

  // Export Buttons
  btnExportJson.addEventListener('click', () => {
    if (!currentAuditResult) return;
    const jsonStr = SEOExport.generateJsonReport(currentAuditResult);
    let host = 'audit';
    try { host = new URL(currentAuditResult.url).hostname; } catch {}
    SEOExport.downloadFile(jsonStr, `seo-audit-${host}-${Date.now()}.json`, 'application/json');
    showToast('JSON report downloaded!');
  });

  btnExportMd.addEventListener('click', async () => {
    if (!currentAuditResult) return;
    const mdStr = SEOExport.generateMarkdownChecklist(currentAuditResult);
    await copyToClipboard(mdStr, 'Markdown checklist copied to clipboard!');
  });

  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', () => {
      if (!currentAuditResult) return;
      const csvStr = SEOExport.generateCsvReport(currentAuditResult);
      let host = 'audit';
      try { host = new URL(currentAuditResult.url).hostname; } catch {}
      SEOExport.downloadFile(csvStr, `seo-audit-${host}-${Date.now()}.csv`, 'text/csv');
      showToast('CSV spreadsheet downloaded!');
    });
  }

  btnExportPdf.addEventListener('click', async () => {
    if (currentAuditResult) {
      await chrome.storage.local.set({ latestAudit: currentAuditResult, autoPrint: true });
    }
    await chrome.runtime.sendMessage({ action: 'OPEN_FULL_REPORT' });
  });

  // Initial trigger on popup load
  await performAudit();
});
