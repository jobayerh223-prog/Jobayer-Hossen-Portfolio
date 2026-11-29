import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  createSectionItem,
  deleteSectionItem,
  getAllContent,
  getStorageMode,
  isAdminAuthRequired,
  isValidSection,
  listSection,
  seedDefaultContent,
  updateSectionItem,
  verifyAdminPassword,
} from './lib/cmsStore.ts';
import { fetchFacebookFeed } from './lib/facebookFeed.ts';

function getPasswordFromRequest(req: express.Request): string | null {
  const header = req.header('x-admin-password');
  if (header) return header;
  const auth = req.header('authorization');
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (!verifyAdminPassword(getPasswordFromRequest(req))) {
    res.status(401).json({ error: 'Unauthorized: invalid admin password.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Live Facebook feed proxy (Meta Graph API + official Page embed fallback)
  app.get('/api/facebook/posts', async (req, res) => {
    try {
      const force = req.query.refresh === '1';
      const feed = await fetchFacebookFeed(force);
      res.setHeader('Cache-Control', 'no-store');
      res.json(feed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load Facebook feed';
      res.status(500).json({ error: message });
    }
  });

  // Public read endpoints
  app.get('/api/content', async (_req, res) => {
    try {
      const data = await getAllContent();
      res.json({
        data,
        storage: getStorageMode(),
        authRequired: isAdminAuthRequired(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load content';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/content/:section', async (req, res) => {
    const { section } = req.params;
    if (!isValidSection(section)) {
      res.status(400).json({ error: `Unknown section: ${section}` });
      return;
    }
    try {
      const items = await listSection(section);
      res.json({ items });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load section';
      res.status(500).json({ error: message });
    }
  });

  // Verify admin password
  app.post('/api/admin/verify', (req, res) => {
    const candidate =
      typeof req.body?.password === 'string'
        ? req.body.password
        : getPasswordFromRequest(req);
    const valid = verifyAdminPassword(candidate);
    res.status(valid ? 200 : 401).json({
      ok: valid,
      authRequired: isAdminAuthRequired(),
      storage: getStorageMode(),
    });
  });

  // Seed / restore defaults
  app.post('/api/admin/seed', requireAdminAuth, async (req, res) => {
    try {
      const overwrite = Boolean(req.body?.overwrite);
      const data = await seedDefaultContent(overwrite);
      res.json({
        data,
        storage: getStorageMode(),
        authRequired: isAdminAuthRequired(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to seed database';
      res.status(500).json({ error: message });
    }
  });

  // Create record
  app.post('/api/content/:section', requireAdminAuth, async (req, res) => {
    const { section } = req.params;
    if (!isValidSection(section)) {
      res.status(400).json({ error: `Unknown section: ${section}` });
      return;
    }
    try {
      const item = await createSectionItem(section, req.body ?? {});
      res.status(201).json({ item });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create item';
      res.status(500).json({ error: message });
    }
  });

  // Update record
  app.put('/api/content/:section/:id', requireAdminAuth, async (req, res) => {
    const { section, id } = req.params;
    if (!isValidSection(section)) {
      res.status(400).json({ error: `Unknown section: ${section}` });
      return;
    }
    try {
      const item = await updateSectionItem(section, id, req.body ?? {});
      if (!item) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }
      res.json({ item });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update item';
      res.status(500).json({ error: message });
    }
  });

  // Delete record
  app.delete('/api/content/:section/:id', requireAdminAuth, async (req, res) => {
    const { section, id } = req.params;
    if (!isValidSection(section)) {
      res.status(400).json({ error: `Unknown section: ${section}` });
      return;
    }
    try {
      const deleted = await deleteSectionItem(section, id);
      if (!deleted) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }
      res.json({ deleted: true, id });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete item';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port} (storage: ${getStorageMode()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
