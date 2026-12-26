// Writes everything search engines and link previews read, from index.html and lang.js:
// the <!-- seo --> block of index.html, the pages /ru/ /az/ /fr/, sitemap.xml and robots.txt.
//   node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';

const SITE = 'https://elmarnazarov.live', ROOT = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, ROOT), 'utf8').replace(/\r\n/g, '\n');
const save = (f, s) => { const u = new URL(f, ROOT); mkdirSync(new URL('.', u), { recursive: true }); writeFileSync(u, s); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const json = v => JSON.stringify(v).replaceAll('</', '<\\/'); // safe inside a script tag

const box = { window: {}, document: { documentElement: {} } }; vm.runInNewContext(read('lang.js'), box);
const { texts, all: says } = box.window.LANG;
const page = read('index.html');

// the English texts, by key
const EN = {};
const TEXTS = /(<(\w+)\b[^>]*\bdata-t="(\w+)"[^>]*>)([^<]*)(<\/\2>)/g, ATTRS = [['content', 'data-t-content'], ['aria-label', 'data-t-label']];
for (const m of page.matchAll(TEXTS)) EN[m[3]] ??= plain(m[4]);
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
for (const [tag] of page.matchAll(/<\w+[^>]*\bdata-t-(?:content|label)="[^>]*>/g)) for (const [a, key] of ATTRS) { const k = attr(tag, key); if (k) EN[k] ??= plain(attr(tag, a)); }
const marked = new Set([...page.matchAll(/\bdata-t(?:-content|-label)?="(\w+)"/g)].map(m => m[1]));
for (const k of marked) { if (!(k in EN)) throw new Error('no English text read for ' + k); for (const l in texts) if (!texts[l][k]) throw new Error(`${l}: no text for ${k}`); }
texts.en = EN;

const LANGS = {
  en: { locale: 'en_US', role: 'Lead Full-Stack Engineer', words: 'Elmar Nazarov, lead full-stack engineer, full-stack developer, AI engineer, machine learning engineer, LLM, RAG, AI agents, Python developer, FastAPI, Django, React, Next.js, tech lead' },
  ru: { locale: 'ru_RU', role: 'Ведущий full-stack инженер', words: 'Эльмар Назаров, full-stack разработчик, фулстек разработчик, фулстак инженер, ведущий разработчик, тимлид, техлид, ИИ разработчик, AI инженер, ML инженер, машинное обучение, LLM, RAG, ИИ-агенты, Python разработчик, FastAPI, Django, React, Next.js' },
  az: { locale: 'az_AZ', role: 'Aparıcı full-stack mühəndis', words: 'Elmar Nazarov, Elmar Nəzərov, full-stack proqramçı, full-stack developer, aparıcı proqramçı, süni intellekt mühəndisi, AI mühəndis, maşın öyrənməsi, ML mühəndis, LLM, RAG, Python proqramçı, FastAPI, Django, React, Next.js' },
  fr: { locale: 'fr_FR', role: 'Lead développeur full-stack', words: 'Elmar Nazarov, développeur full-stack, lead développeur, ingénieur full-stack, ingénieur IA, ingénieur machine learning, intelligence artificielle, LLM, RAG, agents IA, développeur Python, FastAPI, Django, React, Next.js, tech lead' },
};
const url = l => SITE + (l === 'en' ? '/' : `/${l}/`);
const updated = new Date(Date.parse(page.match(/id="asof">([^<]+)</)[1] + ' UTC')).toISOString().slice(0, 10);
const today = new Date().toISOString().slice(0, 10);

function data(l) {
  const t = texts[l], me = { '@id': SITE + '/#elmar' }, code = (name, about, langs) => ({ '@type': 'SoftwareSourceCode', name, description: t[about], codeRepository: 'https://github.com/ElmarNazarov/' + name, programmingLanguage: langs, author: me });
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'Elmar Nazarov', alternateName: ['Эльмар Назаров', 'elmarnazarov.live'], inLanguage: Object.keys(LANGS), publisher: me },
    { '@type': 'ProfilePage', '@id': url(l) + '#page', url: url(l), name: t.title, description: t.about, inLanguage: l, isPartOf: { '@id': SITE + '/#site' }, mainEntity: me, dateModified: today, primaryImageOfPage: `${SITE}/icons/og-${l}.png` },
    { '@type': 'Person', ...me, name: t.name, alternateName: ['Elmar Nazarov', 'Эльмар Назаров', 'Elmar Nəzərov', 'ElmarNazarov'].filter(n => n !== t.name), url: SITE + '/', image: SITE + '/icons/icon-512.png', jobTitle: LANGS[l].role, description: t.lead,
      sameAs: ['https://github.com/ElmarNazarov', 'https://www.linkedin.com/in/elmarnazarov', 'https://t.me/Elmar_N'],
      knowsAbout: ['Full-stack development', 'Software architecture', 'Artificial intelligence', 'Machine learning', 'Large language models', 'Retrieval-augmented generation', 'AI agents', 'Model Context Protocol', 'Distributed systems', 'ERP', 'CRM', 'Python', 'FastAPI', 'Django', 'TypeScript', 'React', 'Next.js', 'Go', 'Rust', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS'] },
    code('ContractLens', 'lens', ['Rust']), code('BugClone', 'bug'), code('RolloutLab', 'rollout', ['Go', 'Rust', 'TypeScript']), code('StateForensics', 'state', ['Go', 'Rust']),
  ] };
}
function seo(l) {
  const t = texts[l], x = LANGS[l], img = `${SITE}/icons/og-${l}.png`, meta = (k, v, a = 'name') => `<meta ${a}="${k}" content="${esc(v)}">`, og = (k, v) => meta('og:' + k, v, 'property');
  return [
    meta('keywords', x.words), meta('author', t.name), meta('robots', 'index, follow, max-image-preview:large, max-snippet:-1'), meta('theme-color', '#04201b'),
    meta('google-site-verification', '0Ad4e89zErJYLqKS7kdMeBOVWQ-BygfAsCXQr3XNAaE'), // Google Search Console: keep, or the site loses its confirmation
    `<link rel="canonical" href="${url(l)}">`, ...Object.keys(LANGS).map(k => `<link rel="alternate" hreflang="${k}" href="${url(k)}">`), `<link rel="alternate" hreflang="x-default" href="${url('en')}">`,
    '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">', '<link rel="icon" type="image/png" sizes="96x96" href="/icons/icon-96.png">', '<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="manifest" href="/site.webmanifest">',
    og('type', 'profile'), og('site_name', 'Elmar Nazarov'), og('url', url(l)), og('title', t.title), og('description', t.about), og('locale', x.locale), ...Object.keys(LANGS).filter(k => k !== l).map(k => og('locale:alternate', LANGS[k].locale)),
    og('image', img), og('image:width', '1200'), og('image:height', '630'), og('image:alt', `${t.name}. ${x.role}`), meta('twitter:card', 'summary_large_image'), meta('twitter:title', t.title), meta('twitter:description', t.about), meta('twitter:image', img),
    `<script type="application/ld+json">${json(data(l))}</script>`,
  ].join('\n');
}
const put = (s, a, b) => { if (!a.test(s)) throw new Error('not found in index.html: ' + a); return s.replace(a, b); };
const withSeo = l => put(page, /(<!-- seo:[^\n]*-->\n)[\s\S]*?(<!-- \/seo -->)/, (_, a, b) => a + seo(l) + '\n' + b);

save('index.html', withSeo('en'));
for (const l of Object.keys(LANGS).slice(1)) {
  const t = texts[l];
  let s = withSeo(l).replace(TEXTS, (_, a, tag, k, old, z) => a + esc(t[k]) + z);
  s = s.replace(/<\w+[^>]*\bdata-t-(?:content|label)="[^>]*>/g, tag => ATTRS.reduce((r, [a, key]) => { const k = attr(r, key); return k ? r.replace(new RegExp(`(\\s${a}=")[^"]*`), (_, p) => p + esc(t[k])) : r; }, tag));
  s = put(s, /<html lang="en">/, () => `<html lang="${l}">`);
  s = put(s, / aria-current="page"/, () => ''); s = put(s, new RegExp(`(<a [^>]*hreflang="${l}"[^>]*)>`), (_, a) => a + ' aria-current="page">');
  s = s.replace(/(data-stat="\w+">)([\d,]+)/g, (_, a, n) => a + says[l].number(+n.replace(/,/g, '')));
  s = put(s, /(id="asof">)[^<]+/, (_, a) => a + says[l].date(updated));
  s = put(s, /(<button id="sound"[^>]*>)[^<]*/, (_, a) => a + says[l].sound(true));
  s = put(s, /<script>LANG\.start\(\)<\/script>/, m => `<script type="application/json" id="en">${json(EN)}</script>\n${m}`);
  save(l + '/index.html', s.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- written by tools/build.mjs: change index.html or lang.js instead -->\n'));
}
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.keys(LANGS).map(l => `  <url><loc>${url(l)}</loc><lastmod>${today}</lastmod>${[...Object.keys(LANGS), 'x-default'].map(k => `<xhtml:link rel="alternate" hreflang="${k}" href="${url(k === 'x-default' ? 'en' : k)}"/>`).join('')}</url>`).join('\n')}
</urlset>
`);
save('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('ok', marked.size, 'texts x', Object.keys(LANGS).length);
