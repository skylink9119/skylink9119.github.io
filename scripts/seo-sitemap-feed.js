'use strict';

/**
 * 原生零依赖 SEO 生成与字数统计插件
 * 1. 自动生成 /sitemap.xml（若未安装 hexo-generator-sitemap）
 * 2. 自动生成 /atom.xml（若未安装 hexo-generator-feed）
 * 3. 提供 wordcount / min2read / totalcount 辅助函数（若未安装 hexo-wordcount）
 */

function stripHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<pre[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-zA-Z0-9#]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(raw) {
  const text = stripHtml(raw);
  if (!text) return { cn: 0, en: 0, total: 0 };
  const cnMatches = text.match(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/g);
  const cn = cnMatches ? cnMatches.length : 0;
  const withoutCn = text.replace(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/g, ' ');
  const enMatches = withoutCn.match(/[a-zA-Z0-9_]+/g);
  const en = enMatches ? enMatches.length : 0;
  return { cn, en, total: cn + en };
}

function formatCount(num) {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}k`;
  }
  return String(num);
}

// ------------------------------------------------------------------
// 1. 字数统计与阅读时长（兼容 Butterfly wordcount 配置）
// ------------------------------------------------------------------

if (!hexo.extend.helper.get('wordcount')) {
  hexo.extend.helper.register('wordcount', function (content) {
    const { total } = countWords(content);
    return formatCount(total);
  });
}

if (!hexo.extend.helper.get('min2read')) {
  hexo.extend.helper.register('min2read', function (content, opts) {
    const options = Object.assign({ cn: 300, en: 160 }, opts || {});
    const { cn, en } = countWords(content);
    const minutes = Math.round(cn / options.cn + en / options.en);
    return Math.max(1, minutes);
  });
}

if (!hexo.extend.helper.get('totalcount')) {
  hexo.extend.helper.register('totalcount', function (site) {
    const posts = site && site.posts ? site.posts.toArray() : [];
    const sum = posts.reduce((acc, post) => acc + countWords(post.content || '').total, 0);
    return formatCount(sum);
  });
}

// ------------------------------------------------------------------
// XML 工具函数
// ------------------------------------------------------------------

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeCdata(str) {
  return String(str || '').replace(/\]\]>/g, ']]]]><![CDATA[>');
}

function buildUrl(siteUrl, relPath) {
  const base = String(siteUrl || '').replace(/\/+$/, '');
  const cleanPath = String(relPath || '')
    .replace(/^\/+/, '')
    .replace(/index\.html$/i, '');
  const encodedPath = cleanPath
    .split('/')
    .map(seg => encodeURIComponent(decodeURIComponentSafe(seg)))
    .join('/');
  return encodedPath ? `${base}/${encodedPath}` : `${base}/`;
}

function decodeURIComponentSafe(seg) {
  try {
    return decodeURIComponent(seg);
  } catch (_) {
    return seg;
  }
}

function toIsoDate(d) {
  if (!d) return new Date().toISOString().slice(0, 10);
  const dateObj = typeof d.toDate === 'function' ? d.toDate() : new Date(d);
  if (Number.isNaN(dateObj.getTime())) return new Date().toISOString().slice(0, 10);
  return dateObj.toISOString().slice(0, 10);
}

function toIsoDateTime(d) {
  if (!d) return new Date().toISOString();
  const dateObj = typeof d.toDate === 'function' ? d.toDate() : new Date(d);
  if (Number.isNaN(dateObj.getTime())) return new Date().toISOString();
  return dateObj.toISOString();
}

// ------------------------------------------------------------------
// 2. 自动生成 sitemap.xml
// ------------------------------------------------------------------

if (!hexo.extend.generator.get('sitemap')) {
  hexo.extend.generator.register('sitemap', function (locals) {
    const config = this.config;
    const siteUrl = (config.url || '').replace(/\/+$/, '');
    if (!siteUrl) return;

    const sitemapCfg = config.sitemap || {};
    const outPath = sitemapCfg.path || 'sitemap.xml';

    const posts = locals.posts.sort('-updated').toArray();
    const pages = locals.pages.toArray();
    const categories = locals.categories ? locals.categories.toArray() : [];
    const tags = locals.tags ? locals.tags.toArray() : [];

    const latestPostTime = posts.length
      ? (posts[0].updated || posts[0].date)
      : new Date();

    const entries = [];
    const seen = new Set();

    const pushEntry = (loc, lastmod, changefreq, priority) => {
      if (!loc || seen.has(loc)) return;
      seen.add(loc);
      entries.push({ loc, lastmod, changefreq, priority });
    };

    // 首页
    pushEntry(`${siteUrl}/`, toIsoDate(latestPostTime), 'weekly', '1.0');

    // 文章页
    posts.forEach(post => {
      if (post.sitemap === false || post.noindex === true) return;
      const loc = buildUrl(siteUrl, post.path);
      pushEntry(loc, toIsoDate(post.updated || post.date), 'weekly', '0.8');
    });

    // 独立页面（过滤 404、非 HTML 资源和显式排除的页面）
    const excludedPatterns = [
      /^404(\.html|\/)/i,
      /\.(xml|txt|json|webmanifest|css|js|svg|png|jpe?g|gif|webp|ico)$/i
    ];
    pages.forEach(page => {
      if (page.sitemap === false || page.noindex === true) return;
      const p = String(page.path || '');
      if (excludedPatterns.some(re => re.test(p))) return;
      const loc = buildUrl(siteUrl, p);
      pushEntry(loc, toIsoDate(page.updated || page.date), 'monthly', '0.7');
    });

    // 归档、分类总页、标签总页
    pushEntry(buildUrl(siteUrl, `${config.archive_dir || 'archives'}/`), toIsoDate(latestPostTime), 'weekly', '0.6');
    pushEntry(buildUrl(siteUrl, `${config.category_dir || 'categories'}/`), toIsoDate(latestPostTime), 'weekly', '0.6');
    pushEntry(buildUrl(siteUrl, `${config.tag_dir || 'tags'}/`), toIsoDate(latestPostTime), 'weekly', '0.6');

    // 各分类与标签页
    categories.forEach(cat => {
      if (!cat.length) return;
      pushEntry(buildUrl(siteUrl, cat.path), toIsoDate(latestPostTime), 'weekly', '0.5');
    });
    tags.forEach(tag => {
      if (!tag.length) return;
      pushEntry(buildUrl(siteUrl, tag.path), toIsoDate(latestPostTime), 'weekly', '0.5');
    });

    const xmlLines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    ];

    entries.forEach(item => {
      xmlLines.push('  <url>');
      xmlLines.push(`    <loc>${escapeXml(item.loc)}</loc>`);
      xmlLines.push(`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`);
      xmlLines.push(`    <changefreq>${item.changefreq}</changefreq>`);
      xmlLines.push(`    <priority>${item.priority}</priority>`);
      xmlLines.push('  </url>');
    });

    xmlLines.push('</urlset>');

    return {
      path: outPath,
      data: xmlLines.join('\n') + '\n'
    };
  });
}

// ------------------------------------------------------------------
// 3. 自动生成 Atom 1.0 RSS 订阅源 (/atom.xml)
// ------------------------------------------------------------------

if (!hexo.extend.generator.get('feed')) {
  hexo.extend.generator.register('feed', function (locals) {
    const config = this.config;
    const feedCfg = config.feed || {};
    if (feedCfg.enable === false) return;

    const siteUrl = (config.url || '').replace(/\/+$/, '');
    if (!siteUrl) return;

    const outPath = feedCfg.path || 'atom.xml';
    const limit = Number(feedCfg.limit) || 20;
    const orderBy = feedCfg.order_by || '-date';

    let posts = locals.posts.sort(orderBy).toArray();
    if (limit > 0) {
      posts = posts.slice(0, limit);
    }

    const updated = posts.length
      ? toIsoDateTime(posts[0].updated || posts[0].date)
      : new Date().toISOString();

    const feedUrl = `${siteUrl}/${outPath.replace(/^\/+/, '')}`;
    const lines = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<feed xmlns="http://www.w3.org/2005/Atom">',
      `  <title>${escapeXml(config.title || 'Blog')}</title>`,
      config.subtitle ? `  <subtitle>${escapeXml(config.subtitle)}</subtitle>` : '',
      `  <link href="${escapeXml(feedUrl)}" rel="self" type="application/atom+xml"/>`,
      `  <link href="${escapeXml(siteUrl + '/')}" rel="alternate" type="text/html"/>`,
      `  <id>${escapeXml(siteUrl + '/')}</id>`,
      `  <updated>${updated}</updated>`,
      '  <author>',
      `    <name>${escapeXml(config.author || 'Author')}</name>`,
      '  </author>'
    ].filter(Boolean);

    posts.forEach(post => {
      const postUrl = buildUrl(siteUrl, post.path);
      const summary = post.description || stripHtml(post.excerpt || post.content || '').slice(0, 220);
      const published = toIsoDateTime(post.date);
      const postUpdated = toIsoDateTime(post.updated || post.date);

      lines.push('  <entry>');
      lines.push(`    <title>${escapeXml(post.title || 'Untitled')}</title>`);
      lines.push(`    <link href="${escapeXml(postUrl)}" rel="alternate" type="text/html"/>`);
      lines.push(`    <id>${escapeXml(postUrl)}</id>`);
      lines.push(`    <published>${published}</published>`);
      lines.push(`    <updated>${postUpdated}</updated>`);
      if (summary) {
        lines.push(`    <summary type="text">${escapeXml(summary)}</summary>`);
      }
      if (feedCfg.content !== false && post.content) {
        lines.push(`    <content type="html"><![CDATA[${safeCdata(post.content)}]]></content>`);
      }
      if (post.categories && post.categories.length) {
        post.categories.forEach(cat => {
          lines.push(`    <category term="${escapeXml(cat.name)}" scheme="${escapeXml(buildUrl(siteUrl, cat.path))}"/>`);
        });
      }
      if (post.tags && post.tags.length) {
        post.tags.forEach(tag => {
          lines.push(`    <category term="${escapeXml(tag.name)}" scheme="${escapeXml(buildUrl(siteUrl, tag.path))}"/>`);
        });
      }
      lines.push('  </entry>');
    });

    lines.push('</feed>');

    return {
      path: outPath,
      data: lines.join('\n') + '\n'
    };
  });
}
