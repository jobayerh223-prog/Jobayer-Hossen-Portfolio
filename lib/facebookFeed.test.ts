import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FACEBOOK_PAGE_URL,
  DEFAULT_SOCIABLEKIT_WIDGET_ID,
  buildFacebookPostEmbedUrl,
  buildFeedCandidateUrls,
  extractSociableKitWidgetId,
  resolveSociableKitWidgetId,
  parseSociableKitFeed,
  fetchFacebookFeed,
} from './facebookFeed';

test('extractSociableKitWidgetId extracts numeric ID from iframe URL, quotes, or raw ID', () => {
  assert.equal(
    extractSociableKitWidgetId('https://widgets.sociablekit.com/facebook-page-posts/iframe/25732658?v=1'),
    '25732658'
  );
  assert.equal(
    extractSociableKitWidgetId('https://data.accentapi.com/feed/25732658.json'),
    '25732658'
  );
  assert.equal(extractSociableKitWidgetId('"25732658"'), '25732658');
  assert.equal(extractSociableKitWidgetId('25732658'), '25732658');
  assert.equal(extractSociableKitWidgetId(''), '');
  assert.equal(resolveSociableKitWidgetId('https://www.facebook.com/jobayerhossenmunna'), DEFAULT_SOCIABLEKIT_WIDGET_ID);
});

test('parseSociableKitFeed maps video, carousel, and fallbackImage cleanly', () => {
  const samplePayload = {
    bio: {
      name: 'JH. Munna',
      link: 'https://www.facebook.com/jobayerhossenmunna',
    },
    posts: [
      {
        post_id: '122140732304777543',
        message: 'Built something with AI? Give it a security check before launch.',
        facebook_link: 'https://www.facebook.com/61573326309940/posts/122140732304777543',
        full_picture: 'https://example.com/video-thumb.jpg',
        video_url: 'https://example.com/clip.mp4',
        created_time: '2026-11-29T02:10:38.000Z',
        profile_name: 'JH. Munna',
        user_profile: 'https://example.com/avatar.webp',
      },
      {
        post_id: 'pfbid0carousel',
        message: '7-level Instagram growth pyramid for creators.',
        facebook_link: 'https://www.facebook.com/61573326309940/posts/122140500392777543',
        image_urls: [
          'https://data-image.sociablekit.com/slide-0.webp',
          'https://data-image.sociablekit.com/slide-1.webp',
        ],
        images: [
          'https://scontent.fbcdn.net/backup-0.jpg',
        ],
        created_time: '2026-11-27T06:09:07.000Z',
        profile_name: 'JH. Munna',
      },
    ],
  };

  const posts = parseSociableKitFeed(samplePayload, DEFAULT_FACEBOOK_PAGE_URL);
  assert.equal(posts.length, 2);
  assert.equal(posts[0].mediaType, 'video');
  assert.equal(posts[0].videoUrl, 'https://example.com/clip.mp4');
  assert.equal(posts[0].title, 'Built something with AI?');
  assert.equal(posts[1].mediaType, 'album');
  assert.equal(posts[1].images.length, 2);
  assert.equal(posts[1].fallbackImage, 'https://scontent.fbcdn.net/backup-0.jpg');
  assert.ok(posts[1].embedUrl.includes('plugins/post.php'));
});

test('buildFacebookPostEmbedUrl encodes individual post permalink', () => {
  const postLink = 'https://www.facebook.com/jobayerhossenmunna/posts/1234567890';
  const url = buildFacebookPostEmbedUrl(postLink, 500);
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://www.facebook.com');
  assert.equal(parsed.pathname, '/plugins/post.php');
  assert.equal(parsed.searchParams.get('href'), postLink);
});

test('buildFeedCandidateUrls prioritizes same-origin proxy before direct CDN in browser', () => {
  const browserUrls = buildFeedCandidateUrls('25732658', false, true);
  assert.deepEqual(browserUrls, [
    '/facebook-feed/25732658.json',
    'https://data.accentapi.com/feed/25732658.json',
  ]);
});

test('fetchFacebookFeed skips HTML SPA fallback and succeeds on JSON endpoint', async () => {
  const originalWindow = globalThis.window;
  (globalThis as unknown as { window: { location: { origin: string } } }).window = {
    location: { origin: 'https://example.netlify.app' },
  };
  try {
    const calledUrls: string[] = [];
    const mockFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.startsWith('/facebook-feed/')) {
        return new Response('<!doctype html><html></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      return new Response(
        JSON.stringify({
          bio: { name: 'JH. Munna', link: DEFAULT_FACEBOOK_PAGE_URL },
          posts: [
            {
              post_id: 'live-1',
              message: 'Live Netlify test post!',
              facebook_link: 'https://www.facebook.com/jobayerhossenmunna/posts/1',
              created_time: '2026-11-29T01:00:00.000Z',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch;

    const feed = await fetchFacebookFeed(true, '25732658', mockFetch);
    assert.equal(calledUrls.length, 2);
    assert.ok(calledUrls[0].startsWith('/facebook-feed/25732658.json'));
    assert.ok(calledUrls[1].startsWith('https://data.accentapi.com/feed/25732658.json'));
    assert.equal(feed.mode, 'sociablekit');
    assert.equal(feed.posts.length, 1);
    assert.equal(feed.posts[0].id, 'live-1');
  } finally {
    (globalThis as unknown as { window: typeof originalWindow }).window = originalWindow;
  }
});

test('fetchFacebookFeed returns unconfigured mode when widget ID is empty', async () => {
  const feed = await fetchFacebookFeed(true, '');
  assert.equal(feed.mode, 'unconfigured');
  assert.deepEqual(feed.posts, []);
});
