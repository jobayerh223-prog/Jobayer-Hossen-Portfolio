export const DEFAULT_FACEBOOK_PAGE_URL = 'https://www.facebook.com/jobayerhossenmunna';
export const DEFAULT_FACEBOOK_PAGE_ID = 'jobayerhossenmunna';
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
  images: string[];
  videoUrl: string | null;
  authorName: string;
  authorAvatar: string | null;
  mediaType: 'video' | 'album' | 'photo' | 'status';
}

export interface FacebookFeedResponse {
  mode: 'sociablekit' | 'graph_api' | 'rss_feed' | 'unconfigured';
  pageUrl: string;
  posts: FacebookPostItem[];
  syncedAt: string;
  error?: string;
}

export function extractSociableKitWidgetId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const iframeMatch = trimmed.match(/\/iframe\/(\d+)/i);
  if (iframeMatch?.[1]) return iframeMatch[1];
  const feedMatch = trimmed.match(/\/feed\/(\d+)\.json/i);
  if (feedMatch?.[1]) return feedMatch[1];
  const numericMatch = trimmed.match(/^(\d+)$/);
  return numericMatch?.[1] ?? '';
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

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function extractPostTitle(message: string, fallback: string): string {
  const source = (message || fallback || 'Facebook Update').trim();
  const firstLine = source.split(/\r?\n/)[0]?.trim() || source;
  // Prefer the first crisp sentence if the opening line is a long paragraph
  const sentenceMatch = firstLine.match(/^(.{18,95}?[.!?])(?:\s|$)/);
  const candidate = sentenceMatch ? sentenceMatch[1].trim() : firstLine;
  return candidate.length > 92 ? `${candidate.slice(0, 89).trim()}...` : candidate;
}

interface RawSociableKitPost {
  id?: string | number;
  post_id?: string | number;
  type?: string;
  status_type?: string;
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

function extractXmlTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? match[1].trim() : '';
}

function extractXmlAttr(block: string, tagName: string, attrName: string): string | null {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagRegex = new RegExp(`<${escaped}\\s+([^>]+)>`, 'gi');
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(block)) !== null) {
    const attrs = match[1];
    const attrMatch = attrs.match(new RegExp(`${attrName}=["']([^"']+)["']`, 'i'));
    if (attrMatch?.[1]) {
      return decodeHtmlEntities(attrMatch[1].trim());
    }
  }
  return null;
}

function extractImageFromHtml(html: string): string | null {
  const decoded = decodeHtmlEntities(html);
  const match = decoded.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] ? match[1].trim() : null;
}

interface JsonFeedItem {
  id?: string;
  url?: string;
  title?: string;
  content_text?: string;
  content_html?: string;
  summary?: string;
  image?: string;
  banner_image?: string;
  date_published?: string;
  attachments?: Array<{ url?: string; mime_type?: string }>;
}

