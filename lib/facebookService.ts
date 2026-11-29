import {
  DEFAULT_FACEBOOK_PAGE_ID,
  FACEBOOK_PAGE_URL,
  FACEBOOK_PAGE_USERNAME,
  isSafePublicFeedUrl,
  parseFacebookFeedPayload,
  parseFacebookGraphPosts,
  parseFacebookPagePluginMeta,
  type FacebookPageProfile,
  type FacebookPostsResponse,
} from '../src/utils/facebookFeed.ts';

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedResult: { expiresAt: number; payload: FacebookPostsResponse } | null = null;

function getDefaultProfile(pageUrl: string, pageId: string): FacebookPageProfile {
  return {
    name: 'JH. Munna',
    username: FACEBOOK_PAGE_USERNAME,
    pageId,
    url: pageUrl,
    followersText: 'Public Facebook Page',
    avatarUrl: '',
  };
}

async function fetchLivePageMeta(pageUrl: string, fallbackPageId: string): Promise<FacebookPageProfile> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const pluginUrl = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
      pageUrl
    )}&tabs=timeline&width=500&height=600&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`;
    const res = await fetch(pluginUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return getDefaultProfile(pageUrl, fallbackPageId);
    const html = await res.text();
    return parseFacebookPagePluginMeta(html, pageUrl);
  } catch {
    return getDefaultProfile(pageUrl, fallbackPageId);
  } finally {
    clearTimeout(timer);
  }
}

export async function getLiveFacebookPosts(forceRefresh = false): Promise<FacebookPostsResponse> {
  if (!forceRefresh && cachedResult && Date.now() < cachedResult.expiresAt) {
    return cachedResult.payload;
  }

  const pageUrl = process.env.FACEBOOK_PAGE_URL?.trim() || FACEBOOK_PAGE_URL;
  const configuredPageId = process.env.FACEBOOK_PAGE_ID?.trim() || DEFAULT_FACEBOOK_PAGE_ID;
  const pageAccessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim() || '';
  const feedUrl = process.env.FACEBOOK_FEED_URL?.trim() || '';

  const pageMeta = await fetchLivePageMeta(pageUrl, configuredPageId);
  const pageId = configuredPageId || pageMeta.pageId || DEFAULT_FACEBOOK_PAGE_ID;

  // 1. Official Meta Graph API (real-time public page posts)
  if (pageAccessToken) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const fields =
        'id,message,story,created_time,permalink_url,full_picture,attachments{title,description,url,media},shares,likes.summary(true),comments.summary(true)';
      const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(
        pageId
      )}/published_posts?fields=${encodeURIComponent(fields)}&limit=10&access_token=${encodeURIComponent(
        pageAccessToken
      )}`;
      const res = await fetch(graphUrl, { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        const posts = parseFacebookGraphPosts(json, pageUrl);
        const payload: FacebookPostsResponse = {
          page: pageMeta,
          posts,
          source: 'graph-api',
          fetchedAt: new Date().toISOString(),
        };
        cachedResult = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
        return payload;
      }
    } catch {
      // Fall through to RSS/JSON feed or live page metadata
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. Public RSS / Atom / JSON Feed URL (RSS.app, FetchRSS, SociableKIT, etc.)
  if (feedUrl && isSafePublicFeedUrl(feedUrl)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(feedUrl, {
        signal: controller.signal,
        headers: {
          Accept:
            'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.8',
          'User-Agent': 'Portfolio-Facebook-Feed/1.0',
        },
      });
      if (res.ok) {
        const rawText = await res.text();
        const posts = parseFacebookFeedPayload(rawText, pageUrl).slice(0, 12);
        const payload: FacebookPostsResponse = {
          page: pageMeta,
          posts,
          source: 'feed',
          fetchedAt: new Date().toISOString(),
        };
        cachedResult = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
        return payload;
      }
    } catch {
      // Fall through to live page metadata
    } finally {
      clearTimeout(timer);
    }
  }

  // 3. Live Facebook Page Metadata (always live from facebook.com/jobayerhossenmunna)
  const payload: FacebookPostsResponse = {
    page: pageMeta,
    posts: [],
    source: 'page-meta',
    fetchedAt: new Date().toISOString(),
  };
  cachedResult = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
  return payload;
}
