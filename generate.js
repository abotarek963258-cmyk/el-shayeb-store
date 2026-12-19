#!/usr/bin/env node
/*
  generate.js — الشايب ستور
  بيسحب المنتجات من Google Sheet (نفس الـ apiUrl بتاع الموقع) ويولّد:
    - product-<slug>-<id>.html   صفحة ثابتة لكل منتج (فيها Product schema)
    - category-<slug>.html       صفحة ثابتة لكل قسم
    - sitemap.xml                خريطة الموقع الكاملة
  التشغيل:   node generate.js
  للتجربة بملف محلي:   node generate.js products.json
  المطلوب: Node.js 18 أو أحدث، ومفيش أي مكتبات إضافية.
*/
"use strict";
const fs = require("fs");
const path = require("path");

/* ============ الإعدادات ============ */
const SITE = "https://abotarek963258-cmyk.github.io/el-shayeb-store";
const API_URL = "https://script.google.com/macros/s/AKfycbwNLEjQGJvrY9QhlVoch4zAJGmBDA8Wp8Rd4-Ynbr5zUpWsTIcZ0d__yrkf2L6fvCm5/exec";
const WHATSAPP = "201141579941";
const PHONE = "01141579941";
const CURRENCY = "جنيه";
const STORE = "الشايب ستور";
const PLACE = "العوايد، الإسكندرية";
const ROOT = __dirname;

// أسماء الأقسام لازم تكون نفس القيم اللي في عمود "category" في الشيت
const CATEGORY_INFO = {
  "موبايلات": { slug: "mobiles", h1: "موبايلات جديدة", desc: "موبايلات جديدة بأسعار مناسبة" },
  "مستعمل": { slug: "used-mobiles", h1: "موبايلات مستعملة", desc: "موبايلات مستعملة بحالة كويسة" },
  "إكسسوارات": { slug: "accessories", h1: "إكسسوارات موبايل", desc: "إكسسوارات موبايلات متنوعة" },
  "سماعات": { slug: "headphones", h1: "سماعات", desc: "سماعات سلكية ولاسلكية" },
  "ساعات": { slug: "smart-watches", h1: "ساعات ذكية", desc: "ساعات ذكية بأشكال ومواصفات مختلفة" }
};

/* ============ أدوات مساعدة ============ */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => `${Number(n || 0).toLocaleString("ar-EG")} ${CURRENCY}`;
const priceOf = p => Number(p.offerPrice || p.price || 0);
const truncate = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).trim() + "…" : s;
};
const jsonLd = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
const absUrl = u => !u ? "" : /^https?:\/\//i.test(u) ? u : `${SITE}/${String(u).replace(/^\.?\//, "")}`;
const latinSlug = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);

/* ============ أسماء الملفات ============ */
const categoryOf = p => String(p.category || "").trim();
function categorySlug(cat, fallbackIndex) {
  if (CATEGORY_INFO[cat]) return CATEGORY_INFO[cat].slug;
  return latinSlug(cat) || `cat-${fallbackIndex}`;
}
function productFile(p, index) {
  const safeId = String(p.id ?? "").replace(/[^a-zA-Z0-9_-]/g, "") || String(index + 1);
  const slug = latinSlug(p.name) || "product";
  return `product-${slug}-${safeId}.html`;
}

