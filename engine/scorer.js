// engine/scorer.js
// SEO Lens - Composite 0-100 Health Scoring & Remediation Task Generator

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    const rules = require('./rules.js');
    module.exports = factory(rules);
  } else {
    root.SEOScorer = factory(root.SEORules || { CATEGORIES, SEVERITY, SEO_RULES });
  }
})(typeof self !== 'undefined' ? self : this, function (rulesModule) {
  const { CATEGORIES, SEVERITY, SEO_RULES } = rulesModule;

  function evaluatePage(pageData) {
    if (!pageData) {
      throw new Error('No page data provided for evaluation.');
    }

    const evaluationResults = [];
    const categoryDeductions = {
      [CATEGORIES.METADATA.id]: 0,
      [CATEGORIES.HEADINGS.id]: 0,
      [CATEGORIES.IMAGES.id]: 0,
      [CATEGORIES.LINKS.id]: 0,
      [CATEGORIES.STRUCTURED_DATA.id]: 0
    };

    let failedExecutionRulesCount = 0;
    const ruleExecutionErrors = [];

    // Run each rule against the page DOM data
    SEO_RULES.forEach(rule => {
      try {
        const result = rule.evaluate(pageData);
        if (!result) {
          // If a rule unexpectedly returned null/falsy, treat as not applicable rather than dropping silently
          evaluationResults.push({
            ruleId: rule.id,
            ruleTitle: rule.title,
            category: rule.category,
            type: rule.type || 'technical_seo',
            status: SEVERITY.NOT_APPLICABLE || 'not_applicable',
            message: 'Check not applicable for this page state.',
            directive: null,
            codeSnippet: null,
            impact: 0
          });
          return;
        }

        const evaluatedItem = {
          ruleId: rule.id,
          ruleTitle: rule.title,
          category: rule.category,
          type: rule.type || 'technical_seo',
          status: result.status,
          message: result.message || '',
          directive: result.directive || null,
          codeSnippet: result.codeSnippet || null,
          impact: typeof result.impact === 'number' ? result.impact : 0
        };

        evaluationResults.push(evaluatedItem);

        if (evaluatedItem.impact < 0) {
          categoryDeductions[rule.category] = (categoryDeductions[rule.category] || 0) + Math.abs(evaluatedItem.impact);
        }
      } catch (err) {
        failedExecutionRulesCount++;
        ruleExecutionErrors.push({ ruleId: rule.id, error: err.message });
        console.error(`Error evaluating rule ${rule.id}:`, err);

        // Record failed execution so check does not silently disappear
        evaluationResults.push({
          ruleId: rule.id,
          ruleTitle: rule.title,
          category: rule.category,
          type: rule.type || 'technical_seo',
          status: SEVERITY.WARNING,
          message: `Check execution error: ${err.message}`,
          directive: 'Verify page DOM structure. The rule encountered an unexpected DOM layout.',
          codeSnippet: null,
          impact: 0,
          failedExecution: true
        });
      }
    });

    // Compute Category Scores (strictly bounded 0 to 100)
    const categoryScores = {};
    let weightedCompositeScore = 0;

    Object.values(CATEGORIES).forEach(cat => {
      const deduction = categoryDeductions[cat.id] || 0;
      // Cap deduction at 100 to prevent negative category score
      const cappedScore = Math.max(0, Math.min(100, Math.round(100 - deduction)));
      categoryScores[cat.id] = {
        id: cat.id,
        name: cat.name,
        weight: cat.weight,
        score: cappedScore,
        deduction: Math.min(100, Math.round(deduction))
      };
      weightedCompositeScore += cappedScore * cat.weight;
    });

    // Calculate overall score (strictly 0 to 100)
    const overallScore = Math.max(0, Math.min(100, Math.round(weightedCompositeScore)));

    // Determine Letter Grade and Presentation Status
    let grade = 'F';
    let gradeLabel = 'Failing';
    let gradeColor = '#ef4444'; // Red

    if (overallScore >= 90) {
      grade = 'A';
      gradeLabel = 'Excellent';
      gradeColor = '#10b981'; // Emerald Green
    } else if (overallScore >= 80) {
      grade = 'B';
      gradeLabel = 'Good';
      gradeColor = '#3b82f6'; // Blue
    } else if (overallScore >= 70) {
      grade = 'C';
      gradeLabel = 'Needs Work';
      gradeColor = '#f59e0b'; // Amber
    } else if (overallScore >= 50) {
      grade = 'D';
      gradeLabel = 'Poor';
      gradeColor = '#f97316'; // Orange
    } else {
      grade = 'F';
      gradeLabel = 'Critical Issues';
      gradeColor = '#ef4444'; // Red
    }

    // Group issues by severity
    const criticalIssues = evaluationResults.filter(r => r.status === SEVERITY.CRITICAL);
    const warningIssues = evaluationResults.filter(r => r.status === SEVERITY.WARNING);
    const passedChecks = evaluationResults.filter(r => r.status === SEVERITY.PASSED);
    const infoChecks = evaluationResults.filter(r => r.status === SEVERITY.INFO || r.status === SEVERITY.NOT_APPLICABLE);

    // Build Step-by-Step Developer Remediation Directives
    const remediationTasks = [];

    // Critical tasks first (P0)
    criticalIssues.forEach((issue, idx) => {
      remediationTasks.push({
        id: `task-crit-${idx + 1}`,
        priority: 'P0 - Critical',
        severity: SEVERITY.CRITICAL,
        category: issue.category,
        type: issue.type,
        title: issue.ruleTitle,
        problem: issue.message,
        directive: issue.directive,
        codeSnippet: issue.codeSnippet,
        completed: false
      });
    });

    // Warning tasks next (P1)
    warningIssues.forEach((issue, idx) => {
      remediationTasks.push({
        id: `task-warn-${idx + 1}`,
        priority: 'P1 - Warning',
        severity: SEVERITY.WARNING,
        category: issue.category,
        type: issue.type,
        title: issue.ruleTitle,
        problem: issue.message,
        directive: issue.directive,
        codeSnippet: issue.codeSnippet,
        completed: false
      });
    });

    // Informational tasks (P2)
    infoChecks.filter(c => c.directive).forEach((issue, idx) => {
      remediationTasks.push({
        id: `task-info-${idx + 1}`,
        priority: 'P2 - Review',
        severity: SEVERITY.INFO,
        category: issue.category,
        type: issue.type,
        title: issue.ruleTitle,
        problem: issue.message,
        directive: issue.directive,
        codeSnippet: issue.codeSnippet,
        completed: false
      });
    });

    return {
      auditTimestamp: pageData.timestamp,
      url: pageData.url,
      overallScore,
      grade,
      gradeLabel,
      gradeColor,
      categoryScores,
      disclaimer: 'SEO Lens computes a heuristic technical health score based on Google guidelines. It is not an algorithmic ranking guarantee.',
      counts: {
        totalChecks: evaluationResults.length,
        critical: criticalIssues.length,
        warning: warningIssues.length,
        passed: passedChecks.length,
        info: infoChecks.length,
        tasksCount: remediationTasks.length,
        failedExecutionRulesCount
      },
      hasIncompleteAudit: failedExecutionRulesCount > 0,
      ruleExecutionErrors,
      criticalIssues,
      warningIssues,
      passedChecks,
      infoChecks,
      remediationTasks,
      rawData: pageData
    };
  }

  return {
    evaluatePage
  };
});
