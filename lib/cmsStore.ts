import { neon } from '@neondatabase/serverless';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CmsRecordMap,
  CmsSection,
  ExperienceRecord,
  ProjectRecord,
  ServiceRecord,
  SiteContentData,
  TestimonialRecord,
} from '../src/types/cms.ts';
import { DEFAULT_SITE_CONTENT } from './defaultContent.ts';

const VALID_SECTIONS: ReadonlySet<CmsSection> = new Set([
  'projects',
  'services',
  'testimonials',
  'experiences',
]);

export function isValidSection(value: string): value is CmsSection {
  return VALID_SECTIONS.has(value as CmsSection);
}

function getConnectionString(): string | undefined {
  return (
    process.env.NETLIFY_DATABASE_URL ||
    process.env.DATABASE_URL ||
    process.env.NEON_DATABASE_URL ||
    undefined
  );
}

export function getStorageMode(): 'postgres' | 'local' {
  return getConnectionString() ? 'postgres' : 'local';
}

export function isAdminAuthRequired(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

export function verifyAdminPassword(candidate: string | null | undefined): boolean {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (!configured) return true;
  if (!candidate) return false;
  return candidate.trim() === configured;
}

// ----------------------------------------------------------------------------
// PostgreSQL (Netlify DB / Neon) Implementation
// ----------------------------------------------------------------------------
let pgInitPromise: Promise<void> | null = null;

function getSql() {
  const url = getConnectionString();
  if (!url) {
    throw new Error('No PostgreSQL connection string configured');
  }
  return neon(url);
}

async function ensurePgSchemaAndSeed(): Promise<void> {
  if (!pgInitPromise) {
    pgInitPromise = (async () => {
      const sql = getSql();

      await sql`
        CREATE TABLE IF NOT EXISTS cms_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS projects (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'AI Automation',
          tags TEXT[] NOT NULL DEFAULT '{}',
          metrics TEXT NOT NULL DEFAULT '',
          client TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          image TEXT NOT NULL DEFAULT '',
          challenge TEXT NOT NULL DEFAULT '',
          solution TEXT NOT NULL DEFAULT '',
          results TEXT[] NOT NULL DEFAULT '{}',
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS services (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          caption TEXT NOT NULL DEFAULT '',
          highlighted BOOLEAN NOT NULL DEFAULT FALSE,
          short_desc TEXT NOT NULL DEFAULT '',
          full_desc TEXT NOT NULL DEFAULT '',
          deliverables TEXT[] NOT NULL DEFAULT '{}',
          tools TEXT[] NOT NULL DEFAULT '{}',
          timeline TEXT NOT NULL DEFAULT '',
          ideal_for TEXT NOT NULL DEFAULT '',
          media_url TEXT NOT NULL DEFAULT '',
          media_type TEXT NOT NULL DEFAULT 'image',
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS media_url TEXT NOT NULL DEFAULT ''`;
      await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS media_type TEXT NOT NULL DEFAULT 'image'`;

      await sql`
        CREATE TABLE IF NOT EXISTS testimonials (
          id TEXT PRIMARY KEY,
          author TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT '',
          company TEXT NOT NULL DEFAULT '',
          avatar TEXT NOT NULL DEFAULT '',
          rating INTEGER NOT NULL DEFAULT 5,
          quote TEXT NOT NULL DEFAULT '',
          metrics TEXT NOT NULL DEFAULT '',
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS experiences (
          id TEXT PRIMARY KEY,
          role TEXT NOT NULL,
          company TEXT NOT NULL DEFAULT '',
          period TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          metrics TEXT NOT NULL DEFAULT '',
          achievements TEXT[] NOT NULL DEFAULT '{}',
          image TEXT NOT NULL DEFAULT '',
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      const seededRows = await sql`
        SELECT value FROM cms_meta WHERE key = 'initial_seed_v1'
      `;

      if (seededRows.length === 0) {
        await insertDefaultRowsPg(false);
        await sql`
          INSERT INTO cms_meta (key, value)
          VALUES ('initial_seed_v1', 'done')
          ON CONFLICT (key) DO NOTHING
        `;
      }
    })().catch((err) => {
      pgInitPromise = null;
      throw err;
    });
  }
  await pgInitPromise;
}

async function insertDefaultRowsPg(overwrite: boolean): Promise<void> {
  const sql = getSql();

  if (overwrite) {
    await sql`DELETE FROM projects`;
    await sql`DELETE FROM services`;
    await sql`DELETE FROM testimonials`;
    await sql`DELETE FROM experiences`;
  }

  for (const p of DEFAULT_SITE_CONTENT.projects) {
    await sql`
      INSERT INTO projects (id, title, category, tags, metrics, client, description, image, challenge, solution, results, sort_order)
      VALUES (${p.id}, ${p.title}, ${p.category}, ${p.tags}, ${p.metrics}, ${p.client}, ${p.description}, ${p.image}, ${p.challenge}, ${p.solution}, ${p.results}, ${p.sortOrder})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  for (const s of DEFAULT_SITE_CONTENT.services) {
    await sql`
      INSERT INTO services (id, title, caption, highlighted, short_desc, full_desc, deliverables, tools, timeline, ideal_for, media_url, media_type, sort_order)
      VALUES (${s.id}, ${s.title}, ${s.caption}, ${s.highlighted}, ${s.shortDesc}, ${s.fullDesc}, ${s.deliverables}, ${s.tools}, ${s.timeline}, ${s.idealFor}, ${s.mediaUrl}, ${s.mediaType}, ${s.sortOrder})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  for (const t of DEFAULT_SITE_CONTENT.testimonials) {
    await sql`
      INSERT INTO testimonials (id, author, role, company, avatar, rating, quote, metrics, sort_order)
      VALUES (${t.id}, ${t.author}, ${t.role}, ${t.company}, ${t.avatar}, ${t.rating}, ${t.quote}, ${t.metrics}, ${t.sortOrder})
      ON CONFLICT (id) DO NOTHING
    `;
  }

  for (const e of DEFAULT_SITE_CONTENT.experiences) {
    await sql`
      INSERT INTO experiences (id, role, company, period, location, description, metrics, achievements, image, sort_order)
      VALUES (${e.id}, ${e.role}, ${e.company}, ${e.period}, ${e.location}, ${e.description}, ${e.metrics}, ${e.achievements}, ${e.image}, ${e.sortOrder})
      ON CONFLICT (id) DO NOTHING
    `;
  }
}

function mapProjectRow(row: Record<string, unknown>): ProjectRecord {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    category: String(row.category ?? 'AI Automation'),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    metrics: String(row.metrics ?? ''),
    client: String(row.client ?? ''),
    description: String(row.description ?? ''),
    image: String(row.image ?? ''),
    challenge: String(row.challenge ?? ''),
    solution: String(row.solution ?? ''),
    results: Array.isArray(row.results) ? row.results.map(String) : [],
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapServiceRow(row: Record<string, unknown>): ServiceRecord {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    caption: String(row.caption ?? ''),
    highlighted: Boolean(row.highlighted),
    shortDesc: String(row.short_desc ?? ''),
    fullDesc: String(row.full_desc ?? ''),
    deliverables: Array.isArray(row.deliverables) ? row.deliverables.map(String) : [],
    tools: Array.isArray(row.tools) ? row.tools.map(String) : [],
    timeline: String(row.timeline ?? ''),
    idealFor: String(row.ideal_for ?? ''),
    mediaUrl: String(row.media_url ?? ''),
    mediaType: row.media_type === 'video' ? 'video' : 'image',
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapTestimonialRow(row: Record<string, unknown>): TestimonialRecord {
  return {
    id: String(row.id ?? ''),
    author: String(row.author ?? ''),
    role: String(row.role ?? ''),
    company: String(row.company ?? ''),
    avatar: String(row.avatar ?? ''),
    rating: Number(row.rating ?? 5),
    quote: String(row.quote ?? ''),
    metrics: String(row.metrics ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapExperienceRow(row: Record<string, unknown>): ExperienceRecord {
  return {
    id: String(row.id ?? ''),
    role: String(row.role ?? ''),
    company: String(row.company ?? ''),
    period: String(row.period ?? ''),
    location: String(row.location ?? ''),
    description: String(row.description ?? ''),
    metrics: String(row.metrics ?? ''),
    achievements: Array.isArray(row.achievements) ? row.achievements.map(String) : [],
    image: String(row.image ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

// ----------------------------------------------------------------------------
// Local JSON Store Fallback (used in local dev / preview when no Postgres URL)
// ----------------------------------------------------------------------------
const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.data', 'cms-store.json');

function cloneDefaults(): SiteContentData {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT)) as SiteContentData;
}

async function readLocalStore(): Promise<SiteContentData> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<SiteContentData>;
    const defaultServices = cloneDefaults().services;
    const services = Array.isArray(parsed.services)
      ? parsed.services.map((svc, idx) => {
          const fallback =
            defaultServices.find((d) => d.id === svc.id) ??
            defaultServices[idx % defaultServices.length];
          return {
            ...svc,
            mediaUrl: svc.mediaUrl || fallback?.mediaUrl || '',
            mediaType: svc.mediaType === 'video' ? 'video' : 'image',
          } as ServiceRecord;
        })
      : defaultServices;

    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : cloneDefaults().projects,
      services,
      testimonials: Array.isArray(parsed.testimonials)
        ? parsed.testimonials
        : cloneDefaults().testimonials,
      experiences: Array.isArray(parsed.experiences)
        ? parsed.experiences
        : cloneDefaults().experiences,
    };
  } catch {
    const initial = cloneDefaults();
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(data: SiteContentData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ----------------------------------------------------------------------------
// Input Sanitization Helpers
// ----------------------------------------------------------------------------
function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function normalizeRecord<S extends CmsSection>(
  section: S,
  payload: Record<string, unknown>,
  existingId?: string
): CmsRecordMap[S] {
  const sortOrder = Number.isFinite(Number(payload.sortOrder))
    ? Math.trunc(Number(payload.sortOrder))
    : 0;

  if (section === 'projects') {
    const id = existingId || String(payload.id || '').trim() || generateId('project');
    const record: ProjectRecord = {
      id,
      title: String(payload.title ?? '').trim() || 'Untitled Project',
      category: String(payload.category ?? 'AI Automation').trim() || 'AI Automation',
      tags: toStringArray(payload.tags),
      metrics: String(payload.metrics ?? '').trim(),
      client: String(payload.client ?? '').trim(),
      description: String(payload.description ?? '').trim(),
      image: String(payload.image ?? '').trim(),
      challenge: String(payload.challenge ?? '').trim(),
      solution: String(payload.solution ?? '').trim(),
      results: toStringArray(payload.results),
      sortOrder,
    };
    return record as CmsRecordMap[S];
  }

  if (section === 'services') {
    const id = existingId || String(payload.id || '').trim() || generateId('service');
    const mediaUrl = String(payload.mediaUrl ?? '').trim();
    const rawMediaType = String(payload.mediaType ?? '').trim().toLowerCase();
    const mediaType: 'image' | 'video' =
      rawMediaType === 'video' || /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(mediaUrl)
        ? 'video'
        : 'image';
    const record: ServiceRecord = {
      id,
      title: String(payload.title ?? '').trim() || 'Untitled Service',
      caption: String(payload.caption ?? '').trim() || 'Core Service',
      highlighted: Boolean(payload.highlighted),
      shortDesc: String(payload.shortDesc ?? '').trim(),
      fullDesc: String(payload.fullDesc ?? '').trim(),
      deliverables: toStringArray(payload.deliverables),
      tools: toStringArray(payload.tools),
      timeline: String(payload.timeline ?? '').trim(),
      idealFor: String(payload.idealFor ?? '').trim(),
      mediaUrl,
      mediaType,
      sortOrder,
    };
    return record as CmsRecordMap[S];
  }

  if (section === 'testimonials') {
    const id = existingId || String(payload.id || '').trim() || generateId('test');
    const ratingRaw = Number(payload.rating ?? 5);
    const rating = Number.isFinite(ratingRaw) ? Math.min(5, Math.max(1, Math.round(ratingRaw))) : 5;
    const record: TestimonialRecord = {
      id,
      author: String(payload.author ?? '').trim() || 'Anonymous Client',
      role: String(payload.role ?? '').trim(),
      company: String(payload.company ?? '').trim(),
      avatar: String(payload.avatar ?? '').trim(),
      rating,
      quote: String(payload.quote ?? '').trim(),
      metrics: String(payload.metrics ?? '').trim(),
      sortOrder,
    };
    return record as CmsRecordMap[S];
  }

  const id = existingId || String(payload.id || '').trim() || generateId('exp');
  const record: ExperienceRecord = {
    id,
    role: String(payload.role ?? '').trim() || 'Untitled Role',
    company: String(payload.company ?? '').trim(),
    period: String(payload.period ?? '').trim(),
    location: String(payload.location ?? '').trim(),
    description: String(payload.description ?? '').trim(),
    metrics: String(payload.metrics ?? '').trim(),
    achievements: toStringArray(payload.achievements),
    image: String(payload.image ?? '').trim(),
    sortOrder,
  };
  return record as CmsRecordMap[S];
}

// ----------------------------------------------------------------------------
// Public Repository API
// ----------------------------------------------------------------------------
export async function getAllContent(): Promise<SiteContentData> {
  if (getStorageMode() === 'postgres') {
    await ensurePgSchemaAndSeed();
    const sql = getSql();
    const [projects, services, testimonials, experiences] = await Promise.all([
      sql`SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM services ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM testimonials ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM experiences ORDER BY sort_order ASC, created_at ASC`,
    ]);

    return {
      projects: projects.map(mapProjectRow),
      services: services.map(mapServiceRow),
      testimonials: testimonials.map(mapTestimonialRow),
      experiences: experiences.map(mapExperienceRow),
    };
  }

  const data = await readLocalStore();
  return {
    projects: [...data.projects].sort((a, b) => a.sortOrder - b.sortOrder),
    services: [...data.services].sort((a, b) => a.sortOrder - b.sortOrder),
    testimonials: [...data.testimonials].sort((a, b) => a.sortOrder - b.sortOrder),
    experiences: [...data.experiences].sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

export async function listSection<S extends CmsSection>(
  section: S
): Promise<CmsRecordMap[S][]> {
  const all = await getAllContent();
  return all[section] as CmsRecordMap[S][];
}

export async function createSectionItem<S extends CmsSection>(
  section: S,
  payload: Record<string, unknown>
): Promise<CmsRecordMap[S]> {
  const record = normalizeRecord(section, payload);

  if (getStorageMode() === 'postgres') {
    await ensurePgSchemaAndSeed();
    const sql = getSql();

    if (section === 'projects') {
      const p = record as ProjectRecord;
      const rows = await sql`
        INSERT INTO projects (id, title, category, tags, metrics, client, description, image, challenge, solution, results, sort_order)
        VALUES (${p.id}, ${p.title}, ${p.category}, ${p.tags}, ${p.metrics}, ${p.client}, ${p.description}, ${p.image}, ${p.challenge}, ${p.solution}, ${p.results}, ${p.sortOrder})
        RETURNING *
      `;
      return mapProjectRow(rows[0]) as CmsRecordMap[S];
    }

    if (section === 'services') {
      const s = record as ServiceRecord;
      const rows = await sql`
        INSERT INTO services (id, title, caption, highlighted, short_desc, full_desc, deliverables, tools, timeline, ideal_for, media_url, media_type, sort_order)
        VALUES (${s.id}, ${s.title}, ${s.caption}, ${s.highlighted}, ${s.shortDesc}, ${s.fullDesc}, ${s.deliverables}, ${s.tools}, ${s.timeline}, ${s.idealFor}, ${s.mediaUrl}, ${s.mediaType}, ${s.sortOrder})
        RETURNING *
      `;
      return mapServiceRow(rows[0]) as CmsRecordMap[S];
    }

    if (section === 'testimonials') {
      const t = record as TestimonialRecord;
      const rows = await sql`
        INSERT INTO testimonials (id, author, role, company, avatar, rating, quote, metrics, sort_order)
        VALUES (${t.id}, ${t.author}, ${t.role}, ${t.company}, ${t.avatar}, ${t.rating}, ${t.quote}, ${t.metrics}, ${t.sortOrder})
        RETURNING *
      `;
      return mapTestimonialRow(rows[0]) as CmsRecordMap[S];
    }

    const e = record as ExperienceRecord;
    const rows = await sql`
      INSERT INTO experiences (id, role, company, period, location, description, metrics, achievements, image, sort_order)
      VALUES (${e.id}, ${e.role}, ${e.company}, ${e.period}, ${e.location}, ${e.description}, ${e.metrics}, ${e.achievements}, ${e.image}, ${e.sortOrder})
      RETURNING *
    `;
    return mapExperienceRow(rows[0]) as CmsRecordMap[S];
  }

  const store = await readLocalStore();
  (store[section] as CmsRecordMap[S][]).push(record);
  await writeLocalStore(store);
  return record;
}

export async function updateSectionItem<S extends CmsSection>(
  section: S,
  id: string,
  payload: Record<string, unknown>
): Promise<CmsRecordMap[S] | null> {
  const record = normalizeRecord(section, payload, id);

  if (getStorageMode() === 'postgres') {
    await ensurePgSchemaAndSeed();
    const sql = getSql();

    if (section === 'projects') {
      const p = record as ProjectRecord;
      const rows = await sql`
        UPDATE projects
        SET title = ${p.title},
            category = ${p.category},
            tags = ${p.tags},
            metrics = ${p.metrics},
            client = ${p.client},
            description = ${p.description},
            image = ${p.image},
            challenge = ${p.challenge},
            solution = ${p.solution},
            results = ${p.results},
            sort_order = ${p.sortOrder},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? (mapProjectRow(rows[0]) as CmsRecordMap[S]) : null;
    }

    if (section === 'services') {
      const s = record as ServiceRecord;
      const rows = await sql`
        UPDATE services
        SET title = ${s.title},
            caption = ${s.caption},
            highlighted = ${s.highlighted},
            short_desc = ${s.shortDesc},
            full_desc = ${s.fullDesc},
            deliverables = ${s.deliverables},
            tools = ${s.tools},
            timeline = ${s.timeline},
            ideal_for = ${s.idealFor},
            media_url = ${s.mediaUrl},
            media_type = ${s.mediaType},
            sort_order = ${s.sortOrder},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? (mapServiceRow(rows[0]) as CmsRecordMap[S]) : null;
    }

    if (section === 'testimonials') {
      const t = record as TestimonialRecord;
      const rows = await sql`
        UPDATE testimonials
        SET author = ${t.author},
            role = ${t.role},
            company = ${t.company},
            avatar = ${t.avatar},
            rating = ${t.rating},
            quote = ${t.quote},
            metrics = ${t.metrics},
            sort_order = ${t.sortOrder},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? (mapTestimonialRow(rows[0]) as CmsRecordMap[S]) : null;
    }

    const e = record as ExperienceRecord;
    const rows = await sql`
      UPDATE experiences
      SET role = ${e.role},
          company = ${e.company},
          period = ${e.period},
          location = ${e.location},
          description = ${e.description},
          metrics = ${e.metrics},
          achievements = ${e.achievements},
          image = ${e.image},
          sort_order = ${e.sortOrder},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? (mapExperienceRow(rows[0]) as CmsRecordMap[S]) : null;
  }

  const store = await readLocalStore();
  const list = store[section] as CmsRecordMap[S][];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  list[idx] = record;
  await writeLocalStore(store);
  return record;
}

export async function deleteSectionItem(section: CmsSection, id: string): Promise<boolean> {
  if (getStorageMode() === 'postgres') {
    await ensurePgSchemaAndSeed();
    const sql = getSql();

    let rows: Record<string, unknown>[] = [];
    if (section === 'projects') {
      rows = await sql`DELETE FROM projects WHERE id = ${id} RETURNING id`;
    } else if (section === 'services') {
      rows = await sql`DELETE FROM services WHERE id = ${id} RETURNING id`;
    } else if (section === 'testimonials') {
      rows = await sql`DELETE FROM testimonials WHERE id = ${id} RETURNING id`;
    } else {
      rows = await sql`DELETE FROM experiences WHERE id = ${id} RETURNING id`;
    }

    return rows.length > 0;
  }

  const store = await readLocalStore();
  const list = store[section] as Array<{ id: string }>;
  const before = list.length;
  const next = list.filter((item) => item.id !== id);
  if (next.length === before) return false;
  (store as unknown as Record<CmsSection, unknown>)[section] = next;
  await writeLocalStore(store);
  return true;
}

export async function seedDefaultContent(overwrite = false): Promise<SiteContentData> {
  if (getStorageMode() === 'postgres') {
    await ensurePgSchemaAndSeed();
    await insertDefaultRowsPg(overwrite);
    return getAllContent();
  }

  if (overwrite) {
    const fresh = cloneDefaults();
    await writeLocalStore(fresh);
    return fresh;
  }

  const existing = await readLocalStore();
  const defaults = cloneDefaults();

  const mergeById = <T extends { id: string }>(current: T[], seed: T[]) => {
    const seen = new Set(current.map((item) => item.id));
    return [...current, ...seed.filter((item) => !seen.has(item.id))];
  };

  const merged: SiteContentData = {
    projects: mergeById(existing.projects, defaults.projects),
    services: mergeById(existing.services, defaults.services),
    testimonials: mergeById(existing.testimonials, defaults.testimonials),
    experiences: mergeById(existing.experiences, defaults.experiences),
  };
  await writeLocalStore(merged);
  return merged;
}