/* ============ قالب الصفحة ============ */
function layout({ title, desc, canonical, image, ogType, ld, body }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#101014">
  <link rel="icon" type="image/png" href="assets/favicon.png">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="${ogType || "website"}">
  <meta property="og:locale" content="ar_EG">
  <meta property="og:site_name" content="${STORE}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(image || SITE + "/assets/logo.webp")}">
  <meta name="twitter:card" content="summary">
  ${(ld || []).map(jsonLd).join("\n  ")}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css">
  <script src="config.js"></script>
  <script defer src="app.js"></script>
  <script defer src="features.js"></script>
</head>
<body>
  <div class="topline">${STORE} — اختار موبايلك بثقة <span><a href="tel:+${WHATSAPP}">${PHONE}</a></span></div>
  <header class="site-header">
    <a class="brand" href="index.html"><img class="brand-logo" src="assets/logo.webp" alt="شعار ${STORE}"><span><b>${STORE}</b><small>EL SHAYEB STORE</small></span></a>
    <form class="search" action="products.html" role="search"><input name="q" aria-label="بحث عن منتج" placeholder="دور على موبايلك أو الإكسسوار اللي محتاجه"><button aria-label="بحث">⌕</button></form>
    <nav class="header-actions" aria-label="القائمة الرئيسية"><a href="products.html">كل المنتجات</a><a href="index.html#wishlist">♡ المفضلة <i id="wishCount">0</i></a><a href="index.html#cart">السلة <i id="cartCount">0</i></a></nav>
  </header>
  <main class="wrap section">
${body}
  </main>
  <footer class="footer"><div class="wrap footer-inner"><div class="brand"><img class="brand-logo" src="assets/logo.webp" alt="شعار ${STORE}" loading="lazy"><span><b>${STORE}</b><small>EL SHAYEB STORE</small></span></div><address>📍 شارع الـ500، ${PLACE}</address><a href="tel:+${WHATSAPP}">${PHONE}</a><small>© ${STORE}</small></div></footer>
  <a class="whatsapp-float" href="https://wa.me/${WHATSAPP}" aria-label="تواصل معنا على واتساب">✆</a>
</body>
</html>
`;
}

/* ============ مكونات ============ */
const waLink = p => {
  const price = priceOf(p);
  const text = `عايز أطلب المنتج: ${p.name}${price ? ` — السعر: ${money(price)}` : ""}`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
};

function card(p, file) {
  const img = p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : `<span class="product-placeholder">▣</span>`;
  const price = priceOf(p);
  return `<article class="product-card"><a href="${file}"><div class="product-image">${img}</div><div class="product-info"><small class="product-category">${esc(p.category || "منتجات")}</small><h3>${esc(p.name)}</h3><div class="price">${price ? money(price) : "اسأل عن السعر"}</div>${p.oldPrice ? `<del class="old-price">${money(p.oldPrice)}</del>` : ""}</div></a><div class="card-actions"><button data-add="${esc(p.id)}">أضف للسلة</button><button class="wish" data-wish="${esc(p.id)}" aria-label="أضف للمفضلة">♡</button></div><a class="order-direct" target="_blank" rel="noopener" href="${esc(waLink(p))}">اطلب مباشرة</a></article>`;
}

function catNav(categories, currentSlug) {
  return `<nav class="muted" aria-label="الأقسام" style="margin:12px 0">${categories
    .map(c => `<a href="category-${c.slug}.html"${c.slug === currentSlug ? ' aria-current="page"' : ""}>${esc(c.h1)}</a>`)
    .join(" • ")} • <a href="products.html">كل المنتجات</a></nav>`;
}

/* ============ توليد الصفحات ============ */
function productPage(p, file, catEntry, related) {
  const url = `${SITE}/${file}`;
  const price = priceOf(p);
  const used = String(p.condition || "").includes("مستعمل");
  const cond = p.condition ? `حالة المنتج: ${p.condition}. ` : "";
  const baseDesc = truncate(p.description, 110) || `${p.name} متوفر في ${STORE} — ${PLACE}.`;
  const desc = truncate(`${p.name}${price ? ` بسعر ${money(price)}` : ""}. ${cond}${baseDesc} للطلب تواصل واتساب ${PHONE}.`, 158);
  const title = truncate(`${p.name}${p.condition ? ` ${p.condition}` : ""} | ${STORE} ${PLACE}`, 70);
  const image = absUrl(p.image);

  const product = {
    "@type": "Product",
    name: p.name,
    sku: String(p.id),
    description: truncate(p.description, 500) || p.name,
    category: p.category || undefined,
    url
  };
  if (image) product.image = [image];
  if (p.brand) product.brand = { "@type": "Brand", name: p.brand };
  if (price) {
    product.offers = {
      "@type": "Offer",
      url,
      price: String(price),
      priceCurrency: "EGP",
      availability: "https://schema.org/InStock",
      itemCondition: used ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: STORE }
    };
  }
  const crumbs = [
    { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE}/index.html` },
    { "@type": "ListItem", position: 2, name: "كل المنتجات", item: `${SITE}/products.html` }
  ];
  if (catEntry) crumbs.push({ "@type": "ListItem", position: 3, name: catEntry.h1, item: `${SITE}/category-${catEntry.slug}.html` });
  crumbs.push({ "@type": "ListItem", position: crumbs.length + 1, name: p.name, item: url });

  const img = p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}">` : '<div class="product-placeholder">▣</div>';
  const body = `    <nav class="muted" aria-label="مسار التصفح"><a href="index.html">الرئيسية</a> ← <a href="products.html">كل المنتجات</a>${catEntry ? ` ← <a href="category-${catEntry.slug}.html">${esc(catEntry.h1)}</a>` : ""}</nav>
    <article class="detail-card"><div>${img}</div><div><small class="eyebrow">${esc(p.category || "EL SHAYEB STORE")}</small><h1>${esc(p.name)}</h1><div class="price">${price ? money(price) : "اسأل عن السعر"}</div>${p.oldPrice ? `<del class="old-price">${money(p.oldPrice)}</del>` : ""}<p>${esc(p.description || "للاستفسار عن تفاصيل المنتج، تواصل معنا.")}</p><p>الحالة: ${esc(p.condition || "غير محدد")}</p>${p.brand ? `<p>الماركة: ${esc(p.brand)}</p>` : ""}<div class="card-actions"><button data-add="${esc(p.id)}">أضف للسلة</button><button class="wish" data-wish="${esc(p.id)}" aria-label="أضف للمفضلة">♡</button></div><p><a class="btn primary" target="_blank" rel="noopener" href="${esc(waLink(p))}">اطلب مباشرة</a></p><p class="muted">📍 ${STORE} — شارع الـ500، ${PLACE}</p></div></article>
${related.length ? `    <section class="section"><div class="section-head"><div><span class="eyebrow">RELATED</span><h2>منتجات مشابهة</h2></div></div><div class="product-grid">${related.map(r => card(r.p, r.file)).join("")}</div></section>` : ""}`;

  return layout({
    title, desc, canonical: url, image, ogType: "product",
    ld: [{ "@context": "https://schema.org", "@graph": [product, { "@type": "BreadcrumbList", itemListElement: crumbs }] }],
    body
  });
}

