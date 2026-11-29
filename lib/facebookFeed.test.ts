import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FACEBOOK_PAGE_URL,
  buildFacebookPostEmbedUrl,
  extractSociableKitWidgetId,
  parseSociableKitFeed,
  parseFacebookRssFeed,
  fetchFacebookFeed,
} from './facebookFeed';

test('extractSociableKitWidgetId extracts numeric ID from iframe URL or raw ID', () => {
  assert.equal(
    extractSociableKitWidgetId('https://widgets.sociablekit.com/facebook-page-posts/iframe/25732658'),
    '25732658'
  );
  assert.equal(
    extractSociableKitWidgetId('https://data.accentapi.com/feed/25732658.json'),
    '25732658'
  );
  assert.equal(extractSociableKitWidgetId('25732658'), '25732658');
  assert.equal(extractSociableKitWidgetId(''), '');
});

test('parseSociableKitFeed maps video and multi-image carousel posts cleanly', () => {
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
        created_time: '2026-11-27T06:09:07.000Z',
        profile_name: 'JH. Munna',
      },
    ],
  };

  const posts = parseSociableKitFeed(samplePayload, DEFAULT_FACEBOOK_PAGE_URL);
  assert.equal(posts.length, 2);

  assert.equal(posts[0].mediaType, 'video');
  assert.equal(posts[0].videoUrl, 'https://example.com/clip.mp4');
  assert.equal(posts[0].image, 'https://example.com/video-thumb.jpg');
  assert.equal(posts[0].title, 'Built something with AI?');
  assert.equal(posts[0].authorName, 'JH. Munna');

  assert.equal(posts[1].mediaType, 'album');
  assert.equal(posts[1].images.length, 2);
  assert.equal(posts[1].image, 'https://data-image.sociablekit.com/slide-0.webp');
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

test('parseFacebookRssFeed parses RSS 2.0 items with media images and CDATA', () => {
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
    <channel>
      <item>
        <title><![CDATA[AI Workflow Breakdown for Creators]]></title>
        <link>https://www.facebook.com/jobayerhossenmunna/posts/99887766</link>
        <guid>fb-99887766</guid>
        <pubDate>Fri, 27 Nov 2026 10:30:00 GMT</pubDate>
        <description><![CDATA[<p>Automated carousel creation in 5 minutes.</p>]]></description>
        <media:content url="https://example.com/cover.jpg" medium="image" />
      </item>
    </channel>
  </rss>`;

  const posts = parseFacebookRssFeed(rss, DEFAULT_FACEBOOK_PAGE_URL);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].id, 'fb-99887766');
  assert.equal(posts[0].image, 'https://example.com/cover.jpg');
});

test('fetchFacebookFeed returns unconfigured mode when all sources are explicitly disabled', async () => {
  const prevToken = process.env.FACEBOOK_ACCESS_TOKEN;
  const prevRss = process.env.FACEBOOK_RSS_URL;
  const prevWidget = process.env.SOCIABLEKIT_WIDGET_ID;
  delete process.env.FACEBOOK_ACCESS_TOKEN;
  delete process.env.FACEBOOK_RSS_URL;
  process.env.SOCIABLEKIT_WIDGET_ID = '';
  try {
    const feed = await fetchFacebookFeed(true);
    assert.equal(feed.mode, 'unconfigured');
    assert.deepEqual(feed.posts, []);
  } finally {
    if (prevToken !== undefined) process.env.FACEBOOK_ACCESS_TOKEN = prevToken;
    if (prevRss !== undefined) process.env.FACEBOOK_RSS_URL = prevRss;
    if (prevWidget !== undefined) process.env.SOCIABLEKIT_WIDGET_ID = prevWidget;
    else delete process.env.SOCIABLEKIT_WIDGET_ID;
  }
});
