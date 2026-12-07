// engine/rules.js
// SEO Lens - Comprehensive SEO Guidelines, Evaluation Rules & Remediation Directives

const CATEGORIES = {
  METADATA: { id: 'metadata', name: 'Metadata & Indexability', weight: 0.30 },
  HEADINGS: { id: 'headings', name: 'Content & Headings', weight: 0.25 },
  IMAGES: { id: 'images', name: 'Images & Media', weight: 0.15 },
  LINKS: { id: 'links', name: 'Links & Navigation', weight: 0.15 },
  STRUCTURED_DATA: { id: 'structured_data', name: 'Structured Data & Social', weight: 0.15 }
};

const SEVERITY = {
  CRITICAL: 'critical',
  WARNING: 'warning',
  PASSED: 'passed',
  INFO: 'info',
  NOT_APPLICABLE: 'not_applicable'
};

const RULE_TYPES = {
  TECHNICAL_SEO: 'technical_seo',
  CONTENT: 'content',
  SOCIAL: 'social',
  SECURITY: 'security'
};

/**
 * Generates copyable HTML snippet for missing meta tags
 */
function createSnippet(type, data = {}) {
  switch (type) {
    case 'meta_title':
      return `<title>${data.suggested || 'Descriptive Page Title — Brand Name'}</title>`;
    case 'meta_description':
      return `<meta name="description" content="${data.suggested || 'Comprehensive summary of the page content between 120 and 160 characters to maximize click-through rate.'}">`;
    case 'canonical':
      return `<link rel="canonical" href="${data.url || 'https://example.com/current-page'}">`;
    case 'viewport':
      return `<meta name="viewport" content="width=device-width, initial-scale=1">`;
    case 'html_lang':
      return `<html lang="${data.lang || 'en'}">`;
    case 'hreflang':
      return `<link rel="alternate" hreflang="en" href="https://example.com/en/">\n<link rel="alternate" hreflang="es" href="https://example.com/es/">\n<link rel="alternate" hreflang="x-default" href="https://example.com/">`;
    case 'open_graph':
      return `<meta property="og:title" content="${data.title || 'Page Title'}">\n<meta property="og:description" content="${data.description || 'Description of the page content'}">\n<meta property="og:image" content="${data.image || 'https://example.com/og-image.jpg'}">\n<meta property="og:url" content="${data.url || 'https://example.com/current-page'}">\n<meta property="og:type" content="website">`;
    case 'twitter_card':
      return `<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${data.title || 'Page Title'}">\n<meta name="twitter:description" content="${data.description || 'Description of the page content'}">\n<meta name="twitter:image" content="${data.image || 'https://example.com/twitter-image.jpg'}">`;
    case 'json_ld':
      return `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "${data.title || 'Page Title'}",\n  "description": "${data.description || 'Page description'}",\n  "url": "${data.url || 'https://example.com'}"\n}\n</script>`;
    case 'image_alt':
      return `<img src="${data.src || 'image.jpg'}" alt="${data.suggestedAlt || 'Descriptive description of the visual asset'}" width="${data.w || '800'}" height="${data.h || '600'}" loading="lazy">`;
    case 'link_rel':
      return `<a href="${data.href || 'https://example.com'}" target="_blank" rel="noopener noreferrer">${data.text || 'Descriptive anchor text'}</a>`;
    default:
      return '';
  }
}

/**
 * Definitive SEO evaluation rules array
 */