function categoryPage(entry, items, allCats) {
  const url = `${SITE}/category-${entry.slug}.html`;
  const title = truncate(`${entry.h1} | ${STORE} ${PLACE}`, 70);
  const desc = truncate(`${entry.desc} في ${STORE}، شارع الـ500، ${PLACE}. تصفح ${items.length} منتج واطلب مباشرة عبر واتساب ${PHONE}.`, 158);
  const list = {
    "@type": "ItemList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/${it.file}`, name: it.p.name }))
  };
  const crumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE}/index.html` },
      { "@type": "ListItem", position: 2, name: "كل المنتجات", item: `${SITE}/products.html` },
      { "@type": "ListItem", position: 3, name: entry.h1, item: url }
    ]
  };
  const body = `    <div class="section-head"><div><span class="eyebrow">CATEGORY</span><h1>${esc(entry.h1)}</h1><p class="muted">${esc(entry.desc)} في ${PLACE}.</p></div></div>
    ${catNav(allCats, entry.slug)}
    <div class="product-grid">${items.map(it => card(it.p, it.file)).join("")}</div>`;
  return layout({
    title, desc, canonical: url, image: absUrl(items[0] && items[0].p.image),
    ld: [{ "@context": "https://schema.org", "@graph": [list, crumbs] }],
    body
  });
}

/* ============ تحميل المنتجات ============ */
async function loadProducts() {
  const file = process.argv[2];
  let data;
  if (file) {
    data = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  } else {
    const res = await fetch(`${API_URL}?action=list&_=${Date.now()}`, { redirect: "follow" });
    if (!res.ok) throw new Error(`فشل الاتصال بالـ API (${res.status})`);
    data = await res.json();
  }
  const list = Array.isArray(data) ? data : Array.isArray(data.products) ? data.products : null;
  if (!list) throw new Error("صيغة بيانات غير متوقعة من الـ API");
  return list.filter(p => p && p.name && p.active !== false && String(p.active).toLowerCase() !== "false");
}

/* ============ التشغيل ============ */
(async () => {
  const products = await loadProducts();
  if (!products.length) throw new Error("مفيش منتجات نشطة. اتوقف عشان ما نمسحش الصفحات الحالية.");

  // مسح الصفحات المولّدة القديمة (بس اللي بتبدأ بـ product- و category-)
  for (const f of fs.readdirSync(ROOT)) {
    if (/^(product|category)-.+\.html$/.test(f)) fs.unlinkSync(path.join(ROOT, f));
  }

  // الأقسام
  const catNames = [...new Set(products.map(categoryOf).filter(Boolean))];
  const categories = catNames.map((name, i) => {
    const info = CATEGORY_INFO[name] || { h1: name, desc: `منتجات ${name}` };
    return { name, slug: categorySlug(name, i + 1), h1: info.h1, desc: info.desc };
  });
  const catByName = Object.fromEntries(categories.map(c => [c.name, c]));

  // ملفات المنتجات (مع التأكد إن الاسم مش متكرر)
  const used = new Set();
  const items = products.map((p, i) => {
    let file = productFile(p, i);
    if (used.has(file)) file = file.replace(/\.html$/, `-${i + 1}.html`);
    used.add(file);
    return { p, file, cat: catByName[categoryOf(p)] };
  });

  // صفحات المنتجات
  for (const it of items) {
    const related = items.filter(x => x !== it && x.cat && it.cat && x.cat.slug === it.cat.slug).slice(0, 4);
    fs.writeFileSync(path.join(ROOT, it.file), productPage(it.p, it.file, it.cat, related), "utf8");
  }

  // صفحات الأقسام
  for (const c of categories) {
    const inCat = items.filter(it => it.cat && it.cat.slug === c.slug);
    fs.writeFileSync(path.join(ROOT, `category-${c.slug}.html`), categoryPage(c, inCat, categories), "utf8");
  }

  // sitemap.xml
  const urls = [
    `${SITE}/index.html`,
    `${SITE}/products.html`,
    ...categories.map(c => `${SITE}/category-${c.slug}.html`),
    ...items.map(it => `${SITE}/${it.file}`)
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(u => `  <url><loc>${esc(u)}</loc></url>`)
    .join("\n")}\n</urlset>\n`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemap, "utf8");

  console.log(`تم: ${items.length} صفحة منتج، ${categories.length} صفحة قسم، و sitemap.xml فيه ${urls.length} رابط.`);
})().catch(err => {
  console.error("خطأ:", err.message);
  process.exit(1);
});
