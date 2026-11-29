import { expect, test } from '@playwright/test';

const apiUrl = 'http://localhost:3000/api';
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};

const medicalUser = {
  id: 'user-1',
  email: 'medical@medora.test',
  firstName: 'Sam',
  lastName: 'Staff',
  role: 'MEDICAL',
};

const adminStaff = {
  id: 'user-2',
  email: 'staff@medora.test',
  firstName: 'Nora',
  lastName: 'Desk',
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

test('lets medical staff edit the fiche and add a clinical note', async ({ page }) => {
  let medicalRecord = {
    id: 'record-1',
    patientId: patient.id,
    admissionReason: 'Fièvre',
    allergies: null,
    essentialHistory: null,
    diagnosis: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    notes: [] as Array<{
      id: string;
      medicalRecordId: string;
      content: string;
      authorId: string;
      author: { id: string; firstName: string; lastName: string };
      createdAt: string;
    }>,
  };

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
        body: JSON.stringify({ token: 'medical-token', user: medicalUser }),
      });
      return;
    }
    if (path === '/auth/me' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ user: medicalUser }),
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
          pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
        }),
      });
      return;
    }
    if (path === `/patients/${patient.id}` && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ patient }),
      });
      return;
    }
    if (path === `/patients/${patient.id}/medical-record` && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ medicalRecord }),
      });
      return;
    }
    if (path === `/patients/${patient.id}/medical-record` && request.method() === 'PATCH') {
      const body = request.postDataJSON() as typeof medicalRecord;
      medicalRecord = {
        ...medicalRecord,
        ...body,
        updatedAt: '2026-01-02T10:00:00.000Z',
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ medicalRecord }),
      });
      return;
    }
    if (path === `/patients/${patient.id}/medical-record/notes` && request.method() === 'POST') {
      const note = {
        id: 'note-1',
        medicalRecordId: medicalRecord.id,
        content: request.postDataJSON().content as string,
        authorId: medicalUser.id,
        author: {
          id: medicalUser.id,
          firstName: medicalUser.firstName,
          lastName: medicalUser.lastName,
        },
        createdAt: '2026-01-02T11:00:00.000Z',
      };
      medicalRecord = { ...medicalRecord, notes: [...medicalRecord.notes, note] };
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ note }),
      });
      return;
    }

    await route.fulfill({ status: 404, headers: corsHeaders, body: 'Not found' });
  });

  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(medicalUser.email);
  await page.getByLabel('Mot de passe').fill('correct-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByText('Alex Patient').click();
  await expect(page.getByRole('heading', { name: 'Fiche et notes cliniques' })).toBeVisible();

  await page.getByLabel('Diagnostic').fill('Bronchite');
  await page.getByRole('button', { name: 'Enregistrer la fiche' }).click();
  await expect(page.getByText('Bronchite')).toBeVisible();

  await page.getByLabel('Ajouter une note').fill('Patient stable.');
  await page.getByRole('button', { name: 'Publier la note' }).click();
  await expect(page.getByText('Patient stable.')).toBeVisible();
  await expect(page.getByText('Sam Staff')).toBeVisible();
});

test('shows an access message for administrative staff without calling the medical API', async ({
  page,
}) => {
  const requests: string[] = [];

  await page.route(`${apiUrl}/**`, async (route) => {
    const request = route.request();
    requests.push(request.url());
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
        body: JSON.stringify({ token: 'staff-token', user: adminStaff }),
      });
      return;
    }
    if (path === '/auth/me' && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ user: adminStaff }),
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
          pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
        }),
      });
      return;
    }
    if (path === `/patients/${patient.id}` && request.method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: corsHeaders,
        body: JSON.stringify({ patient }),
      });
      return;
    }

    await route.fulfill({ status: 404, headers: corsHeaders, body: 'Not found' });
  });

  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(adminStaff.email);
  await page.getByLabel('Mot de passe').fill('correct-password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByText('Alex Patient').click();

  await expect(
    page.getByText('Votre rôle ne permet pas de consulter le dossier médical de ce patient.'),
  ).toBeVisible();
  expect(requests.some((url) => url.includes('/medical-record'))).toBe(false);
});