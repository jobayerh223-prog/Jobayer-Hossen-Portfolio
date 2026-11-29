export const FACEBOOK_PAGE_URL = 'https://www.facebook.com/jobayerhossenmunna';
export const FACEBOOK_PAGE_USERNAME = 'jobayerhossenmunna';
export const DEFAULT_FACEBOOK_PAGE_ID = '1028469567025124';

export interface FacebookPageProfile {
  name: string;
  username: string;
  pageId: string;
  url: string;
  followersText: string;
  avatarUrl: string;
}

export interface FacebookPublicPost {
  id: string;
  title: string;
  message: string;
  snippet: string;
  date: string;
  isoDate?: string;
  image: string;
  permalinkUrl: string;
  embedUrl: string;
  likes?: number;
  comments?: number;
  shares?: number;
}

export interface FacebookPostsResponse {
  page: FacebookPageProfile;
  posts: FacebookPublicPost[];
  source: 'graph-api' | 'feed' | 'page-meta';
  fetchedAt: string;
}

export function decodeHtmlEntities(text: string): string {
  return (text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    });
}

export function stripHtml(html: string): string {
  return decodeHtmlEntities(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildFacebookPostEmbedUrl(postUrl: string, width = 500): string {
  const clean = (postUrl || '').trim();
  if (!clean) return '';
  const params = new URLSearchParams({
    href: clean,
    show_text: 'true',
    width: String(width),
  });
  return `https://www.facebook.com/plugins/post.php?${params.toString()}`;
}

export function buildFacebookPagePluginUrl(
  pageUrl: string = FACEBOOK_PAGE_URL,
  width = 500,
  height = 600
): string {
  const params = new URLSearchParams({
    href: pageUrl,
    tabs: 'timeline',
    width: String(width),
    height: String(height),
    small_header: 'false',
    adapt_container_width: 'true',
    hide_cover: 'false',
    show_facepile: 'true',
  });
  return `https://www.facebook.com/plugins/page.php?${params.toString()}`;
}

export function formatFacebookDate(rawDate: string): string {
  if (!rawDate) {
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate.slice(0, 32);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function deriveHeadline(message: string, fallback = 'Facebook Update'): string {
  const firstLine = message
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return fallback;
  return firstLine.length > 86 ? `${firstLine.slice(0, 83).trim()}...` : firstLine;
}

function deriveSnippet(message: string, fallback: string): string {
  const flat = message.replace(/\s+/g, ' ').trim();
  if (!flat) return fallback;
  return flat.length > 180 ? `${flat.slice(0, 177).trim()}...` : flat;
}

/**
 * Extracts live public Page metadata (name, numeric Page ID, follower count, profile image)
 * from Facebook's official Page Plugin HTML response.
 */
export function parseFacebookPagePluginMeta(
  html: string,
  fallbackUrl: string = FACEBOOK_PAGE_URL
): FacebookPageProfile {
  const idMatch = html.match(/facebook\.com\/(\d{8,22})\?ref=embed_page/i);
  const nameMatch =
    html.match(/class="_1drp[^"]*"[^>]*title="([^"]+)"/i) ||
    html.match(/href="https:\/\/www\.facebook\.com\/\d+\?ref=embed_page"[^>]*>([^<]+)<\/a>/i);
  const followersMatch = html.match(/class="_1drq"[^>]*>([^<]+)<\/div>/i);
  const avatarMatch = html.match(/<img[^>]+src="(https:\/\/scontent[^"]+)"/i);

  return {
    name: nameMatch ? decodeHtmlEntities(nameMatch[1]).trim() : 'JH. Munna',
    username: FACEBOOK_PAGE_USERNAME,
    pageId: idMatch ? idMatch[1] : DEFAULT_FACEBOOK_PAGE_ID,
    url: fallbackUrl,
    followersText: followersMatch ? decodeHtmlEntities(followersMatch[1]).trim() : 'Public Page',
    avatarUrl: avatarMatch ? decodeHtmlEntities(avatarMatch[1]).trim() : '',
  };
}

/**
 * Normalizes Meta Graph API `/published_posts` or `/posts` JSON payload into FacebookPublicPost[].
 */
export function parseFacebookGraphPosts(
  payload: unknown,
  pageUrl: string = FACEBOOK_PAGE_URL
): FacebookPublicPost[] {
  const data =
    payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown[] }).data)
      ? (payload as { data: Array<Record<string, unknown>> }).data
      : [];

  return data
    .map((item, idx): FacebookPublicPost | null => {
      const id = String(item.id ?? `fb-graph-${idx}`).trim();
      const message = String(item.message ?? item.story ?? '').trim();
      const attachments = item.attachments as
        | { data?: Array<{ title?: string; description?: string; url?: string; media?: { image?: { src?: string } } }> }
        | undefined;
      const firstAttachment = attachments?.data?.[0];

      const image = String(
        item.full_picture ?? firstAttachment?.media?.image?.src ?? ''
      ).trim();
      const rawPermalink = String(item.permalink_url ?? '').trim();
      const permalinkUrl =
        rawPermalink ||
        (id.includes('_') ? `https://www.facebook.com/${id.replace('_', '/posts/')}` : pageUrl);

      const fullText = message || String(firstAttachment?.description ?? '').trim();
      const title =
        String(firstAttachment?.title ?? '').trim() ||
        deriveHeadline(fullText, 'Facebook Public Post');

      if (!fullText && !image) return null;

      const createdTime = String(item.created_time ?? '').trim();
      const likesObj = item.likes as { summary?: { total_count?: number } } | undefined;
      const commentsObj = item.comments as { summary?: { total_count?: number } } | undefined;
      const sharesObj = item.shares as { count?: number } | undefined;

      return {
        id,
        title,
        message: fullText || title,
        snippet: deriveSnippet(fullText, title),
        date: formatFacebookDate(createdTime),
        isoDate: createdTime || undefined,
        image,
        permalinkUrl,
        embedUrl: buildFacebookPostEmbedUrl(permalinkUrl),
        likes: typeof likesObj?.summary?.total_count === 'number' ? likesObj.summary.total_count : undefined,
        comments:
          typeof commentsObj?.summary?.total_count === 'number'
            ? commentsObj.summary.total_count
            : undefined,
        shares: typeof sharesObj?.count === 'number' ? sharesObj.count : undefined,
      };
    })
    .filter((post): post is FacebookPublicPost => Boolean(post));
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? decodeHtmlEntities(match[1]).trim() : '';
}

function extractAtomLink(block: string): string {
  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch) return decodeHtmlEntities(hrefMatch[1]).trim();
  return extractTag(block, 'link');
}

