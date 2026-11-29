import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Copy,
  Database,
  FolderKanban,
  Layers,
  Lock,
  MessageSquareQuote,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import schemaSql from '../../db/schema.sql?raw';
import type {
  CmsRecordMap,
  CmsSection,
  ExperienceRecord,
  ProjectRecord,
  ServiceRecord,
  SiteContentData,
  TestimonialRecord,
} from '../types/cms.ts';

type AdminTab = CmsSection | 'sql_setup';

interface AdminDashboardProps {
  content: SiteContentData;
  loading: boolean;
  error: string | null;
  storageMode: 'postgres' | 'local';
  authRequired: boolean;
  isUnlocked: boolean;
  onUnlock: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onLock: () => void;
  onRefresh: () => Promise<void>;
  onCreate: <S extends CmsSection>(
    section: S,
    payload: Omit<CmsRecordMap[S], 'id'> & { id?: string }
  ) => Promise<CmsRecordMap[S]>;
  onUpdate: <S extends CmsSection>(
    section: S,
    id: string,
    payload: Partial<CmsRecordMap[S]>
  ) => Promise<CmsRecordMap[S]>;
  onDelete: (section: CmsSection, id: string) => Promise<void>;
  onSeedDefaults: (overwrite?: boolean) => Promise<void>;
  onBackToSite: () => void;
}

const SECTION_META: Array<{
  key: CmsSection;
  label: string;
  singular: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'projects',
    label: 'Projects',
    singular: 'Project',
    description: 'Portfolio case studies, client impact metrics, and deliverables.',
    icon: FolderKanban,
  },
  {
    key: 'services',
    label: 'Services',
    singular: 'Service',
    description: 'Rolling service cards, deliverables, tools, and engagement timelines.',
    icon: Layers,
  },
  {
    key: 'testimonials',
    label: 'Testimonials',
    singular: 'Testimonial',
    description: 'Client quotes, roles, avatars, and outcome highlights.',
    icon: MessageSquareQuote,
  },
  {
    key: 'experiences',
    label: 'Work Experience',
    singular: 'Experience',
    description: 'Career timeline roles, companies, achievements, and gallery visuals.',
    icon: Briefcase,
  },
];

function joinLines(items: string[]): string {
  return items.join('\n');
}

