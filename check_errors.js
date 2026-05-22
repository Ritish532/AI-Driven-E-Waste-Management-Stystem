import puppeteer from 'puppeteer';
import fs from 'fs';

(async () => {
    let logs = [];
    try {
        const browser = await puppeteer.launch({ headless: 'new' });
        const page = await browser.newPage();

        page.on('console', msg => logs.push('BROWSER_CONSOLE: ' + msg.text()));
        page.on('pageerror', error => logs.push('BROWSER_ERROR: ' + error.message));

        await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
        await new Promise(r => setTimeout(r, 2000));
        const html = await page.evaluate(() => document.body.innerHTML);
        fs.writeFileSync('dom_dump.txt', html);
        await browser.close();
        await browser.close();

        fs.writeFileSync('clean_errors.txt', logs.join('\n'));
    } catch (e) {
        fs.writeFileSync('clean_errors.txt', e.toString());
    }
})();
