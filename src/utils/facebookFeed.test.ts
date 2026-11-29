import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFacebookPostEmbedUrl,
  isSafePublicFeedUrl,
  parseFacebookFeedPayload,
  parseFacebookGraphPosts,
  parseFacebookPagePluginMeta,
} from './facebookFeed';

test('parseFacebookPagePluginMeta extracts page name, id, followers, and decoded avatar URL', () => {
  const sampleHtml = `
    <a href="https://www.facebook.com/1028469567025124?ref=embed_page">
      <img src="https://scontent-sin11-2.xx.fbcdn.net/avatar.jpg?a=1&amp;b=2" />
    </a>
    <a class="_1drp _5lv6" title="JH. Munna" href="https://www.facebook.com/1028469567025124?ref=embed_page">JH. Munna</a>
    <div class="_1drq">16 followers</div>
  `;
  const profile = parseFacebookPagePluginMeta(sampleHtml);
  assert.equal(profile.name, 'JH. Munna');
  assert.equal(profile.pageId, '1028469567025124');
  assert.equal(profile.followersText, '16 followers');
  assert.equal(profile.avatarUrl, 'https://scontent-sin11-2.xx.fbcdn.net/avatar.jpg?a=1&b=2');
});

test('parseFacebookGraphPosts normalizes Meta Graph API published_posts payload', () => {
  const payload = {
    data: [
      {
        id: '1028469567025124_987654321',
        message: 'Launching our new AI content workflow today!\nHere is how it works.',
        created_time: '2026-11-20T10:00:00+0000',
        permalink_url: 'https://www.facebook.com/jobayerhossenmunna/posts/pfbid02xyz',
        full_picture: 'https://scontent.fbcdn.net/post-photo.jpg',
        likes: { summary: { total_count: 42 } },
        comments: { summary: { total_count: 7 } },
        shares: { count: 5 },
      },
    ],
  };

  const posts = parseFacebookGraphPosts(payload);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].title, 'Launching our new AI content workflow today!');
  assert.equal(posts[0].permalinkUrl, 'https://www.facebook.com/jobayerhossenmunna/posts/pfbid02xyz');
  assert.equal(
    posts[0].embedUrl,
    buildFacebookPostEmbedUrl('https://www.facebook.com/jobayerhossenmunna/posts/pfbid02xyz')
  );
  assert.equal(posts[0].likes, 42);
  assert.equal(posts[0].comments, 7);
  assert.equal(posts[0].shares, 5);
});

test('parseFacebookFeedPayload parses RSS XML and JSON feeds cleanly', () => {
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
      <channel>
        <item>
          <guid>fb-rss-1</guid>
          <title><![CDATA[Public Facebook Carousel Breakdown]]></title>
          <link>https://www.facebook.com/jobayerhossenmunna/posts/pfbid02abc</link>
          <pubDate>Fri, 20 Nov 2026 12:00:00 GMT</pubDate>
          <description><![CDATA[<p>Design systems that stop the scroll on Facebook feeds.</p>]]></description>
          <media:content url="https://example.com/thumb.jpg" />
        </item>
      </channel>
    </rss>`;

  const rssPosts = parseFacebookFeedPayload(rss);
  assert.equal(rssPosts.length, 1);
  assert.equal(rssPosts[0].title, 'Public Facebook Carousel Breakdown');
  assert.equal(rssPosts[0].image, 'https://example.com/thumb.jpg');
  assert.match(rssPosts[0].embedUrl, /facebook\.com\/plugins\/post\.php/);

  const jsonFeed = JSON.stringify({
    items: [
      {
        id: 'json-1',
        title: 'AI Automation Live Update',
        url: 'https://www.facebook.com/jobayerhossenmunna/posts/pfbid09def',
        content_text: 'Full public post content from Facebook.',
        image: 'https://example.com/json.jpg',
        date_published: '2026-11-22T09:00:00Z',
      },
    ],
  });

  const jsonPosts = parseFacebookFeedPayload(jsonFeed);
  assert.equal(jsonPosts.length, 1);
  assert.equal(jsonPosts[0].title, 'AI Automation Live Update');
  assert.equal(jsonPosts[0].image, 'https://example.com/json.jpg');
});

test('isSafePublicFeedUrl blocks local/private hosts and allows public HTTPS URLs', () => {
  assert.equal(isSafePublicFeedUrl('https://rss.app/feeds/jobayer-fb.xml'), true);
  assert.equal(isSafePublicFeedUrl('http://localhost:3000/feed.xml'), false);
  assert.equal(isSafePublicFeedUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicFeedUrl('file:///etc/passwd'), false);
});
