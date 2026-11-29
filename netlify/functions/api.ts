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
} from '../../lib/cmsStore.ts';
import { fetchFacebookFeed } from '../../lib/facebookFeed.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getApiSubpath(requestUrl: string): string[] {
  const { pathname } = new URL(requestUrl);
  const cleaned = pathname
    .replace(/^\/\.netlify\/functions\/api\/?/, '')
    .replace(/^\/api\/?/, '')
    .replace(/\/+$/, '');
  return cleaned ? cleaned.split('/') : [];
}

function getRequestPassword(req: Request): string | null {
  const direct = req.headers.get('x-admin-password');
  if (direct) return direct;
  const auth = req.headers.get('authorization');
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export default async function handler(req: Request): Promise<Response> {
  const method = req.method.toUpperCase();
  const segments = getApiSubpath(req.url);

  try {
    // GET /api/facebook/posts
    if (method === 'GET' && segments[0] === 'facebook' && segments[1] === 'posts') {
      const url = new URL(req.url);
      const force = url.searchParams.get('refresh') === '1';
      const feed = await fetchFacebookFeed(force);
      return jsonResponse(feed);
    }

    // GET /api/content
    if (method === 'GET' && segments[0] === 'content' && segments.length === 1) {
      const data = await getAllContent();
      return jsonResponse({
        data,
        storage: getStorageMode(),
        authRequired: isAdminAuthRequired(),
      });
    }

    // GET /api/content/:section
    if (method === 'GET' && segments[0] === 'content' && segments.length === 2) {
      const section = segments[1];
      if (!isValidSection(section)) {
        return jsonResponse({ error: `Unknown section: ${section}` }, 400);
      }
      const items = await listSection(section);
      return jsonResponse({ items });
    }

    // POST /api/admin/verify
    if (method === 'POST' && segments[0] === 'admin' && segments[1] === 'verify') {
      let body: Record<string, unknown> = {};
      try {
        body = (await req.json()) as Record<string, unknown>;
      } catch {
        body = {};
      }
      const candidate =
        typeof body.password === 'string' ? body.password : getRequestPassword(req);
      const valid = verifyAdminPassword(candidate);
      return jsonResponse(
        {
          ok: valid,
          authRequired: isAdminAuthRequired(),
          storage: getStorageMode(),
        },
        valid ? 200 : 401
      );
    }

    // Write endpoints require admin auth when ADMIN_PASSWORD is set
    if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
      if (!verifyAdminPassword(getRequestPassword(req))) {
        return jsonResponse({ error: 'Unauthorized: invalid admin password.' }, 401);
      }
    }

    // POST /api/admin/seed
    if (method === 'POST' && segments[0] === 'admin' && segments[1] === 'seed') {
      let body: Record<string, unknown> = {};
      try {
        body = (await req.json()) as Record<string, unknown>;
      } catch {
        body = {};
      }
      const overwrite = Boolean(body.overwrite);
      const data = await seedDefaultContent(overwrite);
      return jsonResponse({
        data,
        storage: getStorageMode(),
        authRequired: isAdminAuthRequired(),
      });
    }

    // POST /api/content/:section
    if (method === 'POST' && segments[0] === 'content' && segments.length === 2) {
      const section = segments[1];
      if (!isValidSection(section)) {
        return jsonResponse({ error: `Unknown section: ${section}` }, 400);
      }
      const body = (await req.json()) as Record<string, unknown>;
      const item = await createSectionItem(section, body);
      return jsonResponse({ item }, 201);
    }

    // PUT /api/content/:section/:id
    if (method === 'PUT' && segments[0] === 'content' && segments.length === 3) {
      const [, section, rawId] = segments;
      if (!isValidSection(section)) {
        return jsonResponse({ error: `Unknown section: ${section}` }, 400);
      }
      const id = decodeURIComponent(rawId);
      const body = (await req.json()) as Record<string, unknown>;
      const item = await updateSectionItem(section, id, body);
      if (!item) {
        return jsonResponse({ error: 'Record not found.' }, 404);
      }
      return jsonResponse({ item });
    }

    // DELETE /api/content/:section/:id
    if (method === 'DELETE' && segments[0] === 'content' && segments.length === 3) {
      const [, section, rawId] = segments;
      if (!isValidSection(section)) {
        return jsonResponse({ error: `Unknown section: ${section}` }, 400);
      }
      const id = decodeURIComponent(rawId);
      const deleted = await deleteSectionItem(section, id);
      if (!deleted) {
        return jsonResponse({ error: 'Record not found.' }, 404);
      }
      return jsonResponse({ deleted: true, id });
    }

    return jsonResponse({ error: 'API route not found.' }, 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return jsonResponse({ error: message }, 500);
  }
}

export const config = {
  path: ['/api/*'],
};
