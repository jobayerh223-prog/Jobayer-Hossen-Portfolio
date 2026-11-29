import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SITE_CONTENT } from '../../lib/defaultContent.ts';
import type {
  CmsRecordMap,
  CmsSection,
  SiteContentData,
  SiteContentResponse,
} from '../types/cms.ts';

const ADMIN_PASS_STORAGE_KEY = 'portfolio_cms_admin_token';

function readStoredPassword(): string {
  try {
    return window.sessionStorage.getItem(ADMIN_PASS_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function writeStoredPassword(password: string): void {
  try {
    if (password) {
      window.sessionStorage.setItem(ADMIN_PASS_STORAGE_KEY, password);
    } else {
      window.sessionStorage.removeItem(ADMIN_PASS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function useSiteContent() {
  const [content, setContent] = useState<SiteContentData>(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<'postgres' | 'local'>('local');
  const [authRequired, setAuthRequired] = useState<boolean>(false);
  const [adminPassword, setAdminPassword] = useState<string>(() =>
    typeof window !== 'undefined' ? readStoredPassword() : ''
  );
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);

  const fetchContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/content', {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Failed to load content (${res.status})`);
      }
      const payload = (await res.json()) as SiteContentResponse;
      setContent(payload.data);
      setStorageMode(payload.storage);
      setAuthRequired(payload.authRequired);
      if (!payload.authRequired) {
        setIsUnlocked(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach content API';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchContent();
  }, [fetchContent]);

  // Auto-verify stored password if auth is required
  useEffect(() => {
    if (!authRequired) {
      setIsUnlocked(true);
      return;
    }
    if (!adminPassword) {
      setIsUnlocked(false);
      return;
    }
    let cancelled = false;
    fetch('/api/admin/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': adminPassword,
      },
      body: JSON.stringify({ password: adminPassword }),
    })
      .then((res) => {
        if (!cancelled) setIsUnlocked(res.ok);
      })
      .catch(() => {
        if (!cancelled) setIsUnlocked(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authRequired, adminPassword]);

  const unlockAdmin = useCallback(async (password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        return { ok: false, error: 'Incorrect admin password.' };
      }
      writeStoredPassword(password);
      setAdminPassword(password);
      setIsUnlocked(true);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to verify password.',
      };
    }
  }, []);

  const lockAdmin = useCallback(() => {
    writeStoredPassword('');
    setAdminPassword('');
    if (authRequired) {
      setIsUnlocked(false);
    }
  }, [authRequired]);

  const buildAuthHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (adminPassword) {
      headers['x-admin-password'] = adminPassword;
    }
    return headers;
  }, [adminPassword]);

  const createItem = useCallback(
    async <S extends CmsSection>(
      section: S,
      payload: Omit<CmsRecordMap[S], 'id'> & { id?: string }
    ): Promise<CmsRecordMap[S]> => {
      const res = await fetch(`/api/content/${section}`, {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) setIsUnlocked(false);
        throw new Error(body.error || 'Failed to create record.');
      }
      const created = body.item as CmsRecordMap[S];
      setContent((prev) => ({
        ...prev,
        [section]: [...prev[section], created].sort((a, b) => a.sortOrder - b.sortOrder),
      }));
      return created;
    },
    [buildAuthHeaders]
  );

  const updateItem = useCallback(
    async <S extends CmsSection>(
      section: S,
      id: string,
      payload: Partial<CmsRecordMap[S]>
    ): Promise<CmsRecordMap[S]> => {
      const res = await fetch(`/api/content/${section}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: buildAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) setIsUnlocked(false);
        throw new Error(body.error || 'Failed to update record.');
      }
      const updated = body.item as CmsRecordMap[S];
      setContent((prev) => ({
        ...prev,
        [section]: prev[section]
          .map((item) => (item.id === id ? updated : item))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }));
      return updated;
    },
    [buildAuthHeaders]
  );

  const deleteItem = useCallback(
    async (section: CmsSection, id: string): Promise<void> => {
      const res = await fetch(`/api/content/${section}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildAuthHeaders(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) setIsUnlocked(false);
        throw new Error(body.error || 'Failed to delete record.');
      }
      setContent((prev) => ({
        ...prev,
        [section]: prev[section].filter((item) => item.id !== id),
      }));
    },
    [buildAuthHeaders]
  );

  const seedDefaults = useCallback(
    async (overwrite = false): Promise<void> => {
      const res = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: JSON.stringify({ overwrite }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) setIsUnlocked(false);
        throw new Error(body.error || 'Failed to seed database.');
      }
      setContent(body.data as SiteContentData);
    },
    [buildAuthHeaders]
  );

  return {
    content,
    loading,
    error,
    storageMode,
    authRequired,
    isUnlocked,
    refresh: fetchContent,
    unlockAdmin,
    lockAdmin,
    createItem,
    updateItem,
    deleteItem,
    seedDefaults,
  };
}
