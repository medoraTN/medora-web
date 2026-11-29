import { expect, test } from '@playwright/test';

const apiUrl = 'http://localhost:3000/api';
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};

const staff = {
  id: 'staff-1',
  email: 'staff@medora.test',
  firstName: 'Sam',
  lastName: 'Staff',
  role: 'ADMIN_STAFF',
};

const patient = {
  id: 'patient-1',
  recordNumber: 'D-1001',
  firstName: 'Alex',
  lastName: 'Patient',
  dateOfBirth: '1990-05-17T00:00:00.000Z',
  sex: 'UNKNOWN',
  phone: '+33123456789',
  address: null,
  arrivalReason: 'Fièvre',
  urgencyLevel: 2,
  status: 'WAITING',
  internalNotes: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

function futureLocalDate(daysAhead = 2): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

test.beforeEach(async ({ page }) => {
  const day = futureLocalDate();
  const slotStart = `${day}T10:00:00.000Z`;
  let reservations: Array<Record<string, unknown>> = [
    {
      id: 'reservation-1',
      patientId: patient.id,
      serviceType: 'IMAGING',
      service: 'Imagerie',
      practitioner: 'Dr Exemple',
      examination: 'Radiographie',
      roomId: null,
      scheduledAt: slotStart,
      durationMinutes: 30,
      status: 'PENDING',
      cancelReason: null,
      previousScheduledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  await page.route(`${apiUrl}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api', '');
    const respond = (body: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify(body),
      });

    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }
    if (path === '/auth/login' && request.method() === 'POST') {
      await respond({ token: 'reservation-e2e-token', user: staff });
      return;
    }
    if (path === '/auth/me' && request.method() === 'GET') {
      await respond({ user: staff });
      return;
    }
    if (path === '/patients' && request.method() === 'GET') {
      await respond({
        items: [patient],
        pagination: { page: 1, pageSize: 100, total: 1, totalPages: 1 },
      });
      return;
    }
    if (path === '/operating-rooms' && request.method() === 'GET') {
      await respond({ items: [] });
      return;
    }
    if (path === '/reservations/slots' && request.method() === 'GET') {
      await respond({
        items: [
          {
            start: `${url.searchParams.get('date')}T10:00:00.000Z`,
            end: `${url.searchParams.get('date')}T10:30:00.000Z`,
            available: true,
          },
          {
            start: `${url.searchParams.get('date')}T11:00:00.000Z`,
            end: `${url.searchParams.get('date')}T11:30:00.000Z`,
            available: true,
          },
        ],
      });
      return;
    }
    if (path === '/reservations/reminders' && request.method() === 'GET') {
      await respond({
        items: reservations.filter((item) => item.status !== 'CANCELLED'),
      });
      return;
    }
    if (path === '/reservations' && request.method() === 'GET') {
      await respond({ items: reservations });
      return;
    }
    if (path === '/reservations' && request.method() === 'POST') {
      const created = {
        id: 'reservation-created',
        cancelReason: null,
        previousScheduledAt: null,
        roomId: null,
        ...request.postDataJSON(),
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      reservations = [created, ...reservations];
      await respond({ reservation: created }, 201);
      return;
    }
    if (path.match(/^\/reservations\/[^/]+\/history$/) && request.method() === 'GET') {
      await respond({
        items: [
          {
            id: 'hist-1',
            reservationId: 'reservation-1',
            action: 'CREATED',
            snapshot: {},
            actorUserId: staff.id,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      return;
    }
    if (path.match(/^\/reservations\/[^/]+\/reschedule$/) && request.method() === 'POST') {
      const id = path.split('/')[2];
      reservations = reservations.map((item) =>
        item.id === id
          ? {
              ...item,
              ...request.postDataJSON(),
              status: 'POSTPONED',
              previousScheduledAt: item.scheduledAt,
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
      await respond({ reservation: reservations.find((item) => item.id === id) });
      return;
    }
    if (path.startsWith('/reservations/') && request.method() === 'PATCH') {
      const id = path.split('/').at(-1);
      reservations = reservations.map((item) =>
        item.id === id
          ? { ...item, ...request.postDataJSON(), updatedAt: new Date().toISOString() }
          : item,
      );
      await respond({ reservation: reservations.find((item) => item.id === id) });
      return;
    }
    if (path.startsWith('/reservations/') && request.method() === 'DELETE') {
      const id = path.split('/').at(-1);
      const body = request.postDataJSON() as { reason?: string } | null;
      reservations = reservations.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'CANCELLED',
              cancelReason: body?.reason ?? null,
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
      await respond({ reservation: reservations.find((item) => item.id === id) });
      return;
    }
    await route.fulfill({ status: 404, headers: corsHeaders, body: 'Not found' });
  });

  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(staff.email);
  await page.getByLabel('Mot de passe').fill('correct-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/patients');
});

test('creates a reservation with a selected available slot', async ({ page }) => {
  const day = futureLocalDate();
  await page.goto('/reservations/new');
  await expect(page.getByRole('heading', { name: 'Nouvelle réservation' })).toBeVisible();
  await page.locator('#patient').selectOption(patient.id);
  await page.locator('#serviceType').selectOption('CONSULTATION');
  await page.locator('#date').fill(day);
  await page.locator('#duration').fill('30');
  await expect(page.getByText('10:00')).toBeVisible();
  await page.locator('input[name="slot"]').first().check();

  const createRequest = page.waitForRequest(
    (request) => request.url() === `${apiUrl}/reservations` && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Créer la réservation' }).click();
  const request = await createRequest;
  expect(request.postDataJSON()).toMatchObject({
    patientId: patient.id,
    serviceType: 'CONSULTATION',
    durationMinutes: 30,
  });
  await expect(page).toHaveURL('/reservations');
});

test('shows upcoming reminders and highlights today when applicable', async ({ page }) => {
  await page.goto('/reservations/reminders');
  await expect(page.getByRole('heading', { name: 'Rappels de réservation' })).toBeVisible();
  await expect(page.getByText('Imagerie')).toBeVisible();
  await expect(page.getByText('Alex Patient')).toBeVisible();
});

test('shows history and cancels with an optional reason', async ({ page }) => {
  await page.goto('/reservations');
  await expect(page.getByText('Imagerie')).toBeVisible();
  await page.getByRole('button', { name: 'Historique' }).first().click();
  await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible();
  await expect(page.getByText('Création')).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept('Patient absent'));
  const cancelRequest = page.waitForRequest(
    (request) =>
      request.url() === `${apiUrl}/reservations/reservation-1` && request.method() === 'DELETE',
  );
  await page.getByRole('button', { name: 'Annuler' }).click();
  expect((await cancelRequest).postDataJSON()).toMatchObject({ reason: 'Patient absent' });
  await expect(page.locator('.status-badge').getByText('Annulée')).toBeVisible();
});
