// content/page-auditor.js
// SEO Lens - Live On-Page DOM Inspection Engine (Optimized, Accurate & Resilient)

(() => {
  'use strict';

  function extractPageSeoData() {
    const url = window.location.href;
    const origin = window.location.origin;
    const protocol = window.location.protocol;
    const pathname = window.location.pathname;

    // Safe Query Selectors
    function safeQuery(sel, ctx = document) {
      try { return ctx.querySelector(sel); } catch { return null; }
    }
    function safeQueryAll(sel, ctx = document) {
      try { return Array.from(ctx.querySelectorAll(sel)); } catch { return []; }
    }

    // Helper: Safely normalize a URL for comparison
    function normalizeUrl(targetUrl, baseUrl) {
      try {
        const u = new URL(targetUrl, baseUrl || url);
        let cleanPath = u.pathname.replace(/\/+/g, '/');
        if (cleanPath.length > 1 && cleanPath.endsWith('/')) {
          cleanPath = cleanPath.slice(0, -1);
        }
        return {
          valid: true,
          protocol: u.protocol,
          hostname: u.hostname.toLowerCase(),
          port: u.port,
          origin: u.origin.toLowerCase(),
          pathname: cleanPath,
          search: u.search,
          hash: u.hash,
          normalizedHref: `${u.origin.toLowerCase()}${cleanPath}${u.search}`
        };
      } catch {
        return { valid: false };
      }
    }

    // Helper: Extract root registrable domain (e.g., example.com from sub.example.com or sub.example.co.uk)
    function getRootDomain(hostname) {
      if (!hostname) return '';
      const parts = hostname.toLowerCase().split('.').filter(Boolean);
      if (parts.length <= 2) return hostname.toLowerCase();

      // Common multi-part ccTLDs
      const twoPartTlds = new Set(['co.uk', 'co.in', 'com.au', 'com.br', 'co.nz', 'co.za', 'co.jp', 'org.uk', 'gov.uk', 'ac.uk', 'com.sg']);
      const lastTwo = parts.slice(-2).join('.');
      if (twoPartTlds.has(lastTwo) && parts.length >= 3) {
        return parts.slice(-3).join('.');
      }
      return parts.slice(-2).join('.');
    }

    const currentRootDomain = getRootDomain(window.location.hostname);

    // ================= 1. CORE METADATA & LANGUAGE =================
    const titleElem = safeQuery('title');
    const title = titleElem ? (titleElem.textContent || titleElem.innerText || '').trim() : '';

    const metaDescriptionElem = safeQuery('meta[name="description" i]');
    const metaDescription = metaDescriptionElem ? (metaDescriptionElem.getAttribute('content') || '').trim() : null;

    const metaCharsetElem = safeQuery('meta[charset]') || safeQuery('meta[http-equiv="Content-Type" i]');
    const charset = metaCharsetElem ? (metaCharsetElem.getAttribute('charset') || metaCharsetElem.getAttribute('content') || '') : (document.characterSet || '');

    const metaViewportElem = safeQuery('meta[name="viewport" i]');
    const viewport = metaViewportElem ? (metaViewportElem.getAttribute('content') || '').trim() : null;

    // --- LANGUAGE & HREFLANG INSPECTION ---
    const htmlLang = document.documentElement ? (document.documentElement.getAttribute('lang') || '').trim() : null;
    const contentLangMeta = safeQuery('meta[http-equiv="Content-Language" i]');
    const contentLang = contentLangMeta ? (contentLangMeta.getAttribute('content') || '').trim() : null;

    // BCP 47 language code validator (e.g. en, en-US, es-419, zh-Hans-CN, hi-IN)
    const bcp47Regex = /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/;
    const isHtmlLangValidBcp47 = Boolean(htmlLang && bcp47Regex.test(htmlLang) && htmlLang.toLowerCase() !== 'xx' && htmlLang.toLowerCase() !== 'null');

    // Extract hreflang tags
    const hreflangElements = safeQueryAll('link[rel="alternate" i][hreflang]');
    let hasXDefault = false;
    let hasSelfHreflang = false;
    const hreflangList = hreflangElements.map(el => {
      const hl = (el.getAttribute('hreflang') || '').trim().toLowerCase();
      const hHref = (el.getAttribute('href') || '').trim();
      let resolvedHHref = '';
      try { resolvedHHref = new URL(hHref, url).href; } catch {}
      
      if (hl === 'x-default') hasXDefault = true;
      if (resolvedHHref && normalizeUrl(resolvedHHref).normalizedHref === normalizeUrl(url).normalizedHref) {
        hasSelfHreflang = true;
      }

      return {
        hreflang: hl,
        href: hHref,
        resolvedHref: resolvedHHref,
        isValidCode: hl === 'x-default' || bcp47Regex.test(hl)
      };
    });

    // Canonical Tags Extraction & In-Depth Validation
    const canonicalElements = safeQueryAll('link[rel="canonical" i]');
    const canonicalCount = canonicalElements.length;
    let primaryCanonicalHref = null;
    let canonicalAnalysis = {
      raw: null,
      resolved: null,
      count: canonicalCount,
      allHrefs: [],
      isMissing: canonicalCount === 0,
      hasMultiple: canonicalCount > 1,
      isMalformed: false,
      isNonHttp: false,
      isSelfReferential: false,
      isCrossDomain: false,
      isCrossProtocol: false,
      hasFragment: false,
      targetDomain: null,
      notes: []
    };

    if (canonicalCount > 0) {
      const allHrefs = canonicalElements.map(el => (el.getAttribute('href') || '').trim());
      canonicalAnalysis.allHrefs = allHrefs;
      primaryCanonicalHref = allHrefs[0] || null;
      canonicalAnalysis.raw = primaryCanonicalHref;

      if (!primaryCanonicalHref) {
        canonicalAnalysis.isMissing = true;
        canonicalAnalysis.notes.push('Canonical tag exists but href attribute is empty.');
      } else {
        const normPage = normalizeUrl(url);
        const normCanon = normalizeUrl(primaryCanonicalHref, url);

        if (!normCanon.valid) {
          canonicalAnalysis.isMalformed = true;
          canonicalAnalysis.notes.push('Canonical URL is malformed and could not be parsed.');
        } else {
          canonicalAnalysis.resolved = normCanon.normalizedHref;
          canonicalAnalysis.targetDomain = normCanon.hostname;

          // Check protocol
          if (normCanon.protocol !== 'http:' && normCanon.protocol !== 'https:') {
            canonicalAnalysis.isNonHttp = true;
            canonicalAnalysis.notes.push(`Canonical URL uses invalid non-HTTP protocol: ${normCanon.protocol}`);
          }

          // Check for URL fragments
          if (primaryCanonicalHref.includes('#')) {
            canonicalAnalysis.hasFragment = true;
            canonicalAnalysis.notes.push('Canonical URL contains a fragment (#) identifier.');
          }

          // Cross-domain check
          if (normPage.valid && normCanon.hostname !== normPage.hostname) {
            canonicalAnalysis.isCrossDomain = true;
            canonicalAnalysis.notes.push(`Canonical points to external domain: ${normCanon.hostname}`);
          }

          // Cross-protocol check
          if (normPage.valid && normCanon.protocol !== normPage.protocol) {
            canonicalAnalysis.isCrossProtocol = true;
          }

          // Self-referential check (compare normalized origin + normalized path)
          if (normPage.valid && normCanon.hostname === normPage.hostname && normCanon.pathname === normPage.pathname) {
            canonicalAnalysis.isSelfReferential = true;
          }
        }
      }

      if (canonicalCount > 1) {
        canonicalAnalysis.notes.push(`Detected ${canonicalCount} canonical link tags. Google ignores multiple conflicting canonicals.`);
      }
    } else {
      canonicalAnalysis.notes.push('No canonical tag found in document.');
    }

    const faviconElem = safeQuery('link[rel*="icon" i]');
    const favicon = faviconElem ? (faviconElem.getAttribute('href') || '').trim() : null;

    const themeColorElem = safeQuery('meta[name="theme-color" i]');
    const themeColor = themeColorElem ? (themeColorElem.getAttribute('content') || '').trim() : null;

    // Robots meta tag & Googlebot specific directives
    const robotsElements = safeQueryAll('meta[name="robots" i], meta[name="googlebot" i]');
    let combinedRobotsContent = '';
    const robotsDetails = {
      raw: '',
      hasRobotsMeta: robotsElements.length > 0,
      noindex: false,
      nofollow: false,
      noarchive: false,
      nosnippet: false,
      noimageindex: false,
      isGooglebotSpecific: false,
      disclaimer: 'Reflects DOM meta tags only. Does not reflect HTTP response X-Robots-Tag headers or server robots.txt.'
    };

    robotsElements.forEach(el => {
      const name = (el.getAttribute('name') || '').toLowerCase();
      const content = (el.getAttribute('content') || '').toLowerCase();
      if (name.includes('googlebot')) robotsDetails.isGooglebotSpecific = true;
      combinedRobotsContent += (combinedRobotsContent ? ', ' : '') + content;
    });

    robotsDetails.raw = combinedRobotsContent;
    robotsDetails.noindex = combinedRobotsContent.includes('noindex');
    robotsDetails.nofollow = combinedRobotsContent.includes('nofollow');
    robotsDetails.noarchive = combinedRobotsContent.includes('noarchive');
    robotsDetails.nosnippet = combinedRobotsContent.includes('nosnippet');
    robotsDetails.noimageindex = combinedRobotsContent.includes('noimageindex');

    // Open Graph Tags
    const ogTags = {};
    try {
      const ogElements = safeQueryAll('meta[property^="og:" i], meta[name^="og:" i]');
      ogElements.forEach(el => {
        const prop = (el.getAttribute('property') || el.getAttribute('name') || '').toLowerCase();
        const content = el.getAttribute('content') || '';
        if (prop && prop.length < 60 && content.length < 500) {
          ogTags[prop] = content;
        }
      });
    } catch (e) {
      console.warn('OG extraction warning:', e);
    }

    // Twitter Card Tags
    const twitterTags = {};
    try {
      const twitterElements = safeQueryAll('meta[name^="twitter:" i], meta[property^="twitter:" i]');
      twitterElements.forEach(el => {
        const name = (el.getAttribute('name') || el.getAttribute('property') || '').toLowerCase();
        const content = el.getAttribute('content') || '';
        if (name && name.length < 60 && content.length < 500) {
          twitterTags[name] = content;
        }
      });
    } catch (e) {
      console.warn('Twitter extraction warning:', e);
    }

    // ================= 2. HEADING HIERARCHY =================
    let headings = [];
    const headingIssues = [];
    let h1Count = 0;
    let h2Count = 0;
    let h3Count = 0;
    let h4Count = 0;
    let h5Count = 0;
    let h6Count = 0;

    try {
      const headingElements = safeQueryAll('h1, h2, h3, h4, h5, h6');
      headings = headingElements.slice(0, 300).map((el, index) => {
        const tag = (el.tagName || '').toLowerCase();
        const level = parseInt(tag.charAt(1), 10) || 1;
        const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        
        if (tag === 'h1') h1Count++;
        else if (tag === 'h2') h2Count++;
        else if (tag === 'h3') h3Count++;
        else if (tag === 'h4') h4Count++;
        else if (tag === 'h5') h5Count++;
        else if (tag === 'h6') h6Count++;

        let isVisible = true;
        try {
          const style = window.getComputedStyle(el);
          isVisible = style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
        } catch {}

        return {
          index,
          tag,
          level,
          text: text.slice(0, 150),
          length: text.length,
          isVisible,
          isEmpty: text.length === 0,
          id: el.id || null
        };
      });

      for (let i = 0; i < headings.length; i++) {
        const current = headings[i];
        if (current.isEmpty) {
          headingIssues.push({
            type: 'empty_heading',
            index: current.index,
            tag: current.tag,
            message: `Empty ${current.tag.toUpperCase()} tag detected in DOM.`
          });
        }

        if (i > 0) {
          const prev = headings[i - 1];
          if (current.level > prev.level + 1) {
            headingIssues.push({
              type: 'level_jump',
              index: current.index,
              fromTag: prev.tag,
              toTag: current.tag,
              fromLevel: prev.level,
              toLevel: current.level,
              text: current.text,
              message: `Heading level skipped: ${prev.tag.toUpperCase()} is directly followed by ${current.tag.toUpperCase()} (missing H${prev.level + 1}).`
            });
          }
        }
      }
    } catch (e) {
      console.warn('Heading extraction error:', e);
    }

    const headingStats = {
      total: headings.length,
      h1: h1Count,
      h2: h2Count,
      h3: h3Count,
      h4: h4Count,
      h5: h5Count,
      h6: h6Count,
      items: headings,
      issues: headingIssues
    };

    // ================= 3. IMAGES INSPECTION =================
    let imageItems = [];
    let missingAltCount = 0;
    let decorativeCount = 0;
    let withAltCount = 0;
    let missingDimensionsCount = 0;
    let totalImages = 0;

    try {
      const imgElements = safeQueryAll('img');
      totalImages = imgElements.length;

      imgElements.forEach(img => {
        const hasAlt = img.hasAttribute('alt');
        const alt = hasAlt ? (img.getAttribute('alt') || '').trim() : null;
        if (!hasAlt) missingAltCount++;
        else if (alt === '') decorativeCount++;
        else withAltCount++;

        const hasWidth = img.hasAttribute('width');
        const hasHeight = img.hasAttribute('height');
        
        let hasAspectRatio = false;
        try {
          const computed = window.getComputedStyle(img);
          hasAspectRatio = computed.aspectRatio && computed.aspectRatio !== 'auto';
        } catch {}

        const src = (img.getAttribute('src') || '').toLowerCase();
        const isSvg = src.endsWith('.svg') || src.includes('image/svg+xml');

        if (!hasWidth || !hasHeight) {
          if (!hasAspectRatio && !isSvg) {
            missingDimensionsCount++;
          }
        }
      });

      imageItems = imgElements.slice(0, 60).map((img, index) => {
        const rawSrc = img.getAttribute('src') || '';
        const resolvedSrc = img.src || '';
        const hasAlt = img.hasAttribute('alt');
        const alt = hasAlt ? (img.getAttribute('alt') || '').trim() : null;
        const isDecorative = hasAlt && alt === '';
        const missingAlt = !hasAlt;
        const hasDimensions = img.hasAttribute('width') && img.hasAttribute('height');

        let hasAspectRatio = false;
        try {
          const computed = window.getComputedStyle(img);
          hasAspectRatio = computed.aspectRatio && computed.aspectRatio !== 'auto';
        } catch {}

        const isDataUri = rawSrc.startsWith('data:') || resolvedSrc.startsWith('data:');
        const cleanSrc = isDataUri ? 'data:image/...[base64]' : (rawSrc.length > 150 ? rawSrc.slice(0, 150) + '...' : rawSrc);
        const cleanResolved = isDataUri ? 'data:image/...[base64]' : (resolvedSrc.length > 200 ? resolvedSrc.slice(0, 200) + '...' : resolvedSrc);

        return {
          index,
          src: cleanSrc,
          resolvedSrc: cleanResolved,
          hasAlt,
          alt: alt ? alt.slice(0, 120) : null,
          isDecorative,
          missingAlt,
          hasDimensions: hasDimensions || hasAspectRatio,
          hasAspectRatio,
          widthAttr: img.getAttribute('width'),
          heightAttr: img.getAttribute('height'),
          renderedWidth: img.clientWidth || img.naturalWidth || 0,
          renderedHeight: img.clientHeight || img.naturalHeight || 0
        };
      });
    } catch (e) {
      console.warn('Image extraction error:', e);
    }

    const imagesStats = {
      total: totalImages,
      missingAltCount,
      decorativeCount,
      withAltCount,
      missingDimensionsCount,
      items: imageItems
    };

    // ================= 4. ADVANCED LINK CLASSIFICATION =================
    let linkItems = [];
    let internalCount = 0;
    let subdomainCount = 0;
    let externalCount = 0;
    let anchorCount = 0;
    let placeholderCount = 0;
    let genericAnchorCount = 0;
    let emptyAnchorCount = 0;
    let nakedUrlCount = 0;
    let externalMissingNoopenerCount = 0;
    let insecureHttpCount = 0;
    let nofollowCount = 0;
    let sponsoredCount = 0;
    let ugcCount = 0;
    let dofollowCount = 0;
    let javascriptSchemeCount = 0;
    let mailtoCount = 0;
    let telCount = 0;
    let totalLinks = 0;

    const genericAnchorRegex = /^(click here|read more|learn more|here|more|link|this page|this|page|view details|details|go|find out more|check it out|download|continue|see more|source|website)$/i;

    try {
      const linkElements = safeQueryAll('a[href], a:not([href])');
      totalLinks = linkElements.length;

      linkElements.forEach(a => {
        const rawHref = (a.getAttribute('href') || '').trim();
        const resolvedHref = a.href || '';
        const text = (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim();
        const rel = (a.getAttribute('rel') || '').toLowerCase();
        const target = (a.getAttribute('target') || '').toLowerCase();
        const rawHrefLower = rawHref.toLowerCase();

        // Scheme Detection
        const isJavascript = rawHrefLower.startsWith('javascript:');
        const isMailto = rawHrefLower.startsWith('mailto:');
        const isTel = rawHrefLower.startsWith('tel:');
        const isAnchor = rawHref.startsWith('#') && rawHref.length > 1;
        const isPlaceholder = rawHref === '' || rawHref === '#' || isJavascript;

        if (isJavascript) javascriptSchemeCount++;
        if (isMailto) mailtoCount++;
        if (isTel) telCount++;
        if (isPlaceholder) placeholderCount++;
        if (isAnchor) anchorCount++;

        // Link Equity / Rel attributes
        const isNofollow = rel.includes('nofollow');
        const isSponsored = rel.includes('sponsored');
        const isUgc = rel.includes('ugc');
        const isNoopener = rel.includes('noopener') || rel.includes('noreferrer');

        if (isNofollow) nofollowCount++;
        if (isSponsored) sponsoredCount++;
        if (isUgc) ugcCount++;
        if (!isNofollow && !isSponsored && !isUgc && !isPlaceholder && !isMailto && !isTel) {
          dofollowCount++;
        }

        // Domain Relationship Classification
        let isInternal = false;
        let isSubdomain = false;
        let isExternal = false;

        if (!isPlaceholder && !isMailto && !isTel && !isAnchor && resolvedHref) {
          try {
            const parsed = new URL(resolvedHref);
            const targetHostname = parsed.hostname.toLowerCase();
            const currentHostname = window.location.hostname.toLowerCase();
            const targetRoot = getRootDomain(targetHostname);

            if (parsed.origin === origin) {
              isInternal = true;
              internalCount++;
            } else if (targetRoot === currentRootDomain && currentRootDomain) {
              isSubdomain = true;
              subdomainCount++;
            } else {
              isExternal = true;
              externalCount++;
            }
          } catch {
            isInternal = true;
            internalCount++;
          }
        }

        // Anchor Text Quality Classification
        const hasImgWithAlt = Boolean(a.querySelector('img[alt]:not([alt=""])'));
        const isNakedUrl = Boolean(text && /^(https?:\/\/|www\.)/i.test(text));
        const isEmptyText = text === '' && !hasImgWithAlt;
        const isGeneric = genericAnchorRegex.test(text.toLowerCase());

        if (isEmptyText) emptyAnchorCount++;
        if (isNakedUrl) nakedUrlCount++;
        if (isGeneric && !isPlaceholder && !isAnchor) genericAnchorCount++;

        // Security check
        if (isExternal && target === '_blank' && !isNoopener) {
          externalMissingNoopenerCount++;
        }

        // HTTPS mixed content check
        if (protocol === 'https:' && resolvedHref.startsWith('http://')) {
          insecureHttpCount++;
        }
      });

      // Sample first 70 links for detailed explorer
      linkItems = linkElements.slice(0, 70).map((a, index) => {
        const rawHref = (a.getAttribute('href') || '').trim();
        const resolvedHref = a.href || '';
        const text = (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim();
        const rel = (a.getAttribute('rel') || '').toLowerCase();
        const target = (a.getAttribute('target') || '').toLowerCase();

        let domainType = 'internal';
        if (rawHref.startsWith('#')) {
          domainType = 'anchor';
        } else if (rawHref.toLowerCase().startsWith('javascript:')) {
          domainType = 'script';
        } else if (rawHref.toLowerCase().startsWith('mailto:') || rawHref.toLowerCase().startsWith('tel:')) {
          domainType = 'communication';
        } else if (resolvedHref) {
          try {
            const parsed = new URL(resolvedHref);
            if (parsed.origin === origin) {
              domainType = 'internal';
            } else if (getRootDomain(parsed.hostname) === currentRootDomain && currentRootDomain) {
              domainType = 'subdomain';
            } else {
              domainType = 'external';
            }
          } catch {}
        }

        const hasImgWithAlt = Boolean(a.querySelector('img[alt]:not([alt=""])'));
        const isGeneric = (genericAnchorRegex.test(text.toLowerCase()) || (text === '' && !hasImgWithAlt)) && !rawHref.startsWith('#');

        return {
          index,
          href: rawHref.length > 100 ? rawHref.slice(0, 100) + '...' : rawHref,
          resolvedHref: resolvedHref.length > 150 ? resolvedHref.slice(0, 150) + '...' : resolvedHref,
          text: text ? text.slice(0, 60) : (hasImgWithAlt ? '<image anchor>' : '<empty>'),
          domainType,
          rel: rel || 'dofollow',
          target: target || '_self',
          isGeneric,
          isNofollow: rel.includes('nofollow'),
          isSponsored: rel.includes('sponsored'),
          isUgc: rel.includes('ugc'),
          isInsecureHttp: protocol === 'https:' && resolvedHref.startsWith('http://')
        };
      });
    } catch (e) {
      console.warn('Link extraction error:', e);
    }

    const linksStats = {
      total: totalLinks,
      internalCount,
      subdomainCount,
      externalCount,
      anchorCount,
      placeholderCount,
      dofollowCount,
      nofollowCount,
      sponsoredCount,
      ugcCount,
      genericAnchorCount,
      emptyAnchorCount,
      nakedUrlCount,
      externalMissingNoopenerCount,
      insecureHttpCount,
      javascriptSchemeCount,
      mailtoCount,
      telCount,
      mailtoTelCount: (mailtoCount + telCount),
      items: linkItems
    };

    // ================= 5. STRUCTURED DATA (JSON-LD) =================
    const structuredData = [];
    try {
      const jsonLdElements = safeQueryAll('script[type="application/ld+json"]');
      jsonLdElements.slice(0, 30).forEach((script, idx) => {
        const rawContent = (script.textContent || '').trim();
        if (!rawContent) {
          structuredData.push({
            index: idx,
            isValid: false,
            syntaxValid: false,
            schemaValid: false,
            types: [],
            rawSnippet: '',
            error: 'Empty JSON-LD script tag'
          });
          return;
        }

        try {
          const parsed = JSON.parse(rawContent);
          const types = [];
          let hasSchemaContext = false;

          function inspectNode(obj, depth = 0) {
            if (!obj || typeof obj !== 'object' || depth > 8) return;
            if (Array.isArray(obj)) {
              obj.forEach(item => inspectNode(item, depth + 1));
            } else {
              const ctx = obj['@context'];
              if (ctx && typeof ctx === 'string' && ctx.toLowerCase().includes('schema.org')) {
                hasSchemaContext = true;
              } else if (Array.isArray(ctx) && ctx.some(c => typeof c === 'string' && c.toLowerCase().includes('schema.org'))) {
                hasSchemaContext = true;
              }

              if (obj['@type']) {
                if (Array.isArray(obj['@type'])) types.push(...obj['@type']);
                else types.push(obj['@type']);
              }
              if (obj['@graph'] && Array.isArray(obj['@graph'])) {
                obj['@graph'].forEach(item => inspectNode(item, depth + 1));
              }
            }
          }

          inspectNode(parsed);

          const uniqueTypes = Array.from(new Set(types.filter(Boolean)));
          const schemaValid = hasSchemaContext && uniqueTypes.length > 0;

          structuredData.push({
            index: idx,
            isValid: schemaValid,
            syntaxValid: true,
            schemaValid,
            hasSchemaContext,
            types: uniqueTypes,
            rawSnippet: rawContent.length > 250 ? rawContent.slice(0, 250) + '...' : rawContent,
            error: schemaValid ? null : (hasSchemaContext ? 'Missing @type declaration' : 'Missing Schema.org @context declaration')
          });
        } catch (err) {
          structuredData.push({
            index: idx,
            isValid: false,
            syntaxValid: false,
            schemaValid: false,
            types: [],
            rawSnippet: rawContent.length > 250 ? rawContent.slice(0, 250) + '...' : rawContent,
            error: `JSON syntax error: ${err.message}`
          });
        }
      });
    } catch (e) {
      console.warn('Structured data extraction error:', e);
    }

    // ================= 6. REFINED CONTENT & TEXT EXTRACTION =================
    let wordCount = 0;
    let charCount = 0;
    let charCountNoSpaces = 0;
    let paragraphCount = 0;
    let textToHtmlRatio = 0;
    let detectedLanguageProfile = {
      primaryScript: 'Unknown',
      detectedLang: 'unknown',
      confidence: 'low',
      isLatin: false,
      isCJK: false,
      isCyrillic: false,
      isArabic: false,
      isDevanagari: false
    };

    try {
      // 1. Target primary content container while excluding boilerplate
      const contentRoot = safeQuery('main, [role="main"], article, #content, .post-content, .article-body') || document.body;
      const ignoredTags = new Set([
        'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'NAV', 'FOOTER', 'HEADER', 'ASIDE',
        'DIALOG', 'SVG', 'CANVAS', 'IFRAME', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'FORM'
      ]);

      let collectedText = '';
      if (contentRoot) {
        const walker = document.createTreeWalker(
          contentRoot,
          NodeFilter.SHOW_TEXT,
          {
            acceptNode(node) {
              const parent = node.parentElement;
              if (!parent) return NodeFilter.FILTER_REJECT;
              if (ignoredTags.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
              if (parent.closest('nav, footer, header, aside, [aria-hidden="true"], [role="navigation"], [role="banner"], [role="contentinfo"], dialog, .cookie-banner, #cookie-banner, .advertisement')) {
                return NodeFilter.FILTER_REJECT;
              }
              const textVal = node.nodeValue.trim();
              if (!textVal) return NodeFilter.FILTER_SKIP;
              return NodeFilter.FILTER_ACCEPT;
            }
          }
        );

        let currentNode = walker.nextNode();
        let nodeCount = 0;
        while (currentNode && nodeCount < 6000) {
          collectedText += ' ' + currentNode.nodeValue;
          currentNode = walker.nextNode();
          nodeCount++;
        }
      }

      const trimmedText = collectedText.trim();
      charCount = trimmedText.length;
      charCountNoSpaces = trimmedText.replace(/\s+/g, '').length;

      // Count content paragraphs (excluding nav, footer, header, aside, cookie banners)
      const pElements = safeQueryAll('p, article p, main p');
      paragraphCount = pElements.filter(p => {
        if (p.closest('nav, footer, header, aside, [aria-hidden="true"], [role="navigation"], [role="banner"], [role="contentinfo"], dialog, .cookie-banner, #cookie-banner, .advertisement')) {
          return false;
        }
        return (p.textContent || '').trim().length > 25;
      }).length;

      // Script Detection
      const hasLatin = /[a-zA-Z]/.test(trimmedText);
      const hasCJK = /[\u4E00-\u9FFF\u3040-\u30FF]/.test(trimmedText);
      const hasCyrillic = /[\u0400-\u04FF]/.test(trimmedText);
      const hasArabic = /[\u0600-\u06FF]/.test(trimmedText);
      const hasDevanagari = /[\u0900-\u097F]/.test(trimmedText);

      detectedLanguageProfile.isLatin = hasLatin;
      detectedLanguageProfile.isCJK = hasCJK;
      detectedLanguageProfile.isCyrillic = hasCyrillic;
      detectedLanguageProfile.isArabic = hasArabic;
      detectedLanguageProfile.isDevanagari = hasDevanagari;

      if (hasCJK) detectedLanguageProfile.primaryScript = 'CJK (Chinese/Japanese/Korean)';
      else if (hasCyrillic) detectedLanguageProfile.primaryScript = 'Cyrillic';
      else if (hasArabic) detectedLanguageProfile.primaryScript = 'Arabic';
      else if (hasDevanagari) detectedLanguageProfile.primaryScript = 'Devanagari';
      else if (hasLatin) detectedLanguageProfile.primaryScript = 'Latin';

      // Advanced Word Segmentation (using Intl.Segmenter for multi-language & CJK if supported)
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        try {
          const segmenter = new Intl.Segmenter(htmlLang || 'en', { granularity: 'word' });
          const segments = Array.from(segmenter.segment(trimmedText));
          wordCount = segments.filter(s => s.isWordLike && s.segment.trim().length > 0).length;
        } catch {
          const words = trimmedText.split(/\s+/).filter(w => w.length > 0 && !/^[^a-zA-Z0-9\u0400-\u04FF\u4E00-\u9FFF]+$/.test(w));
          wordCount = words.length;
        }
      } else {
        const words = trimmedText.split(/\s+/).filter(w => w.length > 0 && !/^[^a-zA-Z0-9\u0400-\u04FF\u4E00-\u9FFF]+$/.test(w));
        wordCount = words.length;
      }

      // If CJK is primary, words may be few but character count is high; normalize equivalent word count
      if (hasCJK && wordCount < charCountNoSpaces / 2) {
        wordCount = Math.max(wordCount, Math.round(charCountNoSpaces / 1.5));
      }

      // High-Frequency Stopword Profiling for Language Consistency Check
      if (hasLatin) {
        const lowerText = ` ${trimmedText.toLowerCase().replace(/[^a-z\s]/g, ' ')} `;
        
        function countTokens(tokenList) {
          return tokenList.reduce((acc, t) => {
            const re = new RegExp(`\\s${t}\\s`, 'g');
            const matches = lowerText.match(re);
            return acc + (matches ? matches.length : 0);
          }, 0);
        }

        const enHits = countTokens(['the', 'and', 'of', 'to', 'in', 'is', 'that', 'for', 'it', 'with', 'as', 'was', 'on', 'are', 'by', 'this']);
        const esHits = countTokens(['de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'se', 'del', 'las', 'por', 'un', 'para', 'con', 'una']);
        const frHits = countTokens(['de', 'la', 'le', 'et', 'les', 'des', 'en', 'un', 'du', 'une', 'que', 'est', 'pour', 'qui', 'dans', 'sur']);
        const deHits = countTokens(['der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich', 'des', 'auf', 'ist', 'im', 'dem']);

        const maxHits = Math.max(enHits, esHits, frHits, deHits);
        if (maxHits >= 4) {
          if (maxHits === enHits) { detectedLanguageProfile.detectedLang = 'en'; detectedLanguageProfile.confidence = 'high'; }
          else if (maxHits === esHits) { detectedLanguageProfile.detectedLang = 'es'; detectedLanguageProfile.confidence = 'high'; }
          else if (maxHits === frHits) { detectedLanguageProfile.detectedLang = 'fr'; detectedLanguageProfile.confidence = 'high'; }
          else if (maxHits === deHits) { detectedLanguageProfile.detectedLang = 'de'; detectedLanguageProfile.confidence = 'high'; }
        }
      }

      // Text-to-HTML Ratio Calculation
      const fullHtmlLength = document.documentElement ? document.documentElement.outerHTML.length : 1;
      textToHtmlRatio = Math.min(100, Math.max(0, parseFloat(((charCount / fullHtmlLength) * 100).toFixed(1))));

    } catch (e) {
      console.warn('Content extraction error:', e);
    }

    // Language Consistency Evaluation Summary
    const declaredBaseLang = (htmlLang || '').split('-')[0].toLowerCase();
    let languageMismatch = false;
    let mismatchReason = null;

    if (htmlLang) {
      if (detectedLanguageProfile.isCJK && declaredBaseLang && !['zh', 'ja', 'ko'].includes(declaredBaseLang)) {
        languageMismatch = true;
        mismatchReason = `Page declares "${htmlLang}" but primary text script is Asian CJK (Chinese/Japanese/Korean).`;
      } else if (detectedLanguageProfile.isCyrillic && declaredBaseLang && !['ru', 'uk', 'bg', 'sr', 'be', 'mk', 'kk'].includes(declaredBaseLang)) {
        languageMismatch = true;
        mismatchReason = `Page declares "${htmlLang}" but primary text script is Cyrillic.`;
      } else if (detectedLanguageProfile.isArabic && declaredBaseLang && !['ar', 'fa', 'ur'].includes(declaredBaseLang)) {
        languageMismatch = true;
        mismatchReason = `Page declares "${htmlLang}" but primary text script is Arabic.`;
      } else if (detectedLanguageProfile.isDevanagari && declaredBaseLang && !['hi', 'mr', 'ne', 'sa'].includes(declaredBaseLang)) {
        languageMismatch = true;
        mismatchReason = `Page declares "${htmlLang}" but primary text script is Devanagari.`;
      } else if (detectedLanguageProfile.confidence === 'high' && detectedLanguageProfile.detectedLang !== 'unknown' && declaredBaseLang && declaredBaseLang !== detectedLanguageProfile.detectedLang) {
        languageMismatch = true;
        mismatchReason = `Page declares lang="${htmlLang}" but vocabulary heavily matches ${detectedLanguageProfile.detectedLang.toUpperCase()}.`;
      }
    }

    const languageConsistency = {
      htmlLang,
      isHtmlLangValidBcp47,
      contentLanguageHeader: contentLang,
      isMetaContradiction: Boolean(contentLang && htmlLang && contentLang.split('-')[0].toLowerCase() !== declaredBaseLang),
      detectedProfile: detectedLanguageProfile,
      hasLanguageMismatch: languageMismatch,
      mismatchReason,
      hreflangTags: {
        count: hreflangList.length,
        items: hreflangList,
        hasXDefault,
        hasSelfHreflang
      }
    };

    // ================= 7. TECHNICAL DOM METRICS =================
    let totalDomElements = 0;
    let maxDomDepth = 1;
    try {
      totalDomElements = document.getElementsByTagName('*').length;
      if (document.documentElement) {
        const queue = [{ node: document.documentElement, depth: 1 }];
        let iterations = 0;
        while (queue.length > 0 && iterations < 2000) {
          iterations++;
          const current = queue.shift();
          if (current.depth > maxDomDepth) maxDomDepth = current.depth;
          if (current.depth < 25 && current.node && current.node.children) {
            for (let i = 0; i < current.node.children.length; i++) {
              queue.push({ node: current.node.children[i], depth: current.depth + 1 });
            }
          }
        }
      }
    } catch (e) {
      maxDomDepth = 8;
    }

    const scriptsCount = safeQueryAll('script').length;
    const stylesheetsCount = safeQueryAll('link[rel="stylesheet"]').length;

    return {
      timestamp: new Date().toISOString(),
      url,
      origin,
      protocol,
      pathname,
      hasDoctype: document.doctype !== null,
      charset,
      htmlLang,
      languageConsistency,
      metadata: {
        title,
        titleLength: title.length,
        metaDescription,
        descriptionLength: metaDescription ? metaDescription.length : 0,
        canonical: canonicalAnalysis.raw,
        resolvedCanonical: canonicalAnalysis.resolved,
        canonicalDetails: canonicalAnalysis,
        isCanonicalSelfReferential: canonicalAnalysis.isSelfReferential,
        viewport,
        favicon,
        themeColor,
        robots: robotsDetails,
        openGraph: ogTags,
        twitter: twitterTags
      },
      headings: headingStats,
      images: imagesStats,
      links: linksStats,
      structuredData: {
        count: structuredData.length,
        items: structuredData
      },
      content: {
        wordCount,
        charCount,
        charCountNoSpaces,
        paragraphCount,
        textToHtmlRatio,
        readingTimeMinutes: Math.max(1, Math.round(wordCount / 200))
      },
      technical: {
        totalDomElements,
        maxDomDepth,
        scriptsCount,
        stylesheetsCount,
        isHttps: protocol === 'https:'
      }
    };
  }

  // Expose function globally in page execution context
  window.__SEOLens_extract = extractPageSeoData;

  // Listen for messaging if called via tabs.sendMessage
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message && message.type === 'RUN_SEO_AUDIT') {
        try {
          const data = extractPageSeoData();
          sendResponse({ success: true, data });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
      }
      return true;
    });
  }

  // RETURN DATA IMMEDIATELY so chrome.scripting.executeScript receives it directly in results[0].result!
  return extractPageSeoData();
})();