export function parseFacebookRssFeed(
  rawBody: string,
  fallbackPageUrl: string = DEFAULT_FACEBOOK_PAGE_URL
): FacebookPostItem[] {
  const trimmed = rawBody.trim();
  if (!trimmed) return [];

  // 1. JSON Feed support (e.g. RSS.app JSON feed)
  if (trimmed.startsWith('{')) {
    try {
      const json = JSON.parse(trimmed) as { items?: JsonFeedItem[] };
      const items = Array.isArray(json.items) ? json.items : [];
      return items
        .filter((item) => Boolean(item.url || item.id))
        .slice(0, 12)
        .map((item, idx) => {
          const permalinkUrl = String(item.url || fallbackPageUrl);
          const rawText =
            item.content_text ||
            item.summary ||
            (item.content_html ? stripHtmlTags(item.content_html) : '') ||
            item.title ||
            '';
          const message = rawText.trim() || 'View the latest post directly on Facebook.';
          const title = extractPostTitle(item.title ? stripHtmlTags(item.title) : message, message);
          const createdTime = String(item.date_published || new Date().toISOString());
          const attachmentImage = item.attachments?.find((a) =>
            a.mime_type?.startsWith('image/')
          )?.url;
          const image =
            item.image ||
            item.banner_image ||
            attachmentImage ||
            (item.content_html ? extractImageFromHtml(item.content_html) : null) ||
            null;

          return {
            id: String(item.id || `rss-json-${idx}-${permalinkUrl}`),
            title,
            message,
            createdTime,
            formattedDate: formatFacebookDate(createdTime),
            permalinkUrl,
            embedUrl: buildFacebookPostEmbedUrl(permalinkUrl, 500),
            image,
            images: image ? [image] : [],
            videoUrl: null,
            authorName: 'Jobayer Hossen',
            authorAvatar: null,
            mediaType: image ? 'photo' : 'status',
          };
        });
    } catch {
      return [];
    }
  }

  // 2. RSS 2.0 (<item>) or Atom (<entry>) XML support
  const isAtom = !/<item[\s>]/i.test(trimmed) && /<entry[\s>]/i.test(trimmed);
  const blockRegex = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const posts: FacebookPostItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(trimmed)) !== null && posts.length < 12) {
    const block = match[1];
    const rawTitle = extractXmlTag(block, 'title');
    const rawDesc =
      extractXmlTag(block, 'content:encoded') ||
      extractXmlTag(block, 'description') ||
      extractXmlTag(block, 'content') ||
      extractXmlTag(block, 'summary');
    const rawLink = isAtom
      ? extractXmlAttr(block, 'link', 'href') || extractXmlTag(block, 'link')
      : extractXmlTag(block, 'link');
    const rawGuid = extractXmlTag(block, 'guid') || extractXmlTag(block, 'id');
    const rawDate =
      extractXmlTag(block, 'pubDate') ||
      extractXmlTag(block, 'published') ||
      extractXmlTag(block, 'updated') ||
      extractXmlTag(block, 'dc:date');

    const permalinkUrl = decodeHtmlEntities(rawLink || rawGuid || fallbackPageUrl).trim();
    if (!permalinkUrl) continue;

    const cleanDesc = stripHtmlTags(rawDesc);
    const cleanTitle = stripHtmlTags(rawTitle);
    const message = cleanDesc || cleanTitle || 'View the latest post directly on Facebook.';
    const title = extractPostTitle(cleanTitle || message, message);
    const createdTime = rawDate ? new Date(rawDate).toISOString() : new Date().toISOString();
    const image =
      extractXmlAttr(block, 'media:content', 'url') ||
      extractXmlAttr(block, 'media:thumbnail', 'url') ||
      extractXmlAttr(block, 'enclosure', 'url') ||
      extractImageFromHtml(rawDesc) ||
      null;

    posts.push({
      id: decodeHtmlEntities(rawGuid || permalinkUrl),
      title,
      message,
      createdTime,
      formattedDate: formatFacebookDate(rawDate || createdTime),
      permalinkUrl,
      embedUrl: buildFacebookPostEmbedUrl(permalinkUrl, 500),
      image,
      images: image ? [image] : [],
      videoUrl: null,
      authorName: 'Jobayer Hossen',
      authorAvatar: null,
      mediaType: image ? 'photo' : 'status',
    });
  }

  return posts;
}

interface RawGraphAttachment {
  media_type?: string;
  title?: string;
  url?: string;
  media?: {
    image?: {
      src?: string;
    };
  };
}

interface RawGraphPost {
  id?: string;
  message?: string;
  story?: string;
  created_time?: string;
  permalink_url?: string;
  full_picture?: string;
  attachments?: {
    data?: RawGraphAttachment[];
  };
}

let cachedFeed: { expiresAt: number; payload: FacebookFeedResponse } | null = null;
const CACHE_TTL_MS = 60_000;

