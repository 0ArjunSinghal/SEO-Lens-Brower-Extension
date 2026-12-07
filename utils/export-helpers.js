// utils/export-helpers.js
// SEO Lens - Export Formatter for JSON, Markdown Checklist, CSV & Printable PDF (Secured)

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.SEOExport = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  /**
   * Sanitizes cell string to prevent CSV formula injection in spreadsheet software
   */
  function sanitizeCsvCell(value) {
    if (value === null || value === undefined) return '';
    let str = String(value);
    // If string begins with formula trigger characters (=, +, -, @, \t, \r), prepend with single quote
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    // Escape double quotes by doubling them
    return `"${str.replace(/"/g, '""')}"`;
  }

  /**
   * Generates a structured JSON audit export
   */
  function generateJsonReport(auditResult) {
    const cleanReport = {
      generator: 'SEO Lens - On-Page SEO Auditor & Remediation Toolkit',
      version: '1.0.2',
      disclaimer: 'SEO Lens provides a client-side heuristic technical audit based on Google Search Central guidelines. It is not an algorithmic ranking prediction.',
      timestamp: auditResult.auditTimestamp || new Date().toISOString(),
      url: auditResult.url,
      summary: {
        score: auditResult.overallScore,
        grade: auditResult.grade,
        status: auditResult.gradeLabel,
        totalChecks: auditResult.counts.totalChecks,
        criticalIssues: auditResult.counts.critical,
        warningIssues: auditResult.counts.warning,
        passedChecks: auditResult.counts.passed,
        infoChecks: auditResult.counts.info || 0
      },
      categoryScores: auditResult.categoryScores,
      developerRemediationTasks: auditResult.remediationTasks.map(task => ({
        id: task.id,
        priority: task.priority,
        severity: task.severity,
        category: task.category,
        type: task.type || 'technical_seo',
        title: task.title,
        problem: task.problem,
        directive: task.directive,
        codeSnippet: task.codeSnippet || null,
        status: 'pending'
      })),
      auditDetails: {
        critical: auditResult.criticalIssues,
        warnings: auditResult.warningIssues,
        passed: auditResult.passedChecks,
        info: auditResult.infoChecks || []
      },
      pageMetrics: {
        title: auditResult.rawData?.metadata?.title,
        titleLength: auditResult.rawData?.metadata?.titleLength,
        description: auditResult.rawData?.metadata?.metaDescription,
        descriptionLength: auditResult.rawData?.metadata?.descriptionLength,
        canonical: auditResult.rawData?.metadata?.canonical,
        resolvedCanonical: auditResult.rawData?.metadata?.resolvedCanonical,
        canonicalDetails: auditResult.rawData?.metadata?.canonicalDetails,
        robots: auditResult.rawData?.metadata?.robots?.raw,
        headings: {
          total: auditResult.rawData?.headings?.total,
          h1: auditResult.rawData?.headings?.h1,
          h2: auditResult.rawData?.headings?.h2,
          h3: auditResult.rawData?.headings?.h3,
          h4: auditResult.rawData?.headings?.h4
        },
        images: {
          total: auditResult.rawData?.images?.total,
          missingAlt: auditResult.rawData?.images?.missingAltCount,
          decorative: auditResult.rawData?.images?.decorativeCount,
          missingDimensions: auditResult.rawData?.images?.missingDimensionsCount
        },
        links: {
          total: auditResult.rawData?.links?.total,
          internal: auditResult.rawData?.links?.internalCount,
          subdomain: auditResult.rawData?.links?.subdomainCount,
          external: auditResult.rawData?.links?.externalCount,
          anchor: auditResult.rawData?.links?.anchorCount,
          nofollow: auditResult.rawData?.links?.nofollowCount,
          sponsored: auditResult.rawData?.links?.sponsoredCount,
          ugc: auditResult.rawData?.links?.ugcCount,
          genericAnchor: auditResult.rawData?.links?.genericAnchorCount,
          missingNoopener: auditResult.rawData?.links?.externalMissingNoopenerCount,
          insecureHttp: auditResult.rawData?.links?.insecureHttpCount
        },
        languageConsistency: auditResult.rawData?.languageConsistency,
        structuredData: {
          count: auditResult.rawData?.structuredData?.count,
          items: auditResult.rawData?.structuredData?.items
        },
        content: {
          wordCount: auditResult.rawData?.content?.wordCount,
          charCount: auditResult.rawData?.content?.charCount,
          paragraphCount: auditResult.rawData?.content?.paragraphCount,
          textToHtmlRatio: auditResult.rawData?.content?.textToHtmlRatio,
          readingTimeMinutes: auditResult.rawData?.content?.readingTimeMinutes
        }
      }
    };

    return JSON.stringify(cleanReport, null, 2);
  }

  /**
   * Generates a GitHub / Jira ready Markdown Task Checklist
   */
  function generateMarkdownChecklist(auditResult) {
    const dateStr = new Date(auditResult.auditTimestamp || Date.now()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    let md = `# SEO Audit Remediation Checklist\n\n`;
    md += `**Target URL:** \`${auditResult.url}\`  \n`;
    md += `**Audit Date:** ${dateStr}  \n`;
    md += `**SEO Health Score:** **${auditResult.overallScore}/100** (Grade: **${auditResult.grade}** - ${auditResult.gradeLabel})  \n\n`;

    md += `### Executive Summary\n`;
    md += `- 🔴 **Critical Roadblocks:** ${auditResult.counts.critical}\n`;
    md += `- 🟡 **Warnings & Improvements:** ${auditResult.counts.warning}\n`;
    md += `- 🟢 **Passed Checks:** ${auditResult.counts.passed}\n\n`;

    md += `### Category Breakdown\n`;
    Object.values(auditResult.categoryScores).forEach(cat => {
      const emoji = cat.score >= 90 ? '🟢' : (cat.score >= 70 ? '🟡' : '🔴');
      md += `- ${emoji} **${cat.name}:** ${cat.score}/100\n`;
    });
    md += `\n---\n\n`;

    md += `## 📋 Actionable Developer Directives\n\n`;

    if (auditResult.remediationTasks.length === 0) {
      md += `*🎉 No SEO issues found! Everything is adhering to search engine guidelines.*\n\n`;
    } else {
      // Group by priority
      const criticalTasks = auditResult.remediationTasks.filter(t => t.severity === 'critical');
      const warningTasks = auditResult.remediationTasks.filter(t => t.severity === 'warning');
      const infoTasks = auditResult.remediationTasks.filter(t => t.severity === 'info');

      if (criticalTasks.length > 0) {
        md += `### 🔴 Critical Directives (Priority P0)\n`;
        md += `*Address these first to eliminate ranking penalties and indexation blockers.*\n\n`;
        criticalTasks.forEach(task => {
          md += `- [ ] **${task.title}**  \n`;
          md += `  **Issue:** ${task.problem}  \n`;
          if (task.directive) {
            md += `  **Fix:** ${task.directive}  \n`;
          }
          if (task.codeSnippet) {
            md += `  \`\`\`html\n  ${task.codeSnippet.replace(/\n/g, '\n  ')}\n  \`\`\`\n`;
          }
          md += `\n`;
        });
      }

      if (warningTasks.length > 0) {
        md += `### 🟡 Optimization Tasks (Priority P1)\n`;
        md += `*Recommended fixes to maximize search visibility, click-through rates, and user experience.*\n\n`;
        warningTasks.forEach(task => {
          md += `- [ ] **${task.title}**  \n`;
          md += `  **Issue:** ${task.problem}  \n`;
          if (task.directive) {
            md += `  **Fix:** ${task.directive}  \n`;
          }
          if (task.codeSnippet) {
            md += `  \`\`\`html\n  ${task.codeSnippet.replace(/\n/g, '\n  ')}\n  \`\`\`\n`;
          }
          md += `\n`;
        });
      }

      if (infoTasks.length > 0) {
        md += `### ℹ️ Informational / Review Items (Priority P2)\n`;
        infoTasks.forEach(task => {
          md += `- [ ] **${task.title}**  \n`;
          md += `  **Observation:** ${task.problem}  \n`;
          if (task.directive) {
            md += `  **Guidance:** ${task.directive}  \n`;
          }
          md += `\n`;
        });
      }
    }

    md += `\n---\n`;
    md += `*Generated automatically by SEO Lens Chrome Extension. Note: Evaluates client-side DOM structure against Google search guidelines; not a Google ranking guarantee.*`;

    return md;
  }

  /**
   * Generates a downloadable CSV spreadsheet of all audit findings (Protected against CSV injection)
   */
  function generateCsvReport(auditResult) {
    const rows = [
      ['ID', 'Priority', 'Severity', 'Category', 'Rule Title', 'Problem Description', 'Developer Directive', 'Code Fix Snippet']
    ];

    auditResult.remediationTasks.forEach(task => {
      rows.push([
        task.id || '',
        task.priority || '',
        task.severity || '',
        task.category || '',
        task.title || '',
        task.problem || '',
        task.directive || '',
        task.codeSnippet ? task.codeSnippet.replace(/\r?\n/g, ' ') : ''
      ]);
    });

    (auditResult.passedChecks || []).forEach((pass, idx) => {
      rows.push([
        `pass-${idx + 1}`,
        'P3 - Passed',
        'passed',
        pass.category || '',
        pass.ruleTitle || '',
        pass.message || '',
        'Conforms to Google Search Central guidelines',
        ''
      ]);
    });

    return rows.map(r => r.map(cell => sanitizeCsvCell(cell)).join(',')).join('\r\n');
  }

  /**
   * Triggers a browser download of text data
   */
  function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return {
    generateJsonReport,
    generateMarkdownChecklist,
    generateCsvReport,
    downloadFile
  };
});
