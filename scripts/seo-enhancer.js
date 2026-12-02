'use strict';

/**
 * 综合 SEO 增强过滤器
 * 1. 自动补齐 <meta name="keywords"> 与 <meta name="robots">
 * 2. 注入 SVG Favicon、RSS Atom 发现链接、og:image:alt
 * 3. 升级 JSON-LD 结构化数据（WebSite + Person + BlogPosting 完整字段 + BreadcrumbList）
 * 4. 外链安全属性 rel="noopener noreferrer" 与图片异步解码 decoding="async"
 */

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

function stripTags(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fullUrl(siteUrl, pathOrUrl) {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = String(siteUrl || '').replace(/\/+$/, '');
  const clean = String(pathOrUrl).replace(/^\/+/, '').replace(/index\.html$/i, '');
  return clean ? `${base}/${clean}` : `${base}/`;
}

function toArray(collection) {
  if (!collection) return [];
  if (Array.isArray(collection)) return collection;
  if (typeof collection.toArray === 'function') return collection.toArray();
  if (Array.isArray(collection.data)) return collection.data;
  return [];
}

function extractKeywords(page, config) {
  const list = [];
  const pushStr = val => {
    if (!val) return;
    if (Array.isArray(val)) {
      val.forEach(pushStr);
    } else if (typeof val === 'string') {
      val.split(/[,，]/).forEach(item => {
        const t = item.trim();
        if (t && !list.includes(t)) list.push(t);
      });
    }
  };

  pushStr(page && page.keywords);
  toArray(page && page.tags).forEach(t => pushStr(t.name || t));
  toArray(page && page.categories).forEach(c => pushStr(c.name || c));
  if (list.length < 4) {
    pushStr(config && config.keywords);
  }
  return list.slice(0, 12).join(', ');
}

function getWordCountNum(content) {
  const text = stripTags(content);
  if (!text) return 0;
  const cn = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const en = (text.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[a-zA-Z0-9_]+/g) || []).length;
  return cn + en;
}

function buildStructuredData(page, config, theme) {
  const siteUrl = (config.url || '').replace(/\/+$/, '');
  if (!siteUrl || !page) return null;

  const siteTitle = config.title || 'Skyline';
  const authorName = page.copyright_author || config.author || 'sky';
  const authorUrl = fullUrl(siteUrl, page.copyright_author_href || (theme.post_copyright && theme.post_copyright.author_href) || '/about/');
  const avatarUrl = fullUrl(siteUrl, (theme.avatar && theme.avatar.img) || '/img/icon.jpg');

  const sameAs = [];
  if (theme && theme.social) {
    Object.values(theme.social).forEach(val => {
      const link = String(val).split('||')[0].trim();
      if (/^https?:\/\//i.test(link) && !sameAs.includes(link)) {
        sameAs.push(link);
      }
    });
  }

  const publisherObj = {
    '@type': 'Person',
    name: authorName,
    url: authorUrl,
    image: avatarUrl,
    ...(sameAs.length ? { sameAs } : {})
  };

  const schemas = [];
  const pagePath = String(page.path || '');
  const isHome = pagePath === '' || pagePath === 'index.html';
  const is404 = pagePath === '404.html' || page.layout === '404';

  if (is404) return null;

  // 1. 首页：WebSite + Person
  if (isHome) {
    const rawAlt = (theme && theme.structured_data && theme.structured_data.alternate_name) || [];
    const altSet = new Set(Array.isArray(rawAlt) ? rawAlt : [rawAlt]);
    if (config.subtitle) altSet.add(config.subtitle);
    try {
      altSet.add(new URL(siteUrl).hostname);
    } catch (_) {}

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteTitle,
      alternateName: Array.from(altSet).filter(Boolean),
      url: `${siteUrl}/`,
      description: config.description || '',
      inLanguage: config.language || 'zh-CN',
      publisher: publisherObj
    });

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: authorName,
      url: `${siteUrl}/about/`,
      image: avatarUrl,
      description: (theme && theme.aside && theme.aside.card_author && theme.aside.card_author.description) || config.description || '',
      ...(sameAs.length ? { sameAs } : {})
    });

    return schemas;
  }

  // 2. 文章页：完整 BlogPosting + BreadcrumbList
  if (page.layout === 'post') {
    const postUrl = page.permalink ? page.permalink.replace(/index\.html$/i, '') : fullUrl(siteUrl, pagePath);
    const cover = page.cover && page.cover !== false ? fullUrl(siteUrl, page.cover) : fullUrl(siteUrl, '/img/covers/default-cover.svg');
    const description = page.description || stripTags(page.excerpt || page.content || '').slice(0, 160);
    const categories = toArray(page.categories);
    const tags = toArray(page.tags);
    const keywords = extractKeywords(page, config);
    const datePublished = page.date && typeof page.date.toISOString === 'function' ? page.date.toISOString() : undefined;
    const dateModified = (page.updated || page.date) && typeof (page.updated || page.date).toISOString === 'function'
      ? (page.updated || page.date).toISOString()
      : datePublished;
    const wordCount = getWordCountNum(page.content || '');

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': postUrl
      },
      headline: page.title || siteTitle,
      description,
      url: postUrl,
      image: cover,
      inLanguage: config.language || 'zh-CN',
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      ...(keywords ? { keywords } : {}),
      ...(categories.length ? { articleSection: categories.map(c => c.name) } : {}),
      ...(tags.length ? { about: tags.map(t => t.name) } : {}),
      ...(wordCount > 0 ? { wordCount } : {}),
      author: {
        '@type': 'Person',
        name: authorName,
        url: authorUrl
      },
      publisher: publisherObj
    });

    const breadcrumbItems = [
      { '@type': 'ListItem', position: 1, name: '首页', item: `${siteUrl}/` }
    ];
    let pos = 2;
    if (categories.length) {
      const cat = categories[0];
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: pos++,
        name: cat.name,
        item: fullUrl(siteUrl, cat.path)
      });
    }
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: pos,
      name: page.title || siteTitle,
      item: postUrl
    });

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems
    });

    return schemas;
  }

  // 3. 分类 / 标签 / 独立页面：BreadcrumbList
  const pageTitle = page.title || page.category || page.tag || '';
  if (pageTitle) {
    const currentUrl = fullUrl(siteUrl, pagePath);
    const items = [
      { '@type': 'ListItem', position: 1, name: '首页', item: `${siteUrl}/` }
    ];
    if (page.category) {
      items.push({ '@type': 'ListItem', position: 2, name: '分类', item: fullUrl(siteUrl, `${config.category_dir || 'categories'}/`) });
      items.push({ '@type': 'ListItem', position: 3, name: page.category, item: currentUrl });
    } else if (page.tag) {
      items.push({ '@type': 'ListItem', position: 2, name: '标签', item: fullUrl(siteUrl, `${config.tag_dir || 'tags'}/`) });
      items.push({ '@type': 'ListItem', position: 3, name: page.tag, item: currentUrl });
    } else {
      items.push({ '@type': 'ListItem', position: 2, name: pageTitle, item: currentUrl });
    }

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items
    });

    return schemas;
  }

  return null;
}