export async function fetchFacebookFeed(forceRefresh = false): Promise<FacebookFeedResponse> {
  const pageUrl =
    process.env.FACEBOOK_PAGE_URL?.trim() || DEFAULT_FACEBOOK_PAGE_URL;
  const pageId =
    process.env.FACEBOOK_PAGE_ID?.trim() || DEFAULT_FACEBOOK_PAGE_ID;
  const accessToken = process.env.FACEBOOK_ACCESS_TOKEN?.trim() || '';
  const rssUrl = process.env.FACEBOOK_RSS_URL?.trim() || '';
  const rawWidgetConfig =
    process.env.SOCIABLEKIT_WIDGET_ID !== undefined
      ? process.env.SOCIABLEKIT_WIDGET_ID.trim()
      : DEFAULT_SOCIABLEKIT_WIDGET_ID;
  const widgetId = extractSociableKitWidgetId(rawWidgetConfig);

  if (!forceRefresh && cachedFeed && Date.now() < cachedFeed.expiresAt) {
    return cachedFeed.payload;
  }

  // Option A: Official Meta Graph API v22.0 (if user supplies FACEBOOK_ACCESS_TOKEN)
  if (accessToken) {
    const graphUrl = new URL(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}/posts`
    );
    graphUrl.searchParams.set(
      'fields',
      'id,message,story,created_time,permalink_url,full_picture,attachments{media_type,title,url,media}'
    );
    graphUrl.searchParams.set('limit', '12');
    graphUrl.searchParams.set('access_token', accessToken);

    try {
      const response = await fetch(graphUrl.toString(), {
        headers: { Accept: 'application/json' },
      });

      if (response.ok) {
        const json = (await response.json()) as { data?: RawGraphPost[] };
        const rawPosts = Array.isArray(json.data) ? json.data : [];

        const posts: FacebookPostItem[] = rawPosts
          .filter((item) => Boolean(item.id && item.permalink_url))
          .map((item) => {
            const permalinkUrl = String(item.permalink_url);
            const message = String(item.message ?? item.story ?? '').trim();
            const story = String(item.story ?? '').trim();
            const firstAttachment = item.attachments?.data?.[0];
            const image =
              item.full_picture ||
              firstAttachment?.media?.image?.src ||
              null;
            const createdTime = String(item.created_time ?? new Date().toISOString());

            return {
              id: String(item.id),
              title: extractPostTitle(message, firstAttachment?.title || story),
              message: message || story || 'View the latest post directly on Facebook.',
              createdTime,
              formattedDate: formatFacebookDate(createdTime),
              permalinkUrl,
              embedUrl: buildFacebookPostEmbedUrl(permalinkUrl, 500),
              image,
              images: image ? [image] : [],
              videoUrl: null,
              authorName: 'Jobayer Hossen',
              authorAvatar: null,
              mediaType: image ? 'photo' : 'status',
            };
          });

        const payload: FacebookFeedResponse = {
          mode: 'graph_api',
          pageUrl,
          posts,
          syncedAt: new Date().toISOString(),
        };

        cachedFeed = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
        return payload;
      }
    } catch {
      // Fall through to SociableKIT / RSS if Graph API fails
    }
  }

  // Option B: Live SociableKIT Facebook Page Posts Feed (default: widget 25732658)
  if (widgetId) {
    try {
      const skUrl = `https://data.accentapi.com/feed/${encodeURIComponent(widgetId)}.json`;
      const response = await fetch(skUrl, {
        headers: { Accept: 'application/json' },
      });

      if (response.ok) {
        const rawJson = (await response.json()) as RawSociableKitPayload;
        const resolvedPageUrl = rawJson.bio?.link?.trim() || pageUrl;
        const posts = parseSociableKitFeed(rawJson, resolvedPageUrl);

        const payload: FacebookFeedResponse = {
          mode: 'sociablekit',
          pageUrl: resolvedPageUrl,
          posts,
          syncedAt: new Date().toISOString(),
        };

        cachedFeed = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
        return payload;
      }
    } catch {
      // Fall through to RSS if SociableKIT is temporarily unreachable
    }
  }

  // Option C: Auto-updating RSS / Atom / JSON Feed
  if (rssUrl) {
    try {
      const response = await fetch(rssUrl, {
        headers: {
          Accept: 'application/rss+xml, application/atom+xml, application/json, text/xml, */*',
        },
      });

      if (response.ok) {
        const rawBody = await response.text();
        const posts = parseFacebookRssFeed(rawBody, pageUrl);

        const payload: FacebookFeedResponse = {
          mode: 'rss_feed',
          pageUrl,
          posts,
          syncedAt: new Date().toISOString(),
        };

        cachedFeed = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
        return payload;
      }
    } catch {
      // Fall through cleanly
    }
  }

  return {
    mode: 'unconfigured',
    pageUrl,
    posts: [],
    syncedAt: new Date().toISOString(),
  };
}
