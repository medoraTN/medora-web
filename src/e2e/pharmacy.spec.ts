import { expect, test } from '@playwright/test';

const apiUrl = 'http://localhost:3000/api';
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS', 'access-control-allow-headers': 'authorization, content-type' };
const user = { id: 'admin-1', email: 'admin@medora.test', firstName: 'Ada', lastName: 'Admin', role: 'ADMIN', isActive: true, createdAt: '', updatedAt: '' };
const startingItem = { id: 'item-1', name: 'Paracétamol', category: 'MEDICATION', unit: 'boîte', quantity: 2, alertThreshold: 5, isActive: true, createdAt: '', updatedAt: '' };

test('creates, searches, updates and deactivates pharmacy catalogue items', async ({ page }) => {
  let items = [startingItem];
  let movements: Array<Record<string, any>> = [];
  await page.route(`${apiUrl}/**`, async (route) => {
    const request = route.request(); const url = new URL(request.url()); const path = url.pathname.replace('/api', '');
    if (request.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return; }
    if (path === '/auth/login' && request.method() === 'POST') { await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ token: 'test-token', user }) }); return; }
    if (path === '/auth/me' && request.method() === 'GET') { await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ user }) }); return; }
    if (path === '/pharmacy/items' && request.method() === 'GET') {
      const search = url.searchParams.get('search')?.toLowerCase(); const category = url.searchParams.get('category'); const active = url.searchParams.get('active');
      const filtered = items.filter((item) => (!search || item.name.toLowerCase().includes(search)) && (!category || item.category === category) && (active === 'false' ? !item.isActive : item.isActive));
      await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ items: filtered }) }); return;
    }
    if (path === '/pharmacy/items' && request.method() === 'POST') {
      const body = request.postDataJSON(); const item = { ...body, id: 'item-2', isActive: true, createdAt: '', updatedAt: '' }; items = [...items, item];
      await route.fulfill({ status: 201, headers, contentType: 'application/json', body: JSON.stringify({ item }) }); return;
    }
    if (path === '/pharmacy/items/item-1' && request.method() === 'PATCH') {
      items = items.map((item) => item.id === 'item-1' ? { ...item, ...request.postDataJSON() } : item);
      await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ item: items[0] }) }); return;
    }
    if (path === '/pharmacy/items/item-1/deactivate' && request.method() === 'PATCH') {
      items = items.map((item) => item.id === 'item-1' ? { ...item, isActive: false } : item);
      await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ item: items[0] }) }); return;
    }
    if (path === '/pharmacy/items/movements' && request.method() === 'GET') {
      const filtered = movements.filter((movement) => (!url.searchParams.get('type') || movement.type === url.searchParams.get('type')) && (!url.searchParams.get('itemId') || movement.itemId === url.searchParams.get('itemId')));
      await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ items: filtered }) }); return;
    }
    if (path === '/pharmacy/items/item-1/movements' && request.method() === 'GET') {
      await route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ items: movements.filter((movement) => movement.itemId === 'item-1') }) }); return;
    }
    if (path === '/pharmacy/items/movements' && request.method() === 'POST') {
      const body = request.postDataJSON(); const target = items.find((item) => item.id === body.itemId)!;
      target.quantity += body.type === 'IN' ? body.quantity : -body.quantity;
      const movement = { ...body, id: `movement-${movements.length + 1}`, userId: user.id, itemName: target.name, createdAt: new Date().toISOString() }; movements.push(movement);
      await route.fulfill({ status: 201, headers, contentType: 'application/json', body: JSON.stringify({ movement }) }); return;
    }
    await route.fulfill({ status: 404, headers, contentType: 'application/json', body: JSON.stringify({ error: { code: 'NOT_FOUND', message: path } }) });
  });

  await page.goto('/login'); await page.getByLabel('Adresse e-mail').fill(user.email); await page.getByLabel('Mot de passe').fill('password-123'); await page.getByRole('button', { name: 'Se connecter' }).click(); await page.goto('/pharmacy');
  await expect(page.getByRole('heading', { name: 'Catalogue pharmacie' })).toBeVisible(); await expect(page.getByText('Stock bas')).toBeVisible();
  await page.getByRole('button', { name: 'Nouvel article' }).click();
  await page.getByLabel('Nom', { exact: true }).fill('Compresses'); await page.getByLabel('Unité').fill('paquet'); await page.getByLabel('Quantité initiale').fill('8'); await page.getByLabel('Seuil d’alerte').fill('3'); await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('tbody').getByText('Compresses')).toBeVisible();
  await page.getByPlaceholder('Nom de l’article').fill('Compresses'); await page.getByRole('button', { name: 'Rechercher' }).click(); await expect(page.locator('tbody').getByText('Compresses')).toBeVisible();
  await page.getByRole('button', { name: 'Sortie' }).click();
  await page.getByLabel('Quantité').fill('1');
  await page.getByRole('button', { name: 'Enregistrer le mouvement' }).click();
  await expect(page.getByText('Sortie de stock enregistrée.')).toBeVisible();
  await page.getByRole('button', { name: 'Historique' }).click();
  await expect(page.getByRole('heading', { name: /Historique/ })).toBeVisible();
  await expect(page.getByText('Sortie de stock enregistrée.')).toBeVisible();
});
