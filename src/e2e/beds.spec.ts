import { expect, test } from '@playwright/test';

const apiUrl = 'http://localhost:3000/api';
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};

const admin = {
  id: 'user-1',
  email: 'admin@medora.test',
  firstName: 'Ada',
  lastName: 'Admin',
  role: 'ADMIN',
  isActive: true,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const unit = {
  id: 'unit-1',
  name: 'Urgence Centrale',
  kind: 'EMERGENCY',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const bed = {
  id: 'bed-1',
  unitId: 'unit-1',
  code: 'U-01',
  type: 'STANDARD',
  status: 'FREE',
  currentPatientId: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const patient = {
  id: 'patient-1',
  recordNumber: 'D-1001',
  firstName: 'Alex',
  lastName: 'Patient',
  dateOfBirth: '1990-01-01',
  sex: 'UNKNOWN',
  phone: '+33100000001',
  address: null,
  arrivalReason: 'Test',
  urgencyLevel: 2,
  status: 'WAITING',
  internalNotes: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

test('lets staff list, filter and assign beds', async ({ page }) => {
  let beds = [bed];

  await page.route(`${apiUrl}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api', '');

    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    if (path === '/auth/login' && request.method() === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ token: 'test-token', user: admin }),
      });
      return;
    }

    if (path === '/auth/me' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ user: admin }),
      });
      return;
    }

    if (path === '/units' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ items: [unit] }),
      });
      return;
    }

    if (path === '/beds' && request.method() === 'GET') {
      const status = url.searchParams.get('status');
      const items = status ? beds.filter((item) => item.status === status) : beds;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ items }),
      });
      return;
    }

    if (path === '/patients' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({
          items: [patient],
          pagination: { page: 1, pageSize: 100, total: 1, totalPages: 1 },
        }),
      });
      return;
    }

    if (path === '/beds/bed-1/assign' && request.method() === 'POST') {
      beds = [{ ...bed, status: 'OCCUPIED', currentPatientId: patient.id }];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ bed: beds[0] }),
      });
      return;
    }

    if (path === '/beds/bed-1/history' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({
          items: [
            {
              id: 'history-1',
              bedId: 'bed-1',
              patientId: patient.id,
              event: 'ASSIGNED',
              fromBedId: null,
              toBedId: 'bed-1',
              actorUserId: admin.id,
              createdAt: '2026-01-01T11:00:00.000Z',
            },
          ],
        }),
      });
      return;
    }

    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      headers: corsHeaders,
      body: JSON.stringify({ error: { code: 'NOT_FOUND', message: path } }),
    });
  });

  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(admin.email);
  await page.getByLabel('Mot de passe').fill('password-123');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.goto('/beds');

  await expect(page.getByRole('heading', { name: 'Lits' })).toBeVisible();
  await expect(page.getByText('U-01')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Liste des lits' }).getByText('Urgence Centrale'),
  ).toBeVisible();

  await page.getByLabel('Statut').selectOption('FREE');
  await page.getByRole('button', { name: 'Filtrer' }).click();
  await expect(page.getByText('U-01')).toBeVisible();

  await page.getByRole('button', { name: 'Attribuer' }).click();
  await page.locator('select[name="assignPatient"]').selectOption(patient.id);
  await page.getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByText('Patient attribué au lit.')).toBeVisible();
  await page.getByLabel('Statut').selectOption('OCCUPIED');
  await page.getByRole('button', { name: 'Filtrer' }).click();
  await expect(page.locator('.status-occupied')).toBeVisible();

  await page.getByRole('button', { name: 'Historique' }).click();
  await expect(page.getByText('Attribution')).toBeVisible();
});
