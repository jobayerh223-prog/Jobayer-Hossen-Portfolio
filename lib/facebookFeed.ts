export const DEFAULT_FACEBOOK_PAGE_URL = 'https://www.facebook.com/jobayerhossenmunna';
export const DEFAULT_SOCIABLEKIT_WIDGET_ID = '25732658';

export interface FacebookPostItem {
  id: string;
  title: string;
  message: string;
  createdTime: string;
  formattedDate: string;
  permalinkUrl: string;
  embedUrl: string;
  image: string | null;
  fallbackImage: string | null;
  images: string[];
  videoUrl: string | null;
  authorName: string;
  authorAvatar: string | null;
  mediaType: 'video' | 'album' | 'photo' | 'status';
}

export interface FacebookFeedResponse {
  mode: 'sociablekit' | 'unconfigured';
  pageUrl: string;
  posts: FacebookPostItem[];
  syncedAt: string;
  error?: string;
}

export function extractSociableKitWidgetId(input: string): string {
  const cleaned = input.trim().replace(/^['"]+|['"]+$/g, '').trim();
  if (!cleaned) return '';
  const iframeMatch = cleaned.match(/\/iframe\/(\d+)/i);
  if (iframeMatch?.[1]) return iframeMatch[1];
  const feedMatch = cleaned.match(/\/feed\/(\d+)\.json/i);
  if (feedMatch?.[1]) return feedMatch[1];
  const numericMatch = cleaned.match(/^(\d+)$/);
  return numericMatch?.[1] ?? '';
}

export function resolveSociableKitWidgetId(input?: string | null): string {
  return extractSociableKitWidgetId(input ?? '') || DEFAULT_SOCIABLEKIT_WIDGET_ID;
}

export function buildSociableKitIframeUrl(widgetId: string = DEFAULT_SOCIABLEKIT_WIDGET_ID): string {
  const resolved = resolveSociableKitWidgetId(widgetId);
  return `https://widgets.sociablekit.com/facebook-page-posts/iframe/${encodeURIComponent(resolved)}`;
}

export function buildFacebookPostEmbedUrl(permalinkUrl: string, width = 500): string {
  const params = new URLSearchParams({
    href: permalinkUrl,
    show_text: 'true',
    width: String(width),
  });
  return `https://www.facebook.com/plugins/post.php?${params.toString()}`;
}

export function formatFacebookDate(isoOrDate: string): string {
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function extractPostTitle(message: string, fallback: string): string {
  const source = (message || fallback || 'Facebook Update').trim();
  const firstLine = source.split(/\r?\n/)[0]?.trim() || source;
  const sentenceMatch = firstLine.match(/^(.{18,95}?[.!?])(?:\s|$)/);
  const candidate = sentenceMatch ? sentenceMatch[1].trim() : firstLine;
  return candidate.length > 92 ? `${candidate.slice(0, 89).trim()}...` : candidate;
}

interface RawSociableKitPost {
  id?: string | number;
  post_id?: string | number;
  message?: string;
  description?: string;
  story?: string;
  caption?: string;
  facebook_link?: string;
  full_picture?: string;
  thumbnail_url?: string;
  picture_large?: string;
  images?: string[] | string;
  image_urls?: string[] | string;
  media_attachments?: Array<string | { thumbnail?: string; url?: string }>;
  video_url?: string;
  created_time?: string;
  post_date?: string;
  post_date_time?: string;
  profile_name?: string;
  page_name?: string;
  name?: string;
  user_profile?: string;
  profile_picture?: string;
}

interface RawSociableKitPayload {
  bio?: {
    name?: string;
    link?: string;
    picture?: { data?: { url?: string } };
  };
  posts?: RawSociableKitPost[];
}

function normalizeUrlList(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((entry) => {
      if (typeof entry === 'string') return entry.trim();
      if (entry && typeof entry === 'object') {
        const obj = entry as { thumbnail?: string; url?: string };
        return String(obj.thumbnail || obj.url || '').trim();
      }
      return '';
    })
    .filter((url) => url.startsWith('http://') || url.startsWith('https://'));
}

export function parseSociableKitFeed(
  raw: unknown,
  fallbackPageUrl: string = DEFAULT_FACEBOOK_PAGE_URL
): FacebookPostItem[] {
  if (!raw || typeof raw !== 'object') return [];
  const payload = raw as RawSociableKitPayload;
  const rawPosts = Array.isArray(payload.posts) ? payload.posts : [];
  const bioName = payload.bio?.name?.trim() || 'Jobayer Hossen';
  const bioAvatar = payload.bio?.picture?.data?.url?.trim() || null;

  return rawPosts
    .slice(0, 30)
    .map((item, idx): FacebookPostItem | null => {
      const permalinkUrl = String(item.facebook_link || payload.bio?.link || fallbackPageUrl).trim();
      const message = String(item.message || item.description || item.story || item.caption || '').trim();
      const cachedImages = normalizeUrlList(item.image_urls);
      const fbImages = normalizeUrlList(item.images);
      const attachmentImages = normalizeUrlList(item.media_attachments);
      const singleImageCandidates = [
        item.full_picture,
        item.thumbnail_url,
        item.picture_large,
      ]
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.startsWith('http://') || v.startsWith('https://'));

      const images =
        cachedImages.length > 0
          ? cachedImages
          : fbImages.length > 0
          ? fbImages
          : attachmentImages.length > 0
          ? attachmentImages
          : singleImageCandidates;

      const image = images[0] || singleImageCandidates[0] || null;
      const fallbackCandidates = [
        ...fbImages,
        ...attachmentImages,
        ...singleImageCandidates,
        ...cachedImages,
      ].filter((url) => url !== image);
      const fallbackImage = fallbackCandidates[0] || null;

      const videoUrl =
        typeof item.video_url === 'string' &&
        (item.video_url.startsWith('http://') || item.video_url.startsWith('https://'))
          ? item.video_url.trim()
          : null;

      if (!message && !image && !videoUrl) return null;

      const createdTime = String(
        item.created_time || item.post_date_time || item.post_date || new Date().toISOString()
      );
      const mediaType: FacebookPostItem['mediaType'] = videoUrl
        ? 'video'
        : images.length > 1
        ? 'album'
        : image
        ? 'photo'
        : 'status';

      const id = String(item.post_id || item.id || `sk-${idx}-${createdTime}`);

      return {
        id,
        title: extractPostTitle(message, item.caption || item.story || 'Facebook Update'),
        message: message || 'View the latest post directly on Facebook.',
        createdTime,
        formattedDate: formatFacebookDate(createdTime),
        permalinkUrl,
        embedUrl: buildFacebookPostEmbedUrl(permalinkUrl, 500),
        image,
        fallbackImage,
        images,
        videoUrl,
        authorName: String(item.profile_name || item.page_name || item.name || bioName).trim(),
        authorAvatar:
          (typeof item.user_profile === 'string' && item.user_profile.trim()) ||
          (typeof item.profile_picture === 'string' && item.profile_picture.trim()) ||
          bioAvatar,
        mediaType,
      };
    })
    .filter((post): post is FacebookPostItem => post !== null);
}

let cachedFeed: { widgetId: string; expiresAt: number; payload: FacebookFeedResponse } | null = null;
const CACHE_TTL_MS = 60_000;
const STORAGE_KEY_PREFIX = 'sk_facebook_feed_v1_';

function readStoredFeed(widgetId: string): FacebookFeedResponse | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${widgetId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FacebookFeedResponse;
    if (parsed && Array.isArray(parsed.posts) && parsed.posts.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore storage errors (private browsing / quota)
  }
  return null;
}

function writeStoredFeed(widgetId: string, payload: FacebookFeedResponse): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${widgetId}`, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function buildFeedCandidateUrls(
  widgetId: string,
  forceRefresh: boolean,
  includeSameOriginProxy: boolean
): string[] {
  const encodedId = encodeURIComponent(widgetId);
  const cacheBust = forceRefresh ? `?t=${Date.now()}` : '';
  const urls: string[] = [];
  if (includeSameOriginProxy) {
    urls.push(`/facebook-feed/${encodedId}.json${cacheBust}`);
  }
  urls.push(`https://data.accentapi.com/feed/${encodedId}.json${cacheBust}`);
  return urls;
}

async function tryFetchSociableKitUrl(
  url: string,
  forceRefresh: boolean,
  fetchImpl: typeof fetch
): Promise<{ payload: FacebookFeedResponse } | { error: string }> {
  try {
    const init: RequestInit = url.startsWith('http')
      ? {
          method: 'GET',
          mode: 'cors',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          cache: forceRefresh ? 'no-store' : 'default',
        }
      : {
          method: 'GET',
          cache: forceRefresh ? 'no-store' : 'default',
        };

    const response = await fetchImpl(url, init);
    if (!response.ok) {
      return { error: `Feed endpoint returned status ${response.status}` };
    }

    const text = await response.text();
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      return { error: 'Feed endpoint returned non-JSON content' };
    }

    const rawJson = JSON.parse(trimmed) as RawSociableKitPayload;
    if (!rawJson || typeof rawJson !== 'object' || !Array.isArray(rawJson.posts)) {
      return { error: 'Feed response missing posts array' };
    }

    const resolvedPageUrl = rawJson.bio?.link?.trim() || DEFAULT_FACEBOOK_PAGE_URL;
    const posts = parseSociableKitFeed(rawJson, resolvedPageUrl);
    if (posts.length === 0) {
      return { error: 'Feed returned zero posts' };
    }

    return {
      payload: {
        mode: 'sociablekit',
        pageUrl: resolvedPageUrl,
        posts,
        syncedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unable to reach SociableKIT feed',
    };
  }
}

export async function fetchFacebookFeed(
  forceRefresh = false,
  widgetConfig: string = DEFAULT_SOCIABLEKIT_WIDGET_ID,
  fetchImpl: typeof fetch = fetch
): Promise<FacebookFeedResponse> {
  const widgetId = extractSociableKitWidgetId(widgetConfig);

  if (!widgetId) {
    return {
      mode: 'unconfigured',
      pageUrl: DEFAULT_FACEBOOK_PAGE_URL,
      posts: [],
      syncedAt: new Date().toISOString(),
    };
  }

  if (
    !forceRefresh &&
    cachedFeed &&
    cachedFeed.widgetId === widgetId &&
    Date.now() < cachedFeed.expiresAt
  ) {
    return cachedFeed.payload;
  }

  const isBrowser = typeof window !== 'undefined' && typeof window.location !== 'undefined';
  const candidateUrls = buildFeedCandidateUrls(widgetId, forceRefresh, isBrowser);
  let lastError = 'Unable to reach SociableKIT feed';

  for (const url of candidateUrls) {
    const result = await tryFetchSociableKitUrl(url, forceRefresh, fetchImpl);
    if ('payload' in result) {
      cachedFeed = {
        widgetId,
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload: result.payload,
      };
      writeStoredFeed(widgetId, result.payload);
      return result.payload;
    }
    lastError = result.error;
  }

  const stored = readStoredFeed(widgetId);
  if (stored) {
    return stored;
  }

  return {
    mode: 'unconfigured',
    pageUrl: DEFAULT_FACEBOOK_PAGE_URL,
    posts: [],
    syncedAt: new Date().toISOString(),
    error: lastError,
  };
}