const SEO_RULES = [
  // ================= METADATA & INDEXABILITY (30%) =================
  {
    id: 'meta_title_present',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Page Title Element',
    evaluate(data) {
      const title = data.metadata ? data.metadata.title : '';
      if (!title || title.trim().length === 0) {
        return {
          status: SEVERITY.CRITICAL,
          message: 'The page is missing a <title> tag. Search engines cannot index or display this page effectively without a title.',
          directive: 'Insert a unique, descriptive <title> tag inside the <head> section of your HTML.',
          codeSnippet: createSnippet('meta_title', { suggested: 'Page Title — Brand Name' }),
          impact: -25
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `<title> tag is present: "${title.length > 50 ? title.slice(0, 50) + '...' : title}"`,
        impact: 0
      };
    }
  },
  {
    id: 'meta_title_length',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Title Tag Length',
    evaluate(data) {
      const title = data.metadata ? (data.metadata.title || '') : '';
      if (!title || title.trim().length === 0) {
        return {
          status: SEVERITY.NOT_APPLICABLE,
          message: 'Not applicable: Page has no <title> tag (flagged under Page Title Element).',
          impact: 0
        };
      }

      const len = title.length;
      if (len < 30) {
        const diff = 50 - len;
        return {
          status: SEVERITY.WARNING,
          message: `Title is short (${len} characters). Recommended: 50–60 characters (~580px desktop pixel limit).`,
          directive: `Expand the title by approximately ${diff} characters to include primary target keywords and branding. Target: 50–60 characters. Note: Google truncates titles based on pixel width (~580px), not strict character count.`,
          codeSnippet: `<title>${title} | Primary Keyword - Brand</title>`,
          impact: -8
        };
      }
      if (len > 60) {
        const excess = len - 60;
        return {
          status: SEVERITY.WARNING,
          message: `Title is long (${len} characters). Content beyond ~60 characters (~580px) risks truncation on Google SERPs.`,
          directive: `Trim approximately ${excess} character${excess > 1 ? 's' : ''} to keep within 50–60 characters. Place primary keywords at the front. Note: Google measures pixel width (~580px) rather than exact character count.`,
          codeSnippet: `<title>${title.slice(0, 57)}...</title>`,
          impact: -8
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `Title length is optimal (${len} characters, within 50–60 characters / ~580px width recommendation).`,
        impact: 0
      };
    }
  },
  {
    id: 'meta_desc_present',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Meta Description Tag',
    evaluate(data) {
      const desc = data.metadata ? data.metadata.metaDescription : null;
      if (desc === null || desc === undefined) {
        return {
          status: SEVERITY.CRITICAL,
          message: 'Missing <meta name="description"> tag. Search engines may generate unpredictable snippets from page text in search results.',
          directive: 'Add a compelling meta description tag to the <head> summarizing this page in 120–160 characters to boost search click-through rates (CTR).',
          codeSnippet: createSnippet('meta_description', {}),
          impact: -20
        };
      }
      if (desc.trim() === '') {
        return {
          status: SEVERITY.CRITICAL,
          message: 'The meta description tag is empty.',
          directive: 'Populate the meta description content attribute with an engaging 120–160 character summary.',
          codeSnippet: createSnippet('meta_description', {}),
          impact: -20
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'Meta description tag is present.',
        impact: 0
      };
    }
  },
  {
    id: 'meta_desc_length',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Meta Description Length',
    evaluate(data) {
      const desc = data.metadata ? data.metadata.metaDescription : null;
      if (!desc || desc.trim().length === 0) {
        return {
          status: SEVERITY.NOT_APPLICABLE,
          message: 'Not applicable: Meta description is missing or empty (flagged under Meta Description Tag).',
          impact: 0
        };
      }

      const len = desc.length;
      if (len < 100) {
        const diff = 140 - len;
        return {
          status: SEVERITY.WARNING,
          message: `Meta description is short (${len} characters). Search engines recommend 120–160 characters (~960px) to maximize SERP snippet engagement.`,
          directive: `Expand the description by ~${diff} characters to provide searchers with a clear summary and call to action. Note: actual snippet display depends on pixel width (~960px).`,
          codeSnippet: `<meta name="description" content="${desc} Discover more about our features, benefits, and how to get started today.">`,
          impact: -6
        };
      }
      if (len > 160) {
        const excess = len - 160;
        return {
          status: SEVERITY.WARNING,
          message: `Meta description is long (${len} characters). Content past ~160 characters (~960px) risks being truncated with an ellipsis.`,
          directive: `Trim ${excess} character${excess > 1 ? 's' : ''} to keep the meta description between 120–160 characters.`,
          codeSnippet: `<meta name="description" content="${desc.slice(0, 155)}...">`,
          impact: -6
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `Meta description length is optimal (${len} characters, recommended 120–160 chars / ~960px).`,
        impact: 0
      };
    }
  },
  {
    id: 'meta_robots_noindex',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Robots Indexability Directive',
    evaluate(data) {
      const robots = data.metadata ? data.metadata.robots : null;
      if (!robots) {
        return {
          status: SEVERITY.PASSED,
          message: 'No restrictive robots directives found; search engine indexing allowed by default.',
          impact: 0
        };
      }

      if (robots.noindex) {
        return {
          status: SEVERITY.CRITICAL,
          message: 'Page has a "noindex" directive active in robots meta tag! Search engines are explicitly instructed NOT to index this page in search results.',
          directive: 'If this is a public production page, remove "noindex" from <meta name="robots"> immediately to allow search engine indexing.',
          codeSnippet: `<meta name="robots" content="index, follow">`,
          impact: -30
        };
      }
      if (robots.nofollow) {
        return {
          status: SEVERITY.WARNING,
          message: 'Page has a "nofollow" directive in robots meta tag. Search engine bots will not follow links originating from this page.',
          directive: 'Change robots content to "index, follow" unless you deliberately intend to withhold crawl equity across all outbound links.',
          codeSnippet: `<meta name="robots" content="index, follow">`,
          impact: -10
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'Robots directives permit search engine indexing and link following. (Note: Client-side DOM check only; server HTTP headers and robots.txt are not inspected).',
        impact: 0
      };
    }
  },
  {
    id: 'meta_canonical',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Canonical URL Validation',
    evaluate(data) {
      const canonDetails = (data.metadata && data.metadata.canonicalDetails) ? data.metadata.canonicalDetails : null;
      const canonical = data.metadata ? (data.metadata.canonical || data.metadata.resolvedCanonical) : null;

      // 1. Missing canonical tag
      if (!canonical || (canonDetails && canonDetails.isMissing)) {
        return {
          status: SEVERITY.WARNING,
          message: 'Missing <link rel="canonical"> tag. Canonical tags prevent duplicate content issues caused by query parameters, session IDs, or alternate protocols.',
          directive: 'Add a self-referential canonical link tag inside the <head> pointing to the authoritative URL for this page.',
          codeSnippet: createSnippet('canonical', { url: data.url }),
          impact: -8
        };
      }

      // 2. Multiple canonical tags detected
      if (canonDetails && canonDetails.hasMultiple) {
        return {
          status: SEVERITY.CRITICAL,
          message: `Detected ${canonDetails.count} conflicting canonical tags. Google completely ignores canonicalization when multiple conflicting tags are present.`,
          directive: 'Ensure exactly one <link rel="canonical"> tag exists in the <head>. Remove duplicate or conflicting canonical links.',
          codeSnippet: `<link rel="canonical" href="${canonDetails.allHrefs[0] || data.url}">`,
          impact: -15
        };
      }

      // 3. Malformed canonical URL
      if (canonDetails && canonDetails.isMalformed) {
        return {
          status: SEVERITY.CRITICAL,
          message: `Canonical link URL is malformed ("${canonDetails.raw}"). It cannot be parsed as a valid URL.`,
          directive: 'Update the canonical href attribute to a valid, fully qualified absolute URL (e.g. https://example.com/page).',
          codeSnippet: createSnippet('canonical', { url: data.url }),
          impact: -12
        };
      }

      // 4. Non-HTTP/HTTPS protocol (e.g. javascript:, ftp:, file:)
      if (canonDetails && canonDetails.isNonHttp) {
        return {
          status: SEVERITY.CRITICAL,
          message: `Canonical link uses an invalid non-HTTP protocol ("${canonDetails.raw}"). Search engines only accept http: or https: canonicals.`,
          directive: 'Specify a fully qualified HTTPS URL in your canonical tag.',
          codeSnippet: createSnippet('canonical', { url: data.url }),
          impact: -12
        };
      }

      // 5. Fragment in canonical URL
      if (canonDetails && canonDetails.hasFragment) {
        return {
          status: SEVERITY.WARNING,
          message: `Canonical URL contains a fragment identifier ("#..."). Search engines ignore fragments in canonical URLs.`,
          directive: 'Remove hash fragments from the canonical href.',
          codeSnippet: `<link rel="canonical" href="${(canonDetails.raw || '').split('#')[0]}">`,
          impact: -4
        };
      }

      // 6. Cross-domain canonical (Review flag, NOT automatically an error!)
      if (canonDetails && canonDetails.isCrossDomain) {
        return {
          status: SEVERITY.INFO,
          message: `Cross-domain canonical detected pointing to: ${canonDetails.targetDomain}. This tells search engines that another domain is the authoritative master.`,
          directive: `Verify that cross-domain authority delegation to "${canonDetails.targetDomain}" is intentional (e.g. article syndication or brand consolidation). If this page should rank on its own domain, change to a self-referential canonical.`,
          codeSnippet: `<link rel="canonical" href="${data.url}">`,
          impact: 0
        };
      }

      // 7. Relative URL check
      if (canonDetails && canonDetails.raw && !canonDetails.raw.startsWith('http://') && !canonDetails.raw.startsWith('https://')) {
        return {
          status: SEVERITY.WARNING,
          message: `Canonical link uses a relative path ("${canonDetails.raw}"). Google strongly recommends fully qualified absolute URLs.`,
          directive: 'Update the canonical href to an absolute URL including protocol and domain.',
          codeSnippet: `<link rel="canonical" href="${canonDetails.resolved || data.url}">`,
          impact: -4
        };
      }

      // 8. Self-referential or internal canonical
      const isSelf = canonDetails ? canonDetails.isSelfReferential : (canonical === data.url);
      if (isSelf) {
        return {
          status: SEVERITY.PASSED,
          message: `Valid self-referential canonical tag detected: ${canonical}`,
          impact: 0
        };
      }

      return {
        status: SEVERITY.PASSED,
        message: `Canonical tag declared pointing to alternate URL: ${canonical}`,
        impact: 0
      };
    }
  },
  {
    id: 'meta_viewport',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Mobile Viewport Configuration',
    evaluate(data) {
      const viewport = data.metadata ? data.metadata.viewport : null;
      if (!viewport) {
        return {
          status: SEVERITY.CRITICAL,
          message: 'Missing <meta name="viewport"> tag. Google uses mobile-first indexing; pages without a viewport meta tag will fail mobile-friendliness tests.',
          directive: 'Add the standard responsive viewport meta tag to your document <head>.',
          codeSnippet: createSnippet('viewport'),
          impact: -20
        };
      }
      if (!viewport.includes('width=device-width')) {
        return {
          status: SEVERITY.WARNING,
          message: 'Viewport tag is missing "width=device-width", which can cause mobile rendering issues.',
          directive: 'Update your viewport tag to set "width=device-width, initial-scale=1".',
          codeSnippet: createSnippet('viewport'),
          impact: -10
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'Mobile viewport tag is properly configured for responsive mobile-first indexing.',
        impact: 0
      };
    }
  },
  {
    id: 'language_consistency_check',
    category: CATEGORIES.METADATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Language Consistency & BCP 47 Verification',
    evaluate(data) {
      const langInfo = data.languageConsistency;
      const htmlLang = langInfo ? langInfo.htmlLang : (data.htmlLang || null);

      // 1. Missing html lang attribute
      if (!htmlLang) {
        return {
          status: SEVERITY.WARNING,
          message: 'The <html> element does not specify a "lang" attribute (e.g. <html lang="en">). Screen readers and international search crawlers rely on this signal.',
          directive: 'Add a valid BCP 47 language code to the root <html> element (e.g. <html lang="en"> or <html lang="es">).',
          codeSnippet: `<html lang="en">`,
          impact: -6
        };
      }

      // 2. Invalid BCP 47 syntax
      if (langInfo && !langInfo.isHtmlLangValidBcp47) {
        return {
          status: SEVERITY.WARNING,
          message: `The declared lang="${htmlLang}" is not a valid BCP 47 language tag or is a placeholder value.`,
          directive: 'Use standard 2-letter ISO 639-1 language codes, optionally with a regional subtag (e.g. "en", "en-US", "es-ES", "hi-IN", "fr-FR").',
          codeSnippet: `<html lang="en">`,
          impact: -6
        };
      }

      // 3. Contradiction between <html lang> and <meta http-equiv="Content-Language">
      if (langInfo && langInfo.isMetaContradiction) {
        return {
          status: SEVERITY.WARNING,
          message: `Conflicting language declarations: <html lang="${htmlLang}"> contradicts <meta http-equiv="Content-Language" content="${langInfo.contentLanguageHeader}">.`,
          directive: `Synchronize the language declaration. Set <meta http-equiv="Content-Language" content="${htmlLang}"> or remove the meta tag in favor of <html lang="${htmlLang}">.`,
          codeSnippet: `<html lang="${htmlLang}">`,
          impact: -4
        };
      }

      // 4. Content vs Language Mismatch (e.g. declared "en" but text is CJK, Cyrillic, or Spanish vocabulary)
      if (langInfo && langInfo.hasLanguageMismatch) {
        return {
          status: SEVERITY.WARNING,
          message: `Language mismatch detected: ${langInfo.mismatchReason}`,
          directive: `Ensure the declared <html lang="${htmlLang}"> accurately reflects the primary written language of the page content. Incorrect language declarations hurt international SEO and accessibility.`,
          codeSnippet: `<html lang="${langInfo.detectedProfile?.detectedLang || 'en'}">`,
          impact: -8
        };
      }

      // 5. Hreflang Tags Check (if site implements multilingual alternates)
      const hreflang = langInfo ? langInfo.hreflangTags : null;
      if (hreflang && hreflang.count > 0) {
        const invalidHreflangs = hreflang.items.filter(h => !h.isValidCode);
        if (invalidHreflangs.length > 0) {
          return {
            status: SEVERITY.WARNING,
            message: `Found ${invalidHreflangs.length} hreflang tag${invalidHreflangs.length > 1 ? 's' : ''} with invalid language codes (e.g. "${invalidHreflangs[0].hreflang}").`,
            directive: 'Ensure all hreflang tags use valid BCP 47 format (e.g. "en-us", "es-es") or "x-default".',
            codeSnippet: createSnippet('hreflang'),
            impact: -6
          };
        }
        if (!hreflang.hasXDefault) {
          return {
            status: SEVERITY.INFO,
            message: `Hreflang alternates detected (${hreflang.count} languages), but missing an "x-default" fallback for unmatched geographic regions.`,
            directive: 'Add an <link rel="alternate" hreflang="x-default" href="..."> link pointing to the global landing page or language selector.',
            codeSnippet: `<link rel="alternate" hreflang="x-default" href="${data.url}">`,
            impact: 0
          };
        }
      }

      return {
        status: SEVERITY.PASSED,
        message: `Language consistently declared: lang="${htmlLang}" (Valid BCP 47 format matching page content).`,
        impact: 0
      };
    }
  },

  // ================= CONTENT & HEADINGS (25%) =================
  {
    id: 'headings_h1_presence',
    category: CATEGORIES.HEADINGS.id,
    type: RULE_TYPES.CONTENT,
    title: 'Primary <h1> Heading',
    evaluate(data) {
      const h1Count = data.headings ? (data.headings.h1 || 0) : 0;
      if (h1Count === 0) {
        return {
          status: SEVERITY.CRITICAL,
          message: 'No <h1> heading was found on the page. The <h1> is an essential on-page topical signal for search bots and users.',
          directive: 'Add exactly one <h1> element near the top of the main content area summarizing the core topic or page proposition.',
          codeSnippet: `<h1>Primary Keyword-Focused Page Heading</h1>`,
          impact: -25
        };
      }
      if (h1Count > 1) {
        return {
          status: SEVERITY.WARNING,
          message: `Found ${h1Count} <h1> headings on the page. While HTML5 permits multiple H1s, standard SEO best practice recommends a single primary <h1> per page.`,
          directive: `Designate one primary title as <h1> and convert subordinate section headings to <h2> tags to establish a clear hierarchy.`,
          codeSnippet: `<!-- Keep primary title as H1 -->\n<h1>Main Page Topic</h1>\n\n<!-- Convert secondary titles to H2 -->\n<h2>Section Subtitle</h2>`,
          impact: -8
        };
      }
      const firstH1 = (data.headings && data.headings.items) ? data.headings.items.find(h => h.tag === 'h1') : null;
      if (firstH1 && firstH1.isEmpty) {
        return {
          status: SEVERITY.CRITICAL,
          message: 'The <h1> element is empty with no textual content.',
          directive: 'Add clear, descriptive text to your <h1> element.',
          codeSnippet: `<h1>Primary Keyword Page Heading</h1>`,
          impact: -20
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `Exactly one <h1> tag is present: "${firstH1 ? (firstH1.text.length > 50 ? firstH1.text.slice(0, 50) + '...' : firstH1.text) : 'H1 Tag'}"`,
        impact: 0
      };
    }
  },
  {
    id: 'headings_hierarchy_structure',
    category: CATEGORIES.HEADINGS.id,
    type: RULE_TYPES.CONTENT,
    title: 'Heading Hierarchy Sequence',
    evaluate(data) {
      const totalHeadings = data.headings ? (data.headings.total || 0) : 0;
      if (totalHeadings === 0) {
        return {
          status: SEVERITY.WARNING,
          message: 'No heading elements (H1–H6) were found on this page.',
          directive: 'Structure your page content using semantic headings (H1 for title, H2 for major sections, H3 for sub-points).',
          codeSnippet: `<h1>Main Title</h1>\n<h2>Section Overview</h2>\n<h3>Sub-topic Details</h3>`,
          impact: -12
        };
      }

      const jumpIssues = (data.headings && data.headings.issues) ? data.headings.issues.filter(issue => issue.type === 'level_jump') : [];
      if (jumpIssues.length > 0) {
        const firstJump = jumpIssues[0];
        return {
          status: SEVERITY.WARNING,
          message: `Found ${jumpIssues.length} skipped heading hierarchy level${jumpIssues.length > 1 ? 's' : ''} (e.g. ${firstJump.message}).`,
          directive: `Fix heading order: change ${firstJump.toTag.toUpperCase()} to H${firstJump.fromLevel + 1} so that headings nest incrementally (H1 → H2 → H3) without skipping levels.`,
          codeSnippet: `<h${firstJump.fromLevel + 1}>${firstJump.text || 'Section Heading'}</h${firstJump.fromLevel + 1}>`,
          impact: -8
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `Heading hierarchy is logically ordered across all ${totalHeadings} headings.`,
        impact: 0
      };
    }
  },
  {
    id: 'headings_empty_elements',
    category: CATEGORIES.HEADINGS.id,
    type: RULE_TYPES.CONTENT,
    title: 'Empty Heading Elements',
    evaluate(data) {
      const emptyHeadings = (data.headings && data.headings.items) ? data.headings.items.filter(h => h.isEmpty) : [];
      if (emptyHeadings.length > 0) {
        return {
          status: SEVERITY.WARNING,
          message: `Detected ${emptyHeadings.length} empty heading tag${emptyHeadings.length > 1 ? 's' : ''} (${emptyHeadings.map(h => `<${h.tag}>`).join(', ')}).`,
          directive: 'Remove empty heading tags from your template or populate them with meaningful text. Empty headings confuse screen readers and search crawlers.',
          codeSnippet: `<!-- Remove empty tags or add text -->\n<h2>Descriptive Heading Content</h2>`,
          impact: -5
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'No empty heading tags detected.',
        impact: 0
      };
    }
  },
  {
    id: 'content_depth_length',
    category: CATEGORIES.HEADINGS.id,
    type: RULE_TYPES.CONTENT,
    title: 'Content Depth & Text-to-HTML Ratio',
    evaluate(data) {
      const words = data.content ? (data.content.wordCount || 0) : 0;
      const ratio = data.content ? (data.content.textToHtmlRatio || 0) : 0;
      const paragraphs = data.content ? (data.content.paragraphCount || 0) : 0;

      if (words < 150) {
        return {
          status: SEVERITY.WARNING,
          message: `Low content volume detected (${words} words counted, text-to-HTML ratio: ${ratio}%). Pages with thin content struggle to rank for competitive queries.`,
          directive: 'Expand body copy to thoroughly satisfy the visitor intent for this topic. Aim for at least 300–600 words of meaningful content.',
          impact: -10
        };
      }

      if (ratio < 4.0 && words < 400) {
        return {
          status: SEVERITY.WARNING,
          message: `Low Text-to-HTML ratio (${ratio}%). The page is heavily bloated with template markup, scripts, or styles relative to visible content words (${words} words).`,
          directive: 'Streamline inline styles and redundant container markup to improve the text-to-code ratio and accelerate crawler parsing.',
          impact: -5
        };
      }

      return {
        status: SEVERITY.PASSED,
        message: `Healthy content depth detected (${words} words across ${paragraphs} paragraphs, Text-to-HTML ratio: ${ratio}%, ~${data.content?.readingTimeMinutes || 1} min read).`,
        impact: 0
      };
    }
  },

  // ================= IMAGES & MEDIA (15%) =================
  {
    id: 'images_alt_attributes',
    category: CATEGORIES.IMAGES.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Image Alt Attributes',
    evaluate(data) {
      const total = data.images ? (data.images.total || 0) : 0;
      if (total === 0) {
        return {
          status: SEVERITY.PASSED,
          message: 'No images detected on this page.',
          impact: 0
        };
      }
      const missingAlt = data.images.missingAltCount || 0;
      if (missingAlt > 0) {
        const ratio = missingAlt / total;
        const severity = (ratio > 0.4 || missingAlt >= 5) ? SEVERITY.CRITICAL : SEVERITY.WARNING;
        const firstFailing = (data.images.items || []).find(img => img.missingAlt);
        return {
          status: severity,
          message: `${missingAlt} of ${total} image${total > 1 ? 's' : ''} (${Math.round(ratio * 100)}%) are missing an "alt" attribute.`,
          directive: `Add descriptive alt attributes to all content images for accessibility and image search indexing. If an image is purely decorative, explicitly set alt="".`,
          codeSnippet: createSnippet('image_alt', { src: firstFailing ? firstFailing.src : 'logo.png', suggestedAlt: 'Descriptive subject keywords' }),
          impact: severity === SEVERITY.CRITICAL ? -15 : -8
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `All ${total} images have an alt attribute declared (${data.images.withAltCount || 0} informative, ${data.images.decorativeCount || 0} decorative alt="").`,
        impact: 0
      };
    }
  },
  {
    id: 'images_dimension_attributes',
    category: CATEGORIES.IMAGES.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Image Dimensions (CLS Prevention)',
    evaluate(data) {
      const total = data.images ? (data.images.total || 0) : 0;
      if (total === 0) {
        return {
          status: SEVERITY.PASSED,
          message: 'No images on page to evaluate for dimensions.',
          impact: 0
        };
      }

      const missingDim = data.images.missingDimensionsCount || 0;
      if (missingDim > 0) {
        return {
          status: SEVERITY.WARNING,
          message: `${missingDim} of ${total} image${total > 1 ? 's' : ''} lack explicit "width" and "height" attributes or CSS aspect-ratio. This can cause Cumulative Layout Shift (CLS).`,
          directive: 'Specify explicit width and height attributes on <img> tags (or declare CSS aspect-ratio) so the browser can reserve layout space before the image finishes downloading.',
          codeSnippet: `<img src="hero.jpg" alt="Hero banner" width="1200" height="630" loading="lazy">`,
          impact: -6
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'All images specify explicit dimensions, CSS aspect-ratio, or vector geometry to prevent Cumulative Layout Shift (CLS).',
        impact: 0
      };
    }
  },

  // ================= LINKS & NAVIGATION (15%) =================
  {
    id: 'links_classification_architecture',
    category: CATEGORIES.LINKS.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Link Structure & Equity Distribution',
    evaluate(data) {
      const links = data.links;
      if (!links || links.total === 0) {
        return {
          status: SEVERITY.WARNING,
          message: 'No links detected on this page. Internal linking is critical for crawl equity distribution and user navigation.',
          directive: 'Add contextual internal links connecting this page to related category hubs and authoritative site content.',
          impact: -8
        };
      }

      // Check placeholder links (href="#" or href="javascript:void(0)")
      if (links.placeholderCount > 5 && (links.placeholderCount / links.total > 0.25)) {
        return {
          status: SEVERITY.WARNING,
          message: `High volume of empty or placeholder links detected (${links.placeholderCount} links using href="#" or javascript:). Search bots cannot follow unlinked scripts.`,
          directive: 'Convert placeholder action links into semantic <button> elements or update their href attributes to point to indexable destination URLs.',
          codeSnippet: `<!-- Use button for actions -->\n<button type="button" class="btn">Action</button>\n\n<!-- Use anchor for navigation -->\n<a href="/destination">Destination Page</a>`,
          impact: -8
        };
      }

      // Check for zero internal links on multi-link pages
      if (links.internalCount === 0 && links.subdomainCount === 0 && links.total > 3) {
        return {
          status: SEVERITY.WARNING,
          message: `Zero internal links detected among ${links.total} total links. A healthy on-page architecture balances internal content discovery with outbound links.`,
          directive: 'Include internal links to assist search engine crawlers in discovering related articles and structural category pages.',
          codeSnippet: `<a href="/services">Explore our services</a>`,
          impact: -6
        };
      }

      return {
        status: SEVERITY.PASSED,
        message: `Well-structured link profile: ${links.internalCount} internal, ${links.subdomainCount || 0} subdomain, and ${links.externalCount} external links (${links.dofollowCount || 0} dofollow, ${links.nofollowCount || 0} nofollow).`,
        impact: 0
      };
    }
  },
  {
    id: 'links_generic_anchor_text',
    category: CATEGORIES.LINKS.id,
    type: RULE_TYPES.CONTENT,
    title: 'Descriptive Anchor Text',
    evaluate(data) {
      const genericCount = data.links ? (data.links.genericAnchorCount || 0) : 0;
      const totalLinks = data.links ? (data.links.total || 0) : 0;
      if (totalLinks === 0) {
        return {
          status: SEVERITY.PASSED,
          message: 'No links detected on page.',
          impact: 0
        };
      }

      if (genericCount > 0) {
        const firstGeneric = (data.links.items || []).find(l => l.isGeneric);
        return {
          status: SEVERITY.WARNING,
          message: `Found ${genericCount} link${genericCount > 1 ? 's' : ''} using non-descriptive or generic anchor text (such as "click here", "read more", "link", or empty text).`,
          directive: `Replace generic link text "${firstGeneric ? firstGeneric.text : 'click here'}" with contextual phrases describing the destination. Descriptive anchor text helps search engines understand linked content.`,
          codeSnippet: `<a href="/guide">Read our comprehensive SEO Audit Guide</a>`,
          impact: -8
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: `Anchor text is descriptive across all ${totalLinks} audited links.`,
        impact: 0
      };
    }
  },
  {
    id: 'links_external_security',
    category: CATEGORIES.LINKS.id,
    type: RULE_TYPES.SECURITY,
    title: 'External Link Security (rel="noopener")',
    evaluate(data) {
      const insecureExt = data.links ? (data.links.externalMissingNoopenerCount || 0) : 0;
      if (insecureExt > 0) {
        return {
          status: SEVERITY.WARNING,
          message: `${insecureExt} external link${insecureExt > 1 ? 's' : ''} with target="_blank" are missing rel="noopener" or rel="noreferrer". (Security recommendation).`,
          directive: 'Add rel="noopener noreferrer" to external links opening in new tabs to prevent reverse tabnabbing across older browsers. Note: This is an application security best practice.',
          codeSnippet: `<a href="https://partner.com" target="_blank" rel="noopener noreferrer">Partner Site</a>`,
          impact: -4
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'External links opening in new tabs use secure rel="noopener" directives or none are present.',
        impact: 0
      };
    }
  },
  {
    id: 'links_insecure_http',
    category: CATEGORIES.LINKS.id,
    type: RULE_TYPES.SECURITY,
    title: 'HTTPS Mixed Content Links',
    evaluate(data) {
      const insecureCount = data.links ? (data.links.insecureHttpCount || 0) : 0;
      if (insecureCount > 0) {
        const firstHttp = (data.links.items || []).find(l => l.isInsecureHttp);
        return {
          status: SEVERITY.WARNING,
          message: `Detected ${insecureCount} unencrypted http:// link${insecureCount > 1 ? 's' : ''} on this secure HTTPS page (e.g. ${firstHttp ? firstHttp.href : ''}).`,
          directive: 'Update all link protocols from http:// to https:// to ensure visitors and crawlers remain on encrypted channels.',
          impact: -6
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'No unencrypted HTTP links detected on this HTTPS page.',
        impact: 0
      };
    }
  },

  // ================= STRUCTURED DATA & SOCIAL (15%) =================
  {
    id: 'structured_data_jsonld',
    category: CATEGORIES.STRUCTURED_DATA.id,
    type: RULE_TYPES.TECHNICAL_SEO,
    title: 'Schema.org JSON-LD Structured Data',
    evaluate(data) {
      const sd = data.structuredData || { count: 0, items: [] };
      if (sd.count === 0) {
        return {
          status: SEVERITY.WARNING,
          message: 'No Schema.org JSON-LD structured data detected. Structured data helps search engines understand entities and qualify pages for rich search results.',
          directive: 'Add a <script type="application/ld+json"> tag with appropriate schema (e.g. WebSite, Organization, Article, or Product). Note: Rich result eligibility requires specific property validation via Google Rich Results Test.',
          codeSnippet: createSnippet('json_ld', { title: data.metadata ? data.metadata.title : '', url: data.url }),
          impact: -10
        };
      }

      const invalidSyntax = sd.items.filter(item => !item.syntaxValid);
      if (invalidSyntax.length > 0) {
        return {
          status: SEVERITY.CRITICAL,
          message: `JSON-LD structured data syntax error: ${invalidSyntax[0].error}`,
          directive: 'Fix JSON syntax errors in your application/ld+json script. Verify all commas, quotes, and brackets are valid JSON.',
          impact: -15
        };
      }

      const invalidSchema = sd.items.filter(item => !item.schemaValid);
      if (invalidSchema.length > 0) {
        return {
          status: SEVERITY.WARNING,
          message: `JSON-LD block is valid JSON, but missing standard Schema.org @context or @type declarations.`,
          directive: 'Include "@context": "https://schema.org" and a recognized "@type" (e.g. Article, WebPage, Organization).',
          codeSnippet: createSnippet('json_ld', { title: data.metadata ? data.metadata.title : '', url: data.url }),
          impact: -6
        };
      }

      const allTypes = sd.items.flatMap(item => item.types || []);
      const uniqueTypes = Array.from(new Set(allTypes));
      return {
        status: SEVERITY.PASSED,
        message: `Schema.org JSON-LD detected with entity type(s): ${uniqueTypes.join(', ') || 'Schema Object'}. Note: Rich result qualification requires Google Rich Results Test verification.`,
        impact: 0
      };
    }
  },
  {
    id: 'social_open_graph',
    category: CATEGORIES.STRUCTURED_DATA.id,
    type: RULE_TYPES.SOCIAL,
    title: 'Open Graph Social Sharing Tags',
    evaluate(data) {
      const og = (data.metadata && data.metadata.openGraph) ? data.metadata.openGraph : {};
      const missing = [];
      if (!og['og:title']) missing.push('og:title');
      if (!og['og:description']) missing.push('og:description');
      if (!og['og:image']) missing.push('og:image');
      if (!og['og:url']) missing.push('og:url');

      if (missing.length > 0) {
        return {
          status: SEVERITY.WARNING,
          message: `Missing Open Graph social tags: ${missing.join(', ')}. Social networks (LinkedIn, Facebook, Slack) may display incomplete share previews. (Social sharing recommendation, not a direct Google ranking penalty).`,
          directive: 'Add the missing Open Graph meta tags to your <head> to ensure rich previews on social networks.',
          codeSnippet: createSnippet('open_graph', { title: data.metadata ? data.metadata.title : '', url: data.url }),
          impact: -6
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'Core Open Graph tags (og:title, og:description, og:image, og:url) are configured.',
        impact: 0
      };
    }
  },
  {
    id: 'social_twitter_card',
    category: CATEGORIES.STRUCTURED_DATA.id,
    type: RULE_TYPES.SOCIAL,
    title: 'Twitter / X Card Tags',
    evaluate(data) {
      const tw = (data.metadata && data.metadata.twitter) ? data.metadata.twitter : {};
      if (!tw['twitter:card'] && !tw['twitter:title']) {
        return {
          status: SEVERITY.WARNING,
          message: 'Missing Twitter / X card tags (<meta name="twitter:card">). (Social sharing recommendation, not a direct Google ranking penalty).',
          directive: 'Add Twitter card tags to enable rich summary cards when shared on X/Twitter.',
          codeSnippet: createSnippet('twitter_card', { title: data.metadata ? data.metadata.title : '' }),
          impact: -4
        };
      }
      return {
        status: SEVERITY.PASSED,
        message: 'Twitter / X card meta tags are configured.',
        impact: 0
      };
    }
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CATEGORIES,
    SEVERITY,
    RULE_TYPES,
    SEO_RULES,
    createSnippet
  };
}
