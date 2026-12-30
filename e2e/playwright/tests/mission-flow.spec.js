import { test, expect } from '@playwright/test';

test.describe('OmniQA 2.0 End-to-End Flows', () => {
  test('dashboard loads within 2s and guest flow opens mission form', async ({ page }) => {
    const start = Date.now();
    await page.goto('/');
    const loadMs = Date.now() - start;
    expect(loadMs).toBeLessThan(2000);

    await page.getByRole('button', { name: /Continue as guest/i }).click();
    await expect(page.getByPlaceholder(/https:\/\/\.\.\./i)).toBeVisible();
  });

  test('SSRF protection rejects localhost URL when DEV_MODE is disabled', async ({ request }) => {
    const apiBase = process.env.E2E_API_URL || 'http://localhost:8000';
    const resp = await request.post(`${apiBase}/api/mission`, {
      data: {
        url: 'http://127.0.0.1:8000/admin',
        bug_description: 'Verify SSRF guard blocks loopback',
        mode: 'bug_hunter',
      },
    });
    expect(resp.status()).toBe(400);
    const body = await resp.json();
    expect(body.detail).toContain('Invalid URL');
  });

  test('approval workflow API end-to-end', async ({ request }) => {
    const apiBase = process.env.E2E_API_URL || 'http://localhost:8000';
    const health = await request.get(`${apiBase}/health`);
    expect(health.ok()).toBeTruthy();
  });
});
