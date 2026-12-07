// test-site/test-server.js
// Robust local HTTP server to test SEO Lens extension on live pages
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const BASE_DIR = path.join(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];

  // Set CORS and security headers for testing
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  // Friendly aliases
  if (reqPath === '/good' || reqPath === '/good-seo.html') {
    reqPath = '/test-site/good-seo.html';
  } else if (reqPath === '/bad' || reqPath === '/bad-seo.html') {
    reqPath = '/test-site/bad-seo.html';
  } else if (reqPath === '/report' || reqPath === '/report.html') {
    reqPath = '/report/report.html';
  } else if (reqPath === '/appendix' || reqPath === '/appendix.html') {
    reqPath = '/test-site/appendix.html';
  } else if (reqPath === '/simulation' || reqPath === '/ferrovial-simulation' || reqPath === '/ferrovial-simulation.html') {
    reqPath = '/test-site/ferrovial-popup-simulation.html';
  } else if (reqPath === '/report-showcase' || reqPath === '/showcase' || reqPath === '/export-showcase') {
    reqPath = '/test-site/report-export-showcase.html';
  }

  // Root landing page
  if (reqPath === '/' || reqPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SEO Lens — Local Test Suite</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; max-width: 700px; margin: 60px auto; padding: 20px; line-height: 1.6; }
    h1 { font-size: 28px; font-weight: 800; color: #38bdf8; margin-bottom: 8px; }
    p { color: #94a3b8; margin-bottom: 24px; }
    .card-list { display: flex; flex-direction: column; gap: 14px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; text-decoration: none; color: inherit; transition: all 0.2s; }
    .card:hover { border-color: #38bdf8; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
    .card-info h3 { font-size: 16px; margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
    .card-info p { font-size: 13px; margin: 0; color: #64748b; }
    .badge { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; text-transform: uppercase; }
    .badge-good { background: rgba(16,185,129,0.2); color: #34d399; }
    .badge-bad { background: rgba(239,68,68,0.2); color: #f87171; }
    .badge-report { background: rgba(59,130,246,0.2); color: #60a5fa; }
    .btn { background: #334155; color: #fff; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; }
  </style>
</head>
<body>
  <h1>🔍 SEO Lens Local Test Suite</h1>
  <p>Test the Chrome Extension on these pre-configured benchmark pages to verify instant DOM auditing, scoring, and directives.</p>
  
  <div class="card-list">
    <a href="/good-seo.html" class="card">
      <div class="card-info">
        <h3><span>Optimized Website Benchmark</span> <span class="badge badge-good">Grade A (100)</span></h3>
        <p>Valid title, description, single H1, nested headings, alt text, dimensions, and JSON-LD schema.</p>
      </div>
      <span class="btn">Open Page →</span>
    </a>

    <a href="/bad-seo.html" class="card">
      <div class="card-info">
        <h3><span>Flawed Website Benchmark</span> <span class="badge badge-bad">Grade D/F (~51)</span></h3>
        <p>106-char title, missing meta description, noindex blocker, missing H1, missing alt, generic anchor text.</p>
      </div>
      <span class="btn">Open Page →</span>
    </a>

    <a href="/report/report.html" class="card">
      <div class="card-info">
        <h3><span>Full Diagnostic Report Demo</span> <span class="badge badge-report">Printable PDF</span></h3>
        <p>Standalone executive presentation with print-ready PDF styling, code copy boxes, and checklists.</p>
      </div>
      <span class="btn">View Report →</span>
    </a>
  </div>
</body>
</html>`);
    return;
  }

  // Try direct path first
  let filePath = path.join(BASE_DIR, reqPath);

  // If not found, try inside test-site/ directory
  if (!fs.existsSync(filePath)) {
    const testSitePath = path.join(BASE_DIR, 'test-site', reqPath);
    if (fs.existsSync(testSitePath)) {
      filePath = testSitePath;
    }
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`404 Not Found: ${reqPath}\n\nAvailable test URLs:\n- http://localhost:${PORT}/good-seo.html\n- http://localhost:${PORT}/bad-seo.html\n- http://localhost:${PORT}/report/report.html`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`  🔍 SEO Lens Local Test Server ACTIVE on port ${PORT}`);
  console.log(`======================================================`);
  console.log(`  🏠 Hub / Test Portal:         http://localhost:${PORT}/`);
  console.log(`  🟢 Optimized Good SEO Page:   http://localhost:${PORT}/good-seo.html`);
  console.log(`  🔴 Flawed Bad SEO Page:        http://localhost:${PORT}/bad-seo.html`);
  console.log(`  📊 Full Diagnostic Report:    http://localhost:${PORT}/report/report.html`);
  console.log(`======================================================\n`);
});
