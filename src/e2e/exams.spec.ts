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
  role: 'MEDICAL',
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

test.beforeEach(async ({ page }) => {
  const comments: Array<Record<string, unknown>> = [];
  let exams: Array<Record<string, unknown>> = [
    {
      id: 'exam-1',
      patientId: patient.id,
      type: 'BIOLOGY',
      description: 'NFS',
      requestedAt: new Date().toISOString(),
      priority: 'ROUTINE',
      status: 'REQUESTED',
      resultNote: null,
      resultLink: null,
      scheduledAt: null,
      createdById: staff.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'exam-2',
      patientId: patient.id,
      type: 'RADIOLOGY',
      description: 'Radio thorax',
      requestedAt: new Date().toISOString(),
      priority: 'URGENT',
      status: 'RESULT_AVAILABLE',
      resultNote: 'Pas d’anomalie',
      resultLink: 'https://example.com/radio.pdf',
      scheduledAt: null,
      createdById: staff.id,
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
      await respond({ token: 'exam-e2e-token', user: staff });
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
    if (path === '/exams' && request.method() === 'GET') {
      const bucket = url.searchParams.get('bucket');
      const items =
        bucket === 'available'
          ? exams.filter((item) => item.status === 'RESULT_AVAILABLE')
          : exams;
      await respond({ items });
      return;
    }
    if (path.match(/^\/exams\/[^/]+$/) && request.method() === 'GET') {
      const id = path.split('/').at(-1);
      const exam = exams.find((item) => item.id === id);
      if (!exam) {
        await respond({ error: { code: 'NOT_FOUND' } }, 404);
        return;
      }
      const examComments = comments.filter((item) => item.examRequestId === id);
      await respond({ examRequest: { ...exam, comments: examComments } });
      return;
    }
    if (path.match(/^\/exams\/[^/]+\/comments$/) && request.method() === 'POST') {
      const id = path.split('/').at(-2);
      const body = request.postDataJSON() as { content: string };
      const comment = {
        id: `comment-${comments.length + 1}`,
        examRequestId: id,
        content: body.content,
        authorId: staff.id,
        author: { id: staff.id, firstName: staff.firstName, lastName: staff.lastName },
        createdAt: new Date().toISOString(),
      };
      comments.push(comment);
      await respond({ comment }, 201);
      return;
    }
    if (path === `/patients/${patient.id}` && request.method() === 'GET') {
      await respond({ patient });
      return;
    }
    if (path === '/exams/patient/patient-1' && request.method() === 'GET') {
      await respond({ items: exams });
      return;
    }
    if (path === '/exams' && request.method() === 'POST') {
      const created = {
        id: 'exam-created',
        ...request.postDataJSON(),
        status: request.postDataJSON()?.scheduledAt ? 'SCHEDULED' : 'REQUESTED',
        resultNote: null,
        resultLink: null,
        requestedAt: new Date().toISOString(),
        createdById: staff.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      exams = [created, ...exams];
      await respond({ examRequest: created }, 201);
      return;
    }
    if (path === '/exams/exam-1/result' && request.method() === 'POST') {
      exams = exams.map((item) =>
        item.id === 'exam-1'
          ? {
              ...item,
              ...request.postDataJSON(),
              status: 'RESULT_AVAILABLE',
              updatedAt: new Date().toISOString(),
            }
          : item,
      );
      await respond({ examRequest: exams.find((item) => item.id === 'exam-1') });
      return;
    }
    if (path.startsWith('/exams/') && request.method() === 'PATCH') {
      const id = path.split('/').at(-1);
      exams = exams.map((item) =>
        item.id === id
          ? { ...item, ...request.postDataJSON(), updatedAt: new Date().toISOString() }
          : item,
      );
      await respond({ examRequest: exams.find((item) => item.id === id) });
      return;
    }
    if (path.startsWith('/exams/') && request.method() === 'DELETE') {
      const id = path.split('/').at(-1);
      exams = exams.map((item) =>
        item.id === id
          ? { ...item, status: 'CANCELLED', updatedAt: new Date().toISOString() }
          : item,
      );
      await respond({ examRequest: exams.find((item) => item.id === id) });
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

test('creates an exam request for a selected patient', async ({ page }) => {
  await page.goto('/exams/new');
  await expect(page.getByRole('heading', { name: 'Nouvelle demande d’examen' })).toBeVisible();
  await page.locator('#patient').selectOption(patient.id);
  await page.locator('#type').selectOption('RADIOLOGY');
  await page.locator('#description').fill('Radio thorax');
  await page.locator('#priority').selectOption('URGENT');

  const createRequest = page.waitForRequest(
    (request) => request.url() === `${apiUrl}/exams` && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Créer la demande' }).click();
  const request = await createRequest;
  expect(request.postDataJSON()).toMatchObject({
    patientId: patient.id,
    type: 'RADIOLOGY',
    description: 'Radio thorax',
    priority: 'URGENT',
  });
  await expect(page).toHaveURL('/exams');
});

test('shows bucket views and marks a result', async ({ page }) => {
  await page.goto('/exams');
  await expect(page.getByRole('heading', { name: 'Examens' })).toBeVisible();
  await expect(page.getByText('NFS')).toBeVisible();
  await page.getByRole('tab', { name: 'En attente' }).click();
  await page.getByRole('button', { name: 'Résultat' }).click();
  await page.locator('#result-note').fill('Résultat normal');
  const resultRequest = page.waitForRequest(
    (request) =>
      request.url() === `${apiUrl}/exams/exam-1/result` && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Enregistrer le résultat' }).click();
  expect((await resultRequest).postDataJSON()).toMatchObject({ resultNote: 'Résultat normal' });
  await expect(page.getByText('Le résultat a été marqué comme disponible.')).toBeVisible();
});

test('lists available results and opens detail', async ({ page }) => {
  await page.goto('/exams/results');
  await expect(page.getByRole('heading', { name: 'Résultats d’examen' })).toBeVisible();
  await expect(page.getByText('Radio thorax')).toBeVisible();
  await expect(page.getByText('NFS')).not.toBeVisible();
  await page.getByRole('link', { name: 'Voir le détail' }).click();
  await expect(page).toHaveURL('/exams/exam-2');
  await expect(page.getByText('Pas d’anomalie')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ouvrir le document / lien' })).toBeVisible();
});

test('adds a comment on an exam result', async ({ page }) => {
  await page.goto('/exams/exam-2');
  await page.locator('#exam-comment').fill('Contrôle dans 48 h');
  const commentRequest = page.waitForRequest(
    (request) =>
      request.url() === `${apiUrl}/exams/exam-2/comments` && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Publier le commentaire' }).click();
  expect((await commentRequest).postDataJSON()).toMatchObject({
    content: 'Contrôle dans 48 h',
  });
  await expect(page.getByText('Commentaire ajouté.')).toBeVisible();
  await expect(page.getByText('Contrôle dans 48 h')).toBeVisible();
});

test('asks for confirmation before cancelling an exam', async ({ page }) => {
  await page.goto('/exams');
  await expect(page.getByText('NFS')).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  const cancelRequest = page.waitForRequest(
    (request) => request.url() === `${apiUrl}/exams/exam-1` && request.method() === 'DELETE',
  );
  await page.getByRole('button', { name: 'Annuler' }).first().click();
  await cancelRequest;
  await expect(page.locator('.status-badge').getByText('Annulée')).toBeVisible();
});
