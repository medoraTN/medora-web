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
};

const patient = {
  id: 'patient-1',
  recordNumber: 'D-1001',
  firstName: 'Alex',
  lastName: 'Patient',
};

const freeBed = {
  id: 'bed-2',
  unitId: 'unit-1',
  code: 'ICU-02',
  type: 'MONITORING',
  status: 'FREE',
  currentPatientId: null,
};

const occupiedBed = {
  id: 'bed-1',
  unitId: 'unit-1',
  code: 'ICU-01',
  type: 'MONITORING',
  status: 'OCCUPIED',
  currentPatientId: 'patient-1',
};

const stay = {
  id: 'stay-1',
  patientId: 'patient-1',
  bedId: 'bed-1',
  condition: 'WATCH',
  internalNotes: 'Surveillance',
  admittedAt: '2026-01-01T10:00:00.000Z',
  dischargedAt: null,
  admittedById: 'user-1',
  dischargedById: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

test('lets staff view ICU patients, beds and admit a patient', async ({ page }) => {
  let stays = [stay];
  let beds = [occupiedBed, freeBed];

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
    if (path === '/icu/stays' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ items: stays }),
      });
      return;
    }
    if (path === '/beds' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ items: beds }),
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
    if (path === '/icu/stays' && request.method() === 'POST') {
      const body = request.postDataJSON() as { patientId: string; bedId: string };
      const created = {
        ...stay,
        id: 'stay-2',
        patientId: body.patientId,
        bedId: body.bedId,
        condition: 'STABLE',
      };
      stays = [...stays, created];
      beds = beds.map((item) =>
        item.id === body.bedId
          ? { ...item, status: 'OCCUPIED', currentPatientId: body.patientId }
          : item,
      );
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ stay: created }),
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
  await page.goto('/icu');

  await expect(page.getByRole('heading', { name: 'ICU' })).toBeVisible();
  await expect(page.getByText('Alex Patient')).toBeVisible();
  await expect(page.getByText('ICU-01')).toBeVisible();
  await expect(page.getByText('lits libres')).toBeVisible();

  await page.getByRole('button', { name: 'Entrée ICU' }).click();
  await page.getByLabel('Patient').selectOption(patient.id);
  await page.getByLabel('Lit ICU libre').selectOption(freeBed.id);
  await page.getByRole('button', { name: 'Admettre' }).click();
  await expect(page.getByText('Entrée ICU enregistrée.')).toBeVisible();
});