hexo.extend.filter.register('after_render:html', function (html, data) {
  if (!html || typeof html !== 'string' || !html.includes('</head>')) {
    return html;
  }

  const config = (data && data.config) || this.config || {};
  const theme = (data && data.theme) || this.theme.config || {};
  const page = (data && data.page) || {};
  const siteUrl = (config.url || '').replace(/\/+$/, '');
  const pagePath = String(page.path || (data && data.path) || '');
  const is404 = pagePath === '404.html' || page.layout === '404' || page.noindex === true;

  let result = html;
  const headInjections = [];

  // 1. 补齐 meta keywords（兼顾百度 / Bing / 360 等搜索引擎）
  if (!/<meta\s+name=["']keywords["']/i.test(result)) {
    const keywords = extractKeywords(page, config);
    if (keywords) {
      headInjections.push(`<meta name="keywords" content="${escapeAttr(keywords)}">`);
    }
  }

  // 2. 补齐 meta robots（404 页面阻止收录，正常页面允许大图预览与摘要）
  if (!/<meta\s+name=["']robots["']/i.test(result)) {
    const robotsContent = is404
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    headInjections.push(`<meta name="robots" content="${robotsContent}">`);
  }

  // 3. 注入 SVG 矢量 Favicon（现代浏览器高分屏更锐利）
  if (!/type=["']image\/svg\+xml["']/i.test(result)) {
    headInjections.push('<link rel="icon" type="image/svg+xml" href="/img/favicon.svg">');
  }

  // 4. 注入 Atom RSS 自动发现链接
  if (siteUrl && !/application\/atom\+xml/i.test(result)) {
    const feedPath = (config.feed && config.feed.path) || 'atom.xml';
    headInjections.push(
      `<link rel="alternate" type="application/atom+xml" title="${escapeAttr(config.title || 'Skyline')} RSS Feed" href="${escapeAttr(fullUrl(siteUrl, feedPath))}">`
    );
  }

  // 5. 补齐 og:image:alt 提升社交分享与可访问性
  if (/property=["']og:image["']/i.test(result) && !/property=["']og:image:alt["']/i.test(result)) {
    const imgAlt = page.title || config.title || 'Skyline';
    headInjections.push(`<meta property="og:image:alt" content="${escapeAttr(imgAlt)}">`);
  }

  // 6. 升级结构化数据 JSON-LD（替换 Butterfly 默认基础版，避免重复 Schema）
  const schemas = buildStructuredData(page, config, theme);
  if (schemas && schemas.length) {
    const schemaTags = schemas
      .map(s => `<script type="application/ld+json">${safeJsonLd(s)}</script>`)
      .join('\n');

    const existingLdRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i;
    if (existingLdRegex.test(result)) {
      result = result.replace(existingLdRegex, schemaTags);
    } else {
      headInjections.push(schemaTags);
    }
  }

  if (headInjections.length) {
    result = result.replace('</head>', `${headInjections.join('\n')}\n</head>`);
  }

  // 7. 为 target="_blank" 外链补齐安全属性 rel="noopener noreferrer"
  result = result.replace(/<a\b([^>]*\btarget=["']_blank["'][^>]*)>/gi, (match, attrs) => {
    if (/\brel=/i.test(attrs)) return match;
    return `<a${attrs} rel="noopener noreferrer">`;
  });

  // 8. 为正文中图片补齐 decoding="async" 优化首屏绘制
  result = result.replace(/<img\b(?![^>]*\bdecoding=)([^>]*)>/gi, '<img decoding="async"$1>');

  return result;
}, 20);
