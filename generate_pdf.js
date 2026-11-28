const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  console.log('[PDF] Starting Chrome headless PDF generation...');
  const htmlPath = path.resolve(__dirname, 'FINAL_REPORT.html');
  const targetPdf = path.resolve(__dirname, 'Project_21F9123_21F9245_21F9310_C.pdf');
  const aliasPdf = path.resolve(__dirname, 'FINAL_REPORT.pdf');

  if (!fs.existsSync(htmlPath)) {
    console.error(`[PDF] Error: ${htmlPath} does not exist!`);
    process.exit(1);
  }

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  const page = await browser.newPage();
  const fileUrl = `file:///${htmlPath.replace(/\\/g, '/')}`;
  console.log(`[PDF] Loading ${fileUrl}...`);

  await page.goto(fileUrl, { waitUntil: 'networkidle' });

  console.log('[PDF] Rendering PDF with margins, header, and footer...');
  await page.pdf({
    path: targetPdf,
    format: 'A4',
    margin: {
      top: '18mm',
      bottom: '18mm',
      left: '15mm',
      right: '15mm',
    },
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `
      <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #888; width: 100%; padding: 0 15mm; display: flex; justify-content: space-between;">
        <span>FAST-NUCES | SE3002 Software Quality Engineering</span>
        <span>IDURAR ERP/CRM Final Project Report</span>
      </div>
    `,
    footerTemplate: `
      <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #888; width: 100%; padding: 0 15mm; display: flex; justify-content: space-between;">
        <span>Project_21F9123_21F9245_21F9310_C</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `,
  });

  console.log(`[PDF] Successfully created: ${targetPdf}`);

  // Create alias copy
  fs.copyFileSync(targetPdf, aliasPdf);
  console.log(`[PDF] Created alias: ${aliasPdf}`);

  await browser.close();
  console.log('[PDF] Done!');
})();
