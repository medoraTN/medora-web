import { expect, test } from '@playwright/test';

const apiUrl = 'http://localhost:3000/api';
const headers = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};
const user = {
  id: 'admin-1',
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
  dateOfBirth: '1990-01-01',
  sex: 'UNKNOWN',
  phone: '+33100000001',
  address: null,
  arrivalReason: 'Test',
  urgencyLevel: 2,
  status: 'WAITING',
  internalNotes: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
const room = {
  id: 'room-1',
  name: 'Bloc A',
  service: 'Chirurgie',
  status: 'AVAILABLE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

test('plans an intervention and displays its history in the room schedule', async ({ page }) => {
  let rooms = [room];
  let interventions: Array<Record<string, unknown>> = [];
  await page.route(`${apiUrl}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    const respond = (body: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        headers,
        body: JSON.stringify(body),
      });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (path === '/auth/login' && request.method() === 'POST')
      return respond({ token: 'e2e-token', user });
    if (path === '/auth/me' && request.method() === 'GET') return respond({ user });
    if (path === '/patients' && request.method() === 'GET')
      return respond({
        items: [patient],
        pagination: { page: 1, pageSize: 100, total: 1, totalPages: 1 },
      });
    if (path === '/operating-rooms' && request.method() === 'GET') return respond({ items: rooms });
    if (path === '/operating-rooms' && request.method() === 'POST') {
      const created = {
        id: 'room-2',
        ...request.postDataJSON(),
        status: 'AVAILABLE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      rooms = [...rooms, created];
      return respond({ room: created }, 201);
    }
    if (path === '/interventions' && request.method() === 'GET')
      return respond({ items: interventions });
    if (path === '/interventions' && request.method() === 'POST') {
      const created = {
        id: 'intervention-1',
        ...request.postDataJSON(),
        status: 'PLANNED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      interventions = [...interventions, created];
      return respond({ intervention: created }, 201);
    }
    if (path === '/interventions/intervention-1/history' && request.method() === 'GET')
      return respond({
        items: [
          {
            id: 'history-1',
            interventionId: 'intervention-1',
            action: 'CREATED',
            actorUserId: user.id,
            createdAt: new Date().toISOString(),
            snapshot: interventions[0],
          },
        ],
      });
    return route.fulfill({ status: 404, headers, body: 'Not found' });
  });

  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(user.email);
  await page.getByLabel('Mot de passe').fill('correct-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.goto('/interventions');
  await page.getByRole('button', { name: /Planifier/ }).click();
  await page.locator('select[name="patient"]').selectOption(patient.id);
  await page.getByRole('dialog').locator('select[name="room"]').selectOption(room.id);
  await page.getByLabel('Chirurgien').fill('Dr Exemple');
  await page.getByLabel('Date et heure').fill('2030-06-01T09:00');
  await page.getByLabel('Durée estimée (minutes)').fill('45');
  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('Dr Exemple')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bloc A' })).toBeVisible();
  await expect(page.getByText('45 min')).toBeVisible();
  await page.getByRole('button', { name: 'Historique' }).click();
  await expect(page.getByRole('heading', { name: /Historique/ })).toBeVisible();
  await expect(page.getByText('CREATED')).toBeVisible();
});
