/**
 * DefendDefenders API Extractor
 * Extracts all data from WordPress VPS clone and generates static JSON files
 * Source: http://159.69.38.52:8888/wp-json/
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, 'api');

// WordPress VPS clone API base
const WP_API = 'http://159.69.38.52:8888/wp-json/wp/v2';

async function fetchAll(endpoint, params = {}) {
  const items = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const url = new URL(`${WP_API}/${endpoint}`);
    url.searchParams.set('per_page', perPage);
    url.searchParams.set('page', page);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

    console.error(`  Fetching ${endpoint} page ${page}...`);
    const res = await fetch(url.toString());
    const totalPages = parseInt(res.headers.get('X-WP-TotalPages') || '1');
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) break;
    items.push(...data);
    if (page >= totalPages) break;
    page++;
  }

  return items;
}

async function fetchMedia() {
  const items = [];
  let page = 1;

  while (true) {
    const url = `http://159.69.38.52:8888/wp-json/wp/v2/media?per_page=100&page=${page}`;
    console.error(`  Fetching media page ${page}...`);
    const res = await fetch(url);
    const totalPages = parseInt(res.headers.get('X-WP-TotalPages') || '1');
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) break;

    const clean = data.map(m => ({
      id: m.id,
      title: m.title?.rendered || '',
      source_url: m.source_url,
      mime_type: m.mime_type,
      media_type: m.media_type,
      alt_text: m.alt_text || '',
      caption: m.caption?.raw || m.caption?.rendered || '',
      date: m.date,
    }));
    items.push(...clean);
    if (page >= totalPages) break;
    page++;
  }
  return items;
}

function stripHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8230;/g, '...')
    .replace(/&#038;/g, '&')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanPost(post) {
  return {
    id: post.id,
    title: stripHtml(post.title?.rendered || ''),
    slug: post.slug,
    date: post.date,
    modified: post.modified,
    status: post.status,
    type: post.type,
    content: post.content?.rendered || '',
    excerpt: post.excerpt?.rendered || '',
    author: post.author,
    featured_media: post.featured_media,
    categories: post.categories || [],
    tags: post.tags || [],
    categories_slugs: post._embedded?.['wp:term']?.[0]?.map(c => c.slug) || [],
    tags_slugs: post._embedded?.['wp:term']?.[1]?.map(t => t.slug) || [],
    author_name: post._embedded?.author?.[0]?.name || '',
    featured_image_url: post._embedded?.['wp:featuredmedia']?.[0]?.source_url || null,
  };
}

function cleanPage(page) {
  return {
    id: page.id,
    title: stripHtml(page.title?.rendered || ''),
    slug: page.slug,
    date: page.date,
    modified: page.modified,
    status: page.status,
    parent: page.parent,
    content: page.content?.rendered || '',
    excerpt: page.excerpt?.rendered || '',
  };
}

function cleanCategory(cat) {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    count: cat.count,
    parent: cat.parent || 0,
    description: cat.description || '',
  };
}

function cleanTag(tag) {
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    count: tag.count,
  };
}

async function main() {
  console.error('Starting DefendDefenders API extraction...\n');
  console.error('Output directory:', OUTPUT_DIR);

  // Create output directory
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // 1. Posts
  console.error('\n[1/6] Extracting posts...');
  const posts = await fetchAll('posts');
  const cleanPosts = posts.map(cleanPost);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'posts.json'), JSON.stringify(cleanPosts, null, 2));
  console.error(`  -> ${cleanPosts.length} posts saved`);

  // 2. Pages
  console.error('\n[2/6] Extracting pages...');
  const pages = await fetchAll('pages');
  const cleanPages = pages.map(cleanPage);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'pages.json'), JSON.stringify(cleanPages, null, 2));
  console.error(`  -> ${cleanPages.length} pages saved`);

  // 3. Categories
  console.error('\n[3/6] Extracting categories...');
  const categories = await fetchAll('categories');
  const cleanCats = categories.map(cleanCategory);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'categories.json'), JSON.stringify(cleanCats, null, 2));
  console.error(`  -> ${cleanCats.length} categories saved`);

  // 4. Tags
  console.error('\n[4/6] Extracting tags...');
  const tags = await fetchAll('tags');
  const cleanTags = tags.map(cleanTag);
  fs.writeFileSync(path.join(OUTPUT_DIR, 'tags.json'), JSON.stringify(cleanTags, null, 2));
  console.error(`  -> ${cleanTags.length} tags saved`);

  // 5. Media
  console.error('\n[5/6] Extracting media...');
  const media = await fetchMedia();
  fs.writeFileSync(path.join(OUTPUT_DIR, 'media.json'), JSON.stringify(media, null, 2));
  console.error(`  -> ${media.length} media items saved`);

  // 6. Users
  console.error('\n[6/6] Extracting users...');
  const users = await fetchAll('users');
  const cleanUsers = users.map(u => ({
    id: u.id,
    name: u.name,
    slug: u.slug,
    description: u.description || '',
    avatar_urls: u.avatar_urls || {},
    url: u.url || '',
  }));
  fs.writeFileSync(path.join(OUTPUT_DIR, 'users.json'), JSON.stringify(cleanUsers, null, 2));
  console.error(`  -> ${cleanUsers.length} users saved`);

  // Index file
  const index = {
    generated_at: new Date().toISOString(),
    source: 'http://159.69.38.52:8888/wp-json/',
    endpoints: {
      posts: '/posts.json',
      pages: '/pages.json',
      categories: '/categories.json',
      tags: '/tags.json',
      media: '/media.json',
      users: '/users.json',
    },
    counts: {
      posts: cleanPosts.length,
      pages: cleanPages.length,
      categories: cleanCats.length,
      tags: cleanTags.length,
      media: media.length,
      users: cleanUsers.length,
    },
  };
  fs.writeFileSync(path.join(OUTPUT_DIR, 'index.json'), JSON.stringify(index, null, 2));

  console.error('\n========================================');
  console.error('EXTRACTION COMPLETE');
  console.error('========================================');
  console.error(`Posts:      ${cleanPosts.length}`);
  console.error(`Pages:      ${cleanPages.length}`);
  console.error(`Categories: ${cleanCats.length}`);
  console.error(`Tags:       ${cleanTags.length}`);
  console.error(`Media:      ${media.length}`);
  console.error(`Users:      ${cleanUsers.length}`);
  console.error(`\nOutput: ${OUTPUT_DIR}/`);
  console.error('\nDeploy this folder to Netlify for static API hosting.');
  console.error('Then use these URLs in your Astro build:');
  console.error('  https://your-netlify-site.netlify.app/api/posts.json');
  console.error('  https://your-netlify-site.netlify.app/api/pages.json');
  console.error('  ...');
}

main().catch(err => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
