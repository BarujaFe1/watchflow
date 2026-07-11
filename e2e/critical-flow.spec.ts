import { test, expect } from '@playwright/test';

test('onboarding and mark episode updates forecast', async ({ page }) => {
  await page.goto('/onboarding');
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Criar meu diário' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /Marcar como assistido/ }).click();
  await expect(page.getByText(/Registrado|à frente|atrás|Alinhado|No ritmo/)).toBeVisible({
    timeout: 5000,
  });
});