function extractImageFromBlock(block: string, rawDescription: string): string {
  const mediaMatch =
    block.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+url=["']([^"']+)["']/i) ||
    rawDescription.match(/<img[^>]+src=["']([^"']+)["']/i);
  return mediaMatch ? decodeHtmlEntities(mediaMatch[1]).trim() : '';
}

/**
 * Parses RSS 2.0 XML, Atom XML, or JSON Feed payloads (RSS.app, FetchRSS, SociableKIT, etc.)
 * into normalized FacebookPublicPost[].
 */
export function parseFacebookFeedPayload(
  rawPayload: string,
  pageUrl: string = FACEBOOK_PAGE_URL
): FacebookPublicPost[] {
  const trimmed = (rawPayload || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as
        | Array<Record<string, unknown>>
        | { items?: Array<Record<string, unknown>>; posts?: Array<Record<string, unknown>> };
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.items)
        ? parsed.items
        : Array.isArray(parsed.posts)
        ? parsed.posts
        : [];

      return items
        .map((item, idx): FacebookPublicPost | null => {
          const permalinkUrl = String(
            item.url ?? item.link ?? item.permalink_url ?? item.external_url ?? pageUrl
          ).trim();
          const rawMessage = String(
            item.content_text ??
              item.content_html ??
              item.content ??
              item.message ??
              item.description ??
              item.summary ??
              ''
          );
          const cleanMessage = stripHtml(rawMessage);
          const rawTitle = stripHtml(String(item.title ?? ''));
          const title = rawTitle || deriveHeadline(cleanMessage, 'Facebook Public Post');
          const image = String(
            item.image ?? item.thumbnail ?? item.banner_image ?? item.full_picture ?? ''
          ).trim();

          if (!cleanMessage && !rawTitle && !image) return null;

          const dateRaw = String(
            item.date_published ?? item.pubDate ?? item.published ?? item.created_time ?? ''
          ).trim();

          return {
            id: String(item.id ?? `fb-feed-${idx}`).trim(),
            title,
            message: cleanMessage || title,
            snippet: deriveSnippet(cleanMessage, title),
            date: formatFacebookDate(dateRaw),
            isoDate: dateRaw || undefined,
            image,
            permalinkUrl,
            embedUrl: buildFacebookPostEmbedUrl(permalinkUrl),
          };
        })
        .filter((post): post is FacebookPublicPost => Boolean(post));
    } catch {
      return [];
    }
  }

  const itemMatches =
    trimmed.match(/<item\b[\s\S]*?<\/item>/gi) ||
    trimmed.match(/<entry\b[\s\S]*?<\/entry>/gi) ||
    [];

  return itemMatches
    .map((block, idx): FacebookPublicPost | null => {
      const permalinkUrl = extractAtomLink(block) || pageUrl;
      const guid = extractTag(block, 'guid') || extractTag(block, 'id') || `fb-rss-${idx}`;
      const rawDesc =
        extractTag(block, 'content:encoded') ||
        extractTag(block, 'content') ||
        extractTag(block, 'description') ||
        extractTag(block, 'summary');
      const cleanMessage = stripHtml(rawDesc);
      const rawTitle = stripHtml(extractTag(block, 'title'));
      const title = rawTitle || deriveHeadline(cleanMessage, 'Facebook Public Post');
      const image = extractImageFromBlock(block, rawDesc);

      if (!cleanMessage && !rawTitle && !image) return null;

      const dateRaw =
        extractTag(block, 'pubDate') ||
        extractTag(block, 'published') ||
        extractTag(block, 'updated');

      return {
        id: guid,
        title,
        message: cleanMessage || title,
        snippet: deriveSnippet(cleanMessage, title),
        date: formatFacebookDate(dateRaw),
        isoDate: dateRaw || undefined,
        image,
        permalinkUrl,
        embedUrl: buildFacebookPostEmbedUrl(permalinkUrl),
      };
    })
    .filter((post): post is FacebookPublicPost => Boolean(post));
}

export function isSafePublicFeedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith('169.254.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
