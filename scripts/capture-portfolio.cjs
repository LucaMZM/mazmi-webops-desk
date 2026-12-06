const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const output = process.env.CAPTURE_DIR;
assert(output, 'CAPTURE_DIR must be set');
const origin = 'http://127.0.0.1:8000';

async function main() {
    await fs.mkdir(output, { recursive: true });
    const browser = await chromium.launch();
    try {
        const context = await browser.newContext({
            baseURL: origin,
            viewport: { width: 1440, height: 1000 },
            locale: 'es-ES',
            reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));

        async function capture(route, filename, heading) {
            const response = await page.goto(route);
            assert.equal(response.status(), 200, route);
            assert.equal(new URL(page.url()).pathname, route);
            if (heading) await page.getByRole('heading', { name: heading, exact: true }).waitFor();
            else await page.locator('h1').first().waitFor();
            await page.evaluate(() => document.fonts.ready);
            await page.screenshot({ path: path.join(output, filename), fullPage: true, animations: 'disabled' });
        }

        await capture('/login', '01-login.png', 'Entrar al espacio de trabajo');
        await page.locator('#email').fill('admin@webops.test');
        await page.locator('#password').fill('password');
        await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
        await page.waitForURL('**/dashboard');

        await capture('/dashboard', '02-dashboard.png', 'Resumen de operaciones');
        for (const [route, filename] of [
            ['/clients', '03-clients.png'],
            ['/websites', '04-websites.png'],
            ['/tickets', '05-tickets.png'],
            ['/maintenance', '06-maintenance.png'],
            ['/reports', '07-reports.png'],
        ]) await capture(route, filename);

        await page.setViewportSize({ width: 390, height: 844 });
        await capture('/dashboard', '08-dashboard-mobile.png', 'Resumen de operaciones');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Mobile dashboard overflows');
        assert.deepEqual(errors, [], 'Browser errors');
        console.log('Captured 8 real demo views and verified authenticated navigation.');
    } finally {
        await browser.close();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
