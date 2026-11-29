import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_FACEBOOK_PAGE_ID,
  FACEBOOK_PAGE_URL,
  FACEBOOK_PAGE_USERNAME,
  type FacebookPageProfile,
  type FacebookPostsResponse,
  type FacebookPublicPost,
} from '../utils/facebookFeed.ts';

const DEFAULT_FACEBOOK_PAGE: FacebookPageProfile = {
  name: 'JH. Munna',
  username: FACEBOOK_PAGE_USERNAME,
  pageId: DEFAULT_FACEBOOK_PAGE_ID,
  url: FACEBOOK_PAGE_URL,
  followersText: 'Public Page',
  avatarUrl: '',
};

export function useFacebookPosts() {
  const [page, setPage] = useState<FacebookPageProfile>(DEFAULT_FACEBOOK_PAGE);
  const [posts, setPosts] = useState<FacebookPublicPost[]>([]);
  const [source, setSource] = useState<'graph-api' | 'feed' | 'page-meta'>('page-meta');
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = forceRefresh ? '/api/facebook/posts?refresh=1' : '/api/facebook/posts';
      const res = await fetch(endpoint, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch Facebook posts (${res.status})`);
      }
      const payload = (await res.json()) as FacebookPostsResponse;
      if (payload.page) {
        setPage(payload.page);
      }
      setPosts(Array.isArray(payload.posts) ? payload.posts : []);
      setSource(payload.source || 'page-meta');
      setFetchedAt(payload.fetchedAt || new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Facebook feed endpoint');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts(false);
  }, [loadPosts]);

  const refresh = useCallback(() => {
    void loadPosts(true);
  }, [loadPosts]);

  return {
    page,
    posts,
    source,
    fetchedAt,
    loading,
    error,
    refresh,
  };
}