function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitComma(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

type FormState = Record<string, string | boolean | number>;

function createEmptyForm(section: CmsSection, nextOrder: number): FormState {
  if (section === 'projects') {
    return {
      title: '',
      client: '',
      category: 'AI Automation',
      metrics: '',
      image: '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
      tags: 'AI Automation, Growth',
      description: '',
      challenge: '',
      solution: '',
      results: '',
      sortOrder: nextOrder,
    };
  }
  if (section === 'services') {
    return {
      title: '',
      caption: '',
      highlighted: false,
      shortDesc: '',
      fullDesc: '',
      deliverables: '',
      tools: '',
      timeline: '2–4 Weeks',
      idealFor: '',
      mediaUrl: '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
      mediaType: 'image',
      sortOrder: nextOrder,
    };
  }
  if (section === 'testimonials') {
    return {
      author: '',
      role: '',
      company: '',
      avatar: '',
      rating: 5,
      quote: '',
      metrics: '',
      sortOrder: nextOrder,
    };
  }
  if (section === 'experiences') {
    return {
      role: '',
      company: '',
      period: '',
      location: 'Remote',
      metrics: '',
      image: '/src/assets/images/portfolio_ai_automation_1794063324207.jpg',
      description: '',
      achievements: '',
      sortOrder: nextOrder,
    };
  }
  return {
    title: '',
    category: 'Visual Design',
    date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    readTime: '5 min read',
    image: '/src/assets/images/portfolio_social_growth_1794063322459.jpg',
    snippet: '',
    content: '',
    sortOrder: nextOrder,
  };
}

function recordToForm(section: CmsSection, item: CmsRecordMap[CmsSection]): FormState {
  if (section === 'projects') {
    const p = item as ProjectRecord;
    return {
      title: p.title,
      client: p.client,
      category: p.category,
      metrics: p.metrics,
      image: p.image,
      tags: p.tags.join(', '),
      description: p.description,
      challenge: p.challenge,
      solution: p.solution,
      results: joinLines(p.results),
      sortOrder: p.sortOrder,
    };
  }
  if (section === 'services') {
    const s = item as ServiceRecord;
    return {
      title: s.title,
      caption: s.caption,
      highlighted: s.highlighted,
      shortDesc: s.shortDesc,
      fullDesc: s.fullDesc,
      deliverables: joinLines(s.deliverables),
      tools: s.tools.join(', '),
      timeline: s.timeline,
      idealFor: s.idealFor,
      mediaUrl: s.mediaUrl || '',
      mediaType: s.mediaType || 'image',
      sortOrder: s.sortOrder,
    };
  }
  if (section === 'testimonials') {
    const t = item as TestimonialRecord;
    return {
      author: t.author,
      role: t.role,
      company: t.company,
      avatar: t.avatar,
      rating: t.rating,
      quote: t.quote,
      metrics: t.metrics,
      sortOrder: t.sortOrder,
    };
  }
  const e = item as ExperienceRecord;
  return {
    role: e.role,
    company: e.company,
    period: e.period,
    location: e.location,
    metrics: e.metrics,
    image: e.image,
    description: e.description,
    achievements: joinLines(e.achievements),
    sortOrder: e.sortOrder,
  };
}

function formToPayload(section: CmsSection, form: FormState): Record<string, unknown> {
  const sortOrder = Number(form.sortOrder) || 0;
  if (section === 'projects') {
    return {
      title: String(form.title || '').trim(),
      client: String(form.client || '').trim(),
      category: String(form.category || 'AI Automation').trim(),
      metrics: String(form.metrics || '').trim(),
      image: String(form.image || '').trim(),
      tags: splitComma(String(form.tags || '')),
      description: String(form.description || '').trim(),
      challenge: String(form.challenge || '').trim(),
      solution: String(form.solution || '').trim(),
      results: splitLines(String(form.results || '')),
      sortOrder,
    };
  }
  if (section === 'services') {
    return {
      title: String(form.title || '').trim(),
      caption: String(form.caption || '').trim(),
      highlighted: Boolean(form.highlighted),
      shortDesc: String(form.shortDesc || '').trim(),
      fullDesc: String(form.fullDesc || '').trim(),
      deliverables: splitLines(String(form.deliverables || '')),
      tools: splitComma(String(form.tools || '')),
      timeline: String(form.timeline || '').trim(),
      idealFor: String(form.idealFor || '').trim(),
      mediaUrl: String(form.mediaUrl || '').trim(),
      mediaType: form.mediaType === 'video' ? 'video' : 'image',
      sortOrder,
    };
  }
  if (section === 'testimonials') {
    return {
      author: String(form.author || '').trim(),
      role: String(form.role || '').trim(),
      company: String(form.company || '').trim(),
      avatar: String(form.avatar || '').trim(),
      rating: Number(form.rating) || 5,
      quote: String(form.quote || '').trim(),
      metrics: String(form.metrics || '').trim(),
      sortOrder,
    };
  }
  return {
    role: String(form.role || '').trim(),
    company: String(form.company || '').trim(),
    period: String(form.period || '').trim(),
    location: String(form.location || '').trim(),
    metrics: String(form.metrics || '').trim(),
    image: String(form.image || '').trim(),
    description: String(form.description || '').trim(),
    achievements: splitLines(String(form.achievements || '')),
    sortOrder,
  };
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  content,
  loading,
  error,
  storageMode,
  authRequired,
  isUnlocked,
  onUnlock,
  onLock,
  onRefresh,
  onCreate,
  onUpdate,
  onDelete,
  onSeedDefaults,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<FormState>({});
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Admin password unlock state
  const [passwordInput, setPasswordInput] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const activeSectionMeta = useMemo(
    () => SECTION_META.find((s) => s.key === activeTab) ?? null,
    [activeTab]
  );

  const activeItems = useMemo(() => {
    if (activeTab === 'sql_setup') return [];
    const list = content[activeTab];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }, [activeTab, content, searchQuery]);

  const showToast = (msg: string) => {
    setActionSuccess(msg);
    window.setTimeout(() => {
      setActionSuccess((current) => (current === msg ? null : current));
    }, 3200);
  };

  const openCreateDrawer = () => {
    if (activeTab === 'sql_setup') return;
    const nextOrder = content[activeTab].length + 1;
    setEditingId(null);
    setFormState(createEmptyForm(activeTab, nextOrder));
    setActionError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: CmsRecordMap[CmsSection]) => {
    if (activeTab === 'sql_setup') return;
    setEditingId(item.id);
    setFormState(recordToForm(activeTab, item));
    setActionError(null);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'sql_setup') return;
    setSaving(true);
    setActionError(null);

    try {
      const payload = formToPayload(activeTab, formState);
      if (editingId) {
        await onUpdate(activeTab, editingId, payload as Partial<CmsRecordMap[typeof activeTab]>);
        showToast(`Updated ${activeSectionMeta?.singular ?? 'item'} successfully.`);
      } else {
        await onCreate(
          activeTab,
          payload as Omit<CmsRecordMap[typeof activeTab], 'id'>
        );
        showToast(`Added new ${activeSectionMeta?.singular ?? 'item'} to database.`);
      }
      setDrawerOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (activeTab === 'sql_setup') return;
    setActionError(null);
    try {
      await onDelete(activeTab, id);
      setConfirmDeleteId(null);
      showToast(`Deleted ${activeSectionMeta?.singular ?? 'item'}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setSqlCopied(true);
      window.setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      setActionError('Unable to copy automatically — select the SQL block manually.');
    }
  };

  const handleSeed = async (overwrite: boolean) => {
    setSeeding(true);
    setActionError(null);
    try {
      await onSeedDefaults(overwrite);
      showToast(
        overwrite
          ? 'Restored all default portfolio records.'
          : 'Synced missing default records into database.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Database seed failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlocking(true);
    setUnlockError(null);
    const result = await onUnlock(passwordInput);
    setUnlocking(false);
    if (!result.ok) {
      setUnlockError(result.error || 'Invalid password.');
    } else {
      setPasswordInput('');
    }
  };

  const setField = (key: string, value: string | boolean | number) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
  };

  // Password gate when ADMIN_PASSWORD is enabled in Netlify / environment
  if (authRequired && !isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8">
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Website</span>
            </button>
            <span className="text-xs font-mono text-slate-500">CMS Access</span>
          </div>

          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sign in to Content Manager
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Enter your configured <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">ADMIN_PASSWORD</code> to create, edit, or delete database entries.
          </p>

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="cms-admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Admin Password
              </label>
              <input
                id="cms-admin-password"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#9929ea] focus:border-transparent"
              />
            </div>

            {unlockError && (
              <p className="text-xs font-medium text-red-600">{unlockError}</p>
            )}

            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {unlocking ? 'Verifying...' : 'Unlock Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* Left Sidebar (256px) */}
      <aside className="w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-display font-bold text-base tracking-tight text-slate-900 block truncate">
              Portfolio CMS
            </span>
            <span className="text-xs text-slate-500 block truncate">
              {storageMode === 'postgres' ? 'Netlify DB · PostgreSQL' : 'Local Preview Store'}
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToSite}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Site</span>
          </button>
        </div>

        <nav aria-label="Database collections" className="p-3 flex-1 space-y-1 overflow-x-auto lg:overflow-x-visible">
          <div className="flex lg:flex-col gap-1">
            {SECTION_META.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeTab === sec.key;
              const count = content[sec.key].length;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(sec.key);
                    setSearchQuery('');
                    setConfirmDeleteId(null);
                  }}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{sec.label}</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 mt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setActiveTab('sql_setup');
                setConfirmDeleteId(null);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'sql_setup'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Database className="w-4 h-4 shrink-0" />
              <span>Netlify DB SQL</span>
            </button>
          </div>
        </nav>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-slate-200">
          {authRequired && (
            <button
              type="button"
              onClick={onLock}
              className="w-full px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-left transition-colors cursor-pointer"
            >
              Lock Admin Session
            </button>
          )}
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Breadcrumbs + Primary Actions) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-500 whitespace-nowrap">Database</span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <h1 className="font-semibold text-slate-900 truncate">
              {activeTab === 'sql_setup' ? 'Netlify DB SQL Schema' : activeSectionMeta?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {activeTab !== 'sql_setup' && (
              <button
                type="button"
                onClick={openCreateDrawer}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add {activeSectionMeta?.singular}</span>
              </button>
            )}
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">
          {/* Feedback Banners */}
          {error && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-4">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void onRefresh()}
                className="text-xs font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {actionError && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-4">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Dismiss error"
                className="text-red-500 hover:text-red-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {actionSuccess && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {activeTab === 'sql_setup' ? (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Netlify DB (PostgreSQL) Setup
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Paste this SQL into your Netlify DB SQL editor to create all five tables and seed initial rows, or deploy directly and let the API initialize tables automatically.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleSeed(false)}
                      disabled={seeding}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {seeding ? 'Syncing...' : 'Seed Missing Rows'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {sqlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{sqlCopied ? 'Copied SQL' : 'Copy SQL'}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 pb-5 border-b border-slate-200">
                  <div>
                    <span className="font-semibold text-slate-900 block mb-1">
                      1. Automatic Netlify DB Link
                    </span>
                    Netlify DB injects <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">NETLIFY_DATABASE_URL</code> automatically into <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">netlify/functions/api.ts</code>.
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 block mb-1">
                      2. Run SQL Once (Optional)
                    </span>
                    Open Netlify Dashboard → Netlify DB → View and edit data → paste this SQL and click Run.
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 block mb-1">
                      3. Protect Admin Writes
                    </span>
                    Add <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">ADMIN_PASSWORD</code> in Netlify Site Settings → Environment variables to lock /admin edits.
                  </div>
                </div>

                <pre className="mt-5 p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-[480px] leading-relaxed">
                  {schemaSql}
                </pre>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Section Summary + Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {activeSectionMeta?.label}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {activeSectionMeta?.description}
                  </p>
                </div>

                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeSectionMeta?.label.toLowerCase()}...`}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#9929ea] focus:border-transparent"
                  />
                </div>
              </div>

              {/* Data Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {loading ? (
                  <div className="divide-y divide-slate-200">
                    {[1, 2, 3, 4].map((row) => (
                      <div key={row} className="px-5 py-4 flex items-center justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="h-4 w-1/3 bg-slate-200 rounded animate-pulse" />
                          <div className="h-3 w-2/3 bg-slate-100 rounded animate-pulse" />
                        </div>
                        <div className="h-8 w-24 bg-slate-100 rounded animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : activeItems.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-semibold text-slate-900">
                      {searchQuery
                        ? `No ${activeSectionMeta?.label.toLowerCase()} match "${searchQuery}".`
                        : `No ${activeSectionMeta?.label.toLowerCase()} in the database yet.`}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Create an entry to display it live on your website.
                    </p>
                    {!searchQuery && (
                      <button
                        type="button"
                        onClick={openCreateDrawer}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First {activeSectionMeta?.singular}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4 w-14 font-mono tabular-nums">#</th>
                          <th className="py-3 px-4">Item</th>
                          <th className="py-3 px-4 hidden md:table-cell">Details</th>
                          <th className="py-3 px-4 text-right w-40">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {activeItems.map((item) => {
                          const title =
                            activeTab === 'projects'
                              ? (item as ProjectRecord).title
                              : activeTab === 'services'
                              ? (item as ServiceRecord).title
                              : activeTab === 'testimonials'
                              ? (item as TestimonialRecord).author
                              : (item as ExperienceRecord).role;

                          const subtitle =
                            activeTab === 'projects'
                              ? `${(item as ProjectRecord).client} · ${(item as ProjectRecord).category}`
                              : activeTab === 'services'
                              ? `${(item as ServiceRecord).caption || 'Service'} · ${(item as ServiceRecord).timeline}`
                              : activeTab === 'testimonials'
                              ? `${(item as TestimonialRecord).role} · ${(item as TestimonialRecord).company}`
                              : `${(item as ExperienceRecord).company} · ${(item as ExperienceRecord).period}`;

                          const detail =
                            activeTab === 'projects'
                              ? (item as ProjectRecord).metrics
                              : activeTab === 'services'
                              ? (item as ServiceRecord).shortDesc
                              : activeTab === 'testimonials'
                              ? (item as TestimonialRecord).quote
                              : (item as ExperienceRecord).metrics;

                          const isConfirming = confirmDeleteId === item.id;

                          return (
                            <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums align-top">
                                {item.sortOrder}
                              </td>
                              <td className="py-3.5 px-4 align-top max-w-md">
                                <div className="font-semibold text-slate-900 leading-snug">
                                  {title}
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {subtitle}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 hidden md:table-cell align-top max-w-sm">
                                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                  {detail}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-right align-top whitespace-nowrap">
                                {isConfirming ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => void handleDelete(item.id)}
                                      className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditDrawer(item)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(item.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit Slide-Over Drawer */}
      {drawerOpen && activeTab !== 'sql_setup' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cms-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col shadow-2xl">
            <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <h2 id="cms-drawer-title" className="text-base font-bold text-slate-900">
                {editingId
                  ? `Edit ${activeSectionMeta?.singular}`
                  : `Add ${activeSectionMeta?.singular}`}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close editor"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              {activeTab === 'projects' && (
                <>
                  <FormInput
                    label="Project Title"
                    required
                    value={String(formState.title ?? '')}
                    onChange={(v) => setField('title', v)}
                    placeholder="e.g. ScaleSaaS — Autonomous AI Content Machine"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label="Client Name"
                      required
                      value={String(formState.client ?? '')}
                      onChange={(v) => setField('client', v)}
                      placeholder="e.g. CloudScale AI"
                    />
                    <FormInput
                      label="Category"
                      required
                      value={String(formState.category ?? '')}
                      onChange={(v) => setField('category', v)}
                      placeholder="AI Automation, Visual Design..."
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <FormInput
                        label="Headline Metrics"
                        value={String(formState.metrics ?? '')}
                        onChange={(v) => setField('metrics', v)}
                        placeholder="e.g. 4.2M Views · 28 Hours Saved / Week"
                      />
                    </div>
                    <FormInput
                      label="Sort Order"
                      type="number"
                      value={String(formState.sortOrder ?? 1)}
                      onChange={(v) => setField('sortOrder', Number(v))}
                    />
                  </div>
                  <FormInput
                    label="Cover Image URL"
                    value={String(formState.image ?? '')}
                    onChange={(v) => setField('image', v)}
                    placeholder="/src/assets/images/... or https://..."
                  />
                  <FormInput
                    label="Tags (comma-separated)"
                    value={String(formState.tags ?? '')}
                    onChange={(v) => setField('tags', v)}
                    placeholder="AI Automation, Make.com, SaaS Growth"
                  />
                  <FormTextarea
                    label="Summary Description"
                    rows={3}
                    value={String(formState.description ?? '')}
                    onChange={(v) => setField('description', v)}
                  />
                  <FormTextarea
                    label="The Challenge"
                    rows={2}
                    value={String(formState.challenge ?? '')}
                    onChange={(v) => setField('challenge', v)}
                  />
                  <FormTextarea
                    label="Strategy & Solution"
                    rows={2}
                    value={String(formState.solution ?? '')}
                    onChange={(v) => setField('solution', v)}
                  />
                  <FormTextarea
                    label="Verifiable Results (one per line)"
                    rows={3}
                    value={String(formState.results ?? '')}
                    onChange={(v) => setField('results', v)}
                  />
                </>
              )}

              {activeTab === 'services' && (
                <>
                  <FormInput
                    label="Service Title"
                    required
                    value={String(formState.title ?? '')}
                    onChange={(v) => setField('title', v)}
                    placeholder="e.g. AI Tools & Workflow Automation"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label="Card Tab Caption"
                      required
                      value={String(formState.caption ?? '')}
                      onChange={(v) => setField('caption', v)}
                      placeholder="e.g. Autonomous Engine"
                    />
                    <FormInput
                      label="Sort Order"
                      type="number"
                      value={String(formState.sortOrder ?? 1)}
                      onChange={(v) => setField('sortOrder', Number(v))}
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.highlighted)}
                      onChange={(e) => setField('highlighted', e.target.checked)}
                      className="rounded border-slate-300 text-slate-900 focus:ring-[#9929ea]"
                    />
                    <span>Mark as Popular / Highlighted service</span>
                  </label>
                  <FormTextarea
                    label="Short Card Description"
                    required
                    rows={2}
                    value={String(formState.shortDesc ?? '')}
                    onChange={(v) => setField('shortDesc', v)}
                  />
                  <FormTextarea
                    label="Full Scope Description"
                    rows={3}
                    value={String(formState.fullDesc ?? '')}
                    onChange={(v) => setField('fullDesc', v)}
                  />
                  <FormTextarea
                    label="Deliverables (one per line)"
                    rows={4}
                    value={String(formState.deliverables ?? '')}
                    onChange={(v) => setField('deliverables', v)}
                  />
                  <FormInput
                    label="Tools & Stack (comma-separated)"
                    value={String(formState.tools ?? '')}
                    onChange={(v) => setField('tools', v)}
                    placeholder="Make.com, OpenAI API, Figma"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <FormInput
                        label="Card Media URL (Image or Video)"
                        value={String(formState.mediaUrl ?? '')}
                        onChange={(v) => {
                          setField('mediaUrl', v);
                          if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(v.trim())) {
                            setField('mediaType', 'video');
                          }
                        }}
                        placeholder="/src/assets/images/... or https://.../clip.mp4"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Media Type
                      </label>
                      <select
                        value={String(formState.mediaType ?? 'image')}
                        onChange={(e) => setField('mediaType', e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#9929ea] focus:border-transparent"
                      >
                        <option value="image">Image</option>
                        <option value="video">Video</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label="Timeline"
                      value={String(formState.timeline ?? '')}
                      onChange={(v) => setField('timeline', v)}
                      placeholder="e.g. 2–3 Week Build"
                    />
                    <FormInput
                      label="Ideal For"
                      value={String(formState.idealFor ?? '')}
                      onChange={(v) => setField('idealFor', v)}
                      placeholder="Founders & lean teams"
                    />
                  </div>
                </>
              )}

              {activeTab === 'testimonials' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label="Client Name"
                      required
                      value={String(formState.author ?? '')}
                      onChange={(v) => setField('author', v)}
                      placeholder="e.g. Sarah Chen"
                    />
                    <FormInput
                      label="Role / Title"
                      required
                      value={String(formState.role ?? '')}
                      onChange={(v) => setField('role', v)}
                      placeholder="e.g. Founder & CEO"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <FormInput
                        label="Company"
                        required
                        value={String(formState.company ?? '')}
                        onChange={(v) => setField('company', v)}
                        placeholder="e.g. Apex Systems"
                      />
                    </div>
                    <FormInput
                      label="Sort Order"
                      type="number"
                      value={String(formState.sortOrder ?? 1)}
                      onChange={(v) => setField('sortOrder', Number(v))}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <FormInput
                        label="Avatar Image URL"
                        value={String(formState.avatar ?? '')}
                        onChange={(v) => setField('avatar', v)}
                        placeholder="https://... or /assets/..."
                      />
                    </div>
                    <FormInput
                      label="Rating (1–5)"
                      type="number"
                      value={String(formState.rating ?? 5)}
                      onChange={(v) => setField('rating', Number(v))}
                    />
                  </div>
                  <FormInput
                    label="Outcome Metric"
                    value={String(formState.metrics ?? '')}
                    onChange={(v) => setField('metrics', v)}
                    placeholder="e.g. +410% Qualified Inbound"
                  />
                  <FormTextarea
                    label="Testimonial Quote"
                    required
                    rows={4}
                    value={String(formState.quote ?? '')}
                    onChange={(v) => setField('quote', v)}
                  />
                </>
              )}

              {activeTab === 'experiences' && (
                <>
                  <FormInput
                    label="Role / Position"
                    required
                    value={String(formState.role ?? '')}
                    onChange={(v) => setField('role', v)}
                    placeholder="e.g. Lead Social Media Strategist & AI Specialist"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label="Company"
                      required
                      value={String(formState.company ?? '')}
                      onChange={(v) => setField('company', v)}
                      placeholder="e.g. Apex Scale"
                    />
                    <FormInput
                      label="Period"
                      required
                      value={String(formState.period ?? '')}
                      onChange={(v) => setField('period', v)}
                      placeholder="e.g. 2022 – Present"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <FormInput
                        label="Location"
                        value={String(formState.location ?? '')}
                        onChange={(v) => setField('location', v)}
                        placeholder="Remote / New York"
                      />
                    </div>
                    <FormInput
                      label="Sort Order"
                      type="number"
                      value={String(formState.sortOrder ?? 1)}
                      onChange={(v) => setField('sortOrder', Number(v))}
                    />
                  </div>
                  <FormInput
                    label="Headline Metrics"
                    value={String(formState.metrics ?? '')}
                    onChange={(v) => setField('metrics', v)}
                    placeholder="e.g. 15M+ Organic Views · 35+ Brands Scaled"
                  />
                  <FormInput
                    label="Showcase Image URL"
                    value={String(formState.image ?? '')}
                    onChange={(v) => setField('image', v)}
                    placeholder="/src/assets/images/..."
                  />
                  <FormTextarea
                    label="Role Description"
                    required
                    rows={3}
                    value={String(formState.description ?? '')}
                    onChange={(v) => setField('description', v)}
                  />
                  <FormTextarea
                    label="Key Achievements (one per line)"
                    rows={3}
                    value={String(formState.achievements ?? '')}
                    onChange={(v) => setField('achievements', v)}
                  />
                </>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5 sticky bottom-0 bg-white pb-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface FormInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
}

const FormInput: React.FC<FormInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = 'text',
}) => (
  <div>
    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    <input
      type={type}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#9929ea] focus:border-transparent"
    />
  </div>
);

interface FormTextareaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  required?: boolean;
}

const FormTextarea: React.FC<FormTextareaProps> = ({
  label,
  value,
  onChange,
  rows = 3,
  required,
}) => (
  <div>
    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    <textarea
      rows={rows}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#9929ea] focus:border-transparent"
    />
  </div>
);
