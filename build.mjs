import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { articles, questions, steps } from './content.mjs';

const output = fileURLToPath(new URL('./docs/', import.meta.url));
const { cities } = JSON.parse(await readFile(new URL('./locations.json', import.meta.url), 'utf8'));
const base = '/lasermax/';
const origin = 'https://piertotum1ocomotor.github.io';
const display = new Intl.NumberFormat('ru-RU');
const firstCity = cities[0];
const navigation = [['prices/', 'Цены'], ['first-visit/', 'Первый визит'], ['cities/', 'Студии'], ['journal/', 'Блог']];
const routes = [];
const selectedPhotos = {
  'podgotovka-k-lazernoy-epilyatsii': 'photos/arhangelsk-studio-4.webp',
  'bolno-li-delat-lazernuyu-epilyatsiyu': 'photos/vladimir-studio-2.webp',
  'skolko-seansov-lazernoy-epilyatsii': 'photos/ivanovo-studio-3.webp',
};
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const url = path => `${base}${path}`;
const cityPath = city => `cities/${city.slug}/`;
const articlePath = article => `journal/${article.slug}/`;
const imageURL = name => url(`assets/${name}`);
const rubles = n => n == null ? '—' : `${display.format(n)} ₽`;

function link(path, label, cls = '') {
  return `<a${cls ? ` class="${cls}"` : ''} href="${esc(url(path))}">${esc(label)}</a>`;
}

function book(label = 'Записаться', cls = 'button button--dark') {
  return `<a class="${cls}" href="${url('contacts/')}" data-book>${esc(label)}</a>`;
}

function contactLinks(city) {
  return `<div class="contact-links"><a class="button button--dark" href="tel:${city.phone}">Позвонить</a>${city.telegram ? `<a class="button button--light" href="${city.telegram}" rel="noopener">Telegram</a>` : ''}</div>`;
}

function brand() {
  return `<a class="brand laser-brand" href="${base}" aria-label="LaserMax — главная">Laser<span>Max</span></a>`;
}

function nav(path) {
  return navigation.map(([location, label]) => `<a href="${url(location)}"${path === location ? ' aria-current="page"' : ''}>${label}</a>`).join('');
}

function cityLinks(skip = '') {
  return cities.filter(city => city.slug !== skip).map(city => `<li><a href="${url(cityPath(city))}" data-city-link="${city.slug}">${city.name}</a></li>`).join('');
}

function header(path, city) {
  return `<a class="skip-link" href="#main">Перейти к содержанию</a>
  <header class="site-header"><div class="container header-inner">
    ${brand()}
    <nav id="site-nav" class="site-nav" aria-label="Основное меню">${nav(path)}</nav>
    <div class="header-actions">
      <a class="city-trigger" href="${url('cities/')}" data-city-trigger><span data-current-city>${city.name}</span><span class="chevron" aria-hidden="true"></span></a>
      ${book('Записаться', 'button button--dark desktop-book')}
      <button class="menu-toggle" type="button" aria-controls="site-nav"><span class="menu-icon" aria-hidden="true"></span><span class="visually-hidden">Меню</span></button>
    </div>
  </div></header>`;
}

function footer(path) {
  return `<footer class="site-footer"><div class="container footer-inner">
    <div class="footer-top">
      <div>${brand()}<p>Студии лазерной эпиляции</p></div>
      <nav aria-label="Навигация в подвале">${nav(path)}${link('contacts/', 'Контакты')}${link('vakansii/', 'Вакансии')}${link('franchise/', 'Франшиза')}</nav>
      <div>${book('Записаться', 'button button--light')}</div>
    </div>
    <div class="footer-bottom"><span>LaserMax © 2026</span><p>Имеются противопоказания. Нужна консультация специалиста.</p></div>
  </div></footer><div class="mobile-book">${book()}</div>`;
}

function dialogs() {
  return `<dialog class="dialog" id="city-dialog" aria-labelledby="city-dialog-title">
    <div class="dialog-inner"><button class="dialog-close" type="button" data-dialog-close aria-label="Закрыть">×</button>
      <h2 id="city-dialog-title" tabindex="-1">Выберите город</h2><ul class="city-link-list">${cityLinks()}</ul>
    </div>
  </dialog><dialog class="dialog" id="booking-dialog" aria-labelledby="booking-title">
    <div class="dialog-inner"><button class="dialog-close" type="button" data-dialog-close aria-label="Закрыть">×</button>
      <p class="dialog-progress" data-booking-progress hidden></p><h2 id="booking-title" tabindex="-1">Запись в LaserMax</h2>
      <p class="dialog-note" data-booking-note></p><div data-booking-form></div>
    </div>
  </dialog>`;
}

function layout({ path, title, description, content, city, kind = '', photo = 'studio-light.webp', schema }) {
  const home = path === '';
  const label = home ? title : `${title} | LaserMax`;
  return `<!doctype html><html lang="ru"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  ${path === '404.html' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${origin}${url(path)}">`}
  <meta name="theme-color" content="${home ? '#231815' : '#fbf7f4'}">
  <title>${esc(label)}</title><meta name="description" content="${esc(description)}">
  <meta property="og:type" content="${kind === 'article-page' ? 'article' : 'website'}">
  <meta property="og:title" content="${esc(label)}"><meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${origin}${imageURL(photo)}"><meta property="og:locale" content="ru_RU">
  <link rel="icon" href="${imageURL('favicon-laser.svg')}" type="image/svg+xml">
  <link rel="preload" href="${imageURL('golos-cyrillic.woff2')}" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${imageURL('style.css')}?v=4"><script type="module" src="${imageURL('app.js')}?v=4"></script>
  ${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>` : ''}
  </head><body data-site-base="${base}"${city ? ` data-page-city="${city.slug}"` : ''}>
  ${header(path, city ?? firstCity)}
  <main id="main" class="${kind}">${content}</main>
  ${footer(path)}${dialogs()}</body></html>\n`;
}

function img(name, alt = '', cls = '') {
  return `<img src="${imageURL(name)}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} loading="lazy" decoding="async">`;
}

function head(title, lead = '', aside = '') {
  return `<div class="section-head"><div><h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}</div>${aside}</div>`;
}

function hero(title, lead = '', actions = '', parent) {
  return `<section class="page-hero"><div class="container">
    <nav class="breadcrumb" aria-label="Хлебные крошки"><ol><li>${link('', 'Главная')}</li>${parent ? `<li>${link(...parent)}</li>` : ''}<li aria-current="page">${esc(title)}</li></ol></nav>
    <h1>${esc(title)}</h1>${lead ? `<p class="page-lead">${esc(lead)}</p>` : ''}${actions ? `<div class="hero-actions">${actions}</div>` : ''}
  </div></section>`;
}

function quiz() {
  return `<section class="section price-section"><div class="container" id="booking" tabindex="-1">
    ${head('Рассчитайте стоимость визита')}
    <div class="visit-quiz" data-visit-quiz hidden>
      <form class="quiz-main" aria-label="Расчёт визита"><nav class="quiz-progress" aria-label="Шаги подбора"></nav><div data-quiz-panel></div></form>
      <aside class="quiz-aside" aria-label="Детали визита"><div class="quiz-aside-content" data-quiz-aside></div></aside>
    </div>
    <noscript><p>${link('prices/', 'Посмотреть прайс')} · ${link('contacts/', 'Связаться со студией')}</p></noscript>
  </div></section>`;
}

function cityGrid() {
  return `<div class="cities-grid">${cities.map(city => `<a class="city-card" href="${url(cityPath(city))}" data-city-link="${city.slug}"><span>${city.name}<small>${esc(city.address)}</small></span></a>`).join('')}</div>`;
}

function citySection() {
  return `<section class="section cities-section" id="cities"><div class="container">${head('Девять городов', '', link('cities/', 'Все студии', 'text-link'))}${cityGrid()}</div></section>`;
}

function prices(city, id = 'price-list') {
  const subs = city.slug === 'vladimir';
  return `<section class="section rate-section" id="${id}"><div class="container">
    ${head(`Цены в ${city.location}`, subs ? 'Стоимость одного сеанса. В таблице также указаны цены за сеанс в абонементе.' : 'Стоимость одной процедуры в рублях.')}
    <div class="rate-scroll" tabindex="0" role="region" aria-label="Таблица цен: ${city.name}"><table class="rate-table">
      <thead><tr><th scope="col">Зона или комплекс</th><th scope="col">1 сеанс</th>${subs ? '<th scope="col">8 сеансов</th><th scope="col">10 сеансов</th><th scope="col">12 сеансов</th>' : ''}</tr></thead>
      <tbody>${city.table.map(row => `<tr><th scope="row">${esc(row.label)}</th>${row.values.map(value => `<td>${rubles(value)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </div></section>`;
}

function studio(city) {
  return `<section class="section studio-section" id="studio"><div class="container">
    ${head('Студия и контакты')}
    <div class="studio-contact"><div><p class="studio-address">${esc(city.address)}</p><p>${city.hours}</p><p><a href="tel:${city.phone}">${city.phoneLabel}</a></p></div>
    <div>${contactLinks(city)}<a class="text-link" href="https://yandex.ru/maps/?text=${encodeURIComponent(`LaserMax, ${city.name}, ${city.address}`)}" rel="noopener">Маршрут на Яндекс Картах</a></div></div>
    <div class="studio-gallery">${city.gallery.map(photo => img(photo.file, photo.alt)).join('')}</div>
  </div></section>`;
}

function team(city) {
  return `<section class="section team-section"><div class="container">
    ${head('Специалисты')}
    <div class="team-grid">${city.staff.map(person => `<article class="team-person">
      ${img(person.file, `${person.name}, LaserMax, ${city.name}`)}
      <h3>${esc(person.name)}</h3>${person.experience ? `<p>Опыт работы: ${esc(person.experience)}</p>` : ''}
    </article>`).join('')}</div>
  </div></section>`;
}

function firstVisit() {
  return `<section class="section visit-section" id="first-visit"><div class="container split-editorial">
    ${img('photos/arhangelsk-studio-4.webp', 'Кабинет LaserMax в Архангельске')}
    <div class="visit-copy"><h2>Как проходит первый визит</h2>
      <ol class="visit-steps">${steps.map(x => `<li><div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div></li>`).join('')}</ol>
      ${link('first-visit/', 'Подробнее о подготовке', 'text-link')}
    </div>
  </div></section>`;
}

const serviceQuestions = [
  { title: 'Как уточнить скидку на первый визит?', text: 'Для первой процедуры действует предложение со скидкой 50%. Перед записью администратор уточнит, на какие зоны и комплексы оно распространяется.' },
  ...questions
];

function faq() {
  return `<section class="section faq-section" id="faq"><div class="container">${head('Частые вопросы')}
    <div class="faq-list">${serviceQuestions.map(q => `<details><summary>${esc(q.title)}</summary><p>${esc(q.text)}</p></details>`).join('')}</div>
  </div></section>`;
}

function cards(items = articles) {
  return `<div class="grid article-grid">${items.map(article => `<a class="article-card" href="${url(articlePath(article))}">
    ${img(selectedPhotos[article.slug] ?? 'photos/vladimir-studio-2.webp')}
    <div class="article-card-copy"><p class="article-meta">${esc(article.category)} · ${esc(article.duration)}</p><h3>${esc(article.title)}</h3><p>${esc(article.description)}</p></div>
  </a>`).join('')}</div>`;
}

function journal() {
  return `<section class="section journal-section" id="journal"><div class="container">${head('Блог LaserMax', '', link('journal/', 'Все статьи', 'text-link'))}${cards()}</div></section>`;
}

routes.push({ path: '', kind: 'home', title: 'LaserMax — студии лазерной эпиляции', description: 'Лазерная эпиляция LaserMax в девяти городах. Цены, подготовка, адреса филиалов и расчёт стоимости визита.', content: `
  <section class="light-hero" aria-labelledby="hero-title">
    <img class="light-hero-photo" src="${imageURL('studio-light.webp')}" srcset="${imageURL('studio-light-sm.webp')} 920w, ${imageURL('studio-light.webp')} 1672w" sizes="(max-width: 430px) 200vw, (max-width: 850px) 125vw, 100vw" width="1672" height="941" fetchpriority="high" alt="Специалист готовит аппарат в кабинете при дневном свете">
    <div class="container light-hero-content"><div class="light-hero-copy">
      <p class="light-hero-offer">50% на первый сеанс</p>
      <h1 id="hero-title">Лазерная<br> эпиляция</h1>
      <p class="light-hero-lead">LaserMax в девяти городах. Выберите зоны и узнайте стоимость визита.</p>
      <div class="hero-actions"><a class="button light-hero-action" href="#booking">Выбрать зоны</a>${link('prices/', 'Смотреть прайс', 'light-hero-link')}</div>
    </div><p class="light-hero-caption">Иллюстрация студии</p></div>
  </section>
  ${quiz()}${citySection()}${firstVisit()}${faq()}${journal()}` });

routes.push({ path: 'prices/', title: 'Цены на лазерную эпиляцию', description: 'Цены LaserMax за один сеанс по городу, включая зоны и комплексы.', content: `
  ${hero('Цены на лазерную эпиляцию', 'Выберите город, чтобы посмотреть прайс именно вашего филиала. Для нескольких зон можно рассчитать стоимость визита.', '<a class="button button--dark" href="#booking">Рассчитать визит</a>')}
  <section class="section" id="price-list"><div class="container">${head('Прайс по городам')}${cityGrid()}</div></section>${quiz()}` });

routes.push({ path: 'first-visit/', title: 'Первый визит', description: 'Подготовка, ощущения и вопросы к специалисту перед первой лазерной эпиляцией в LaserMax.', content: `
  ${hero('Первый визит', 'Узнайте, как подготовиться и какие вопросы обсудить со специалистом.', book('Связаться со студией'))}
  <section class="section visit-section"><div class="container split-editorial">
    ${img('photos/arhangelsk-studio-4.webp','Кабинет LaserMax в Архангельске')}<div class="visit-copy"><h2>Перед процедурой</h2>
    <ol class="visit-steps">${steps.map(x => `<li><div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div></li>`).join('')}</ol>
    ${link(articlePath(articles[0]), 'Как подготовиться', 'text-link')}</div>
  </div></section>${faq()}` });

routes.push({ path: 'cities/', title: 'Студии LaserMax', description: 'Девять городов. Адреса, время работы и контакты студий лазерной эпиляции LaserMax.', content:
  `${hero('Студии LaserMax', 'Выберите город, чтобы посмотреть фотографии кабинета, специалистов, прайс и контакты.')}<section class="section"><div class="container">${cityGrid()}</div></section>` });

for (const city of cities) {
  const title = `Лазерная эпиляция в ${city.location}`;
  routes.push({ path: cityPath(city), city, kind: 'city-page', title, description: `LaserMax в ${city.location}. ${city.address}. Цены за сеанс, специалисты, фотографии и контакты.`, photo: city.gallery[0].file,
    schema: { '@context':'https://schema.org', '@type':'BeautySalon', name:`LaserMax, ${city.name}`, url:origin+url(cityPath(city)), image:origin+imageURL(city.gallery[0].file), telephone:city.phone, address:{'@type':'PostalAddress',addressLocality:city.name,streetAddress:city.address,addressCountry:'RU'}, openingHours:'Mo-Su 09:00-21:00' },
    content: `
    ${hero(title, `${city.address}. ${city.hours}.`, '<a class="button button--dark" href="#booking">Выбрать зоны</a><a class="button button--light" href="#price-list">Прайс филиала</a>', ['cities/', 'Студии'])}
    ${studio(city)}${prices(city)}${quiz()}${team(city)}${faq()}
    <section class="section cities-section"><div class="container">${head('Другие студии', '', link('cities/', 'Все города', 'text-link'))}</div></section>` });
}

routes.push({ path: 'contacts/', title: 'Контакты LaserMax', description: 'Адреса, телефоны и часы работы всех студий LaserMax.', content: `
  ${hero('Контакты LaserMax', 'Студии работают ежедневно с 09:00 до 21:00.')}
  <section class="section"><div class="container contact-grid">${cities.map(city => `<article><h2>${link(cityPath(city), city.name)}</h2><p>${esc(city.address)}</p><p><a href="tel:${city.phone}">${city.phoneLabel}</a></p>${contactLinks(city)}</article>`).join('')}</div></section>` });

routes.push({ path: 'journal/', title: 'Блог о лазерной эпиляции', description: 'Подготовка к лазерной эпиляции, ощущения во время визита и сроки курса.', content:
  `${hero('Блог о лазерной эпиляции', 'Подготовка, ощущения и ответы на вопросы о курсе.')}<section class="section"><div class="container">${cards()}</div></section>` });

for (const article of articles) {
  routes.push({ path: articlePath(article), kind: 'article-page', title: article.title, description: article.description, photo: selectedPhotos[article.slug] ?? 'photos/vladimir-studio-2.webp',
    content: `<article>
    ${hero(article.title, article.lead, '', ['journal/', 'Блог'])}
    <div class="section article-content"><div class="container prose">
      ${article.sections.map(([heading, text]) => `<section><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join('')}
      <section class="article-sources"><h2>Источники</h2><ul>${article.sources.map(([label, source]) => `<li><a href="${esc(source)}" rel="noopener">${esc(label)}</a></li>`).join('')}</ul></section>
      <div class="hero-actions">${link('first-visit/', 'Первый визит', 'button button--dark')}${link('prices/', 'Посмотреть цены', 'button button--light')}</div>
    </div></div>
  </article><section class="section journal-section"><div class="container">${head('Ещё из блога')}${cards(articles.filter(next => next !== article))}</div></section>` });
}

const hiring = new Set(['arhangelsk','vologda','ivanovo','kostroma','cherepovets','yaroslavl']);
routes.push({ path:'vakansii/', title:'Вакансии LaserMax', description:'Вакансии мастеров лазерной эпиляции в студиях LaserMax.', content: `
  ${hero('Вакансии LaserMax', 'Вакансии мастеров лазерной эпиляции в студиях сети. Условия работы можно уточнить по телефону выбранного филиала.')}
  <section class="section"><div class="container contact-grid">${cities.filter(city => hiring.has(city.slug)).map(city => `<article><h2>${link(cityPath(city), city.name)}</h2><p>Мастер лазерной эпиляции</p>${contactLinks(city)}</article>`).join('')}</div></section>` });

routes.push({ path:'franchise/', title:'Франшиза LaserMax', description:'Франшиза студии лазерной эпиляции LaserMax.', content: `
  ${hero('Франшиза LaserMax', 'Открытие студии лазерной эпиляции под брендом LaserMax.', link('contacts/', 'Связаться с сетью', 'button button--dark'))}
  <section class="section"><div class="container split-editorial">${img('photos/vladimir-studio-2.webp','Кабинет LaserMax во Владимире')}
  <div class="visit-copy"><h2>Студии сети</h2><p>LaserMax работает в девяти городах. На страницах филиалов есть фотографии кабинетов, адреса и информация об услугах.</p>${link('cities/', 'Посмотреть студии', 'text-link')}</div>
  </div></section>` });

routes.push({ path:'404.html', title:'Страница не найдена', description:'Проверьте адрес или выберите нужную страницу.', content:
  hero('Страница не найдена', 'Выберите студию или вернитесь на главную.', link('', 'На главную', 'button button--dark') + link('cities/', 'Студии', 'button button--light')) });

for (const route of routes) {
  const target = resolve(output, route.path.endsWith('.html') ? route.path : route.path + 'index.html');
  await mkdir(dirname(target), { recursive:true });
  await writeFile(target, layout(route));
}

await writeFile(resolve(output, '.nojekyll'), '');
await writeFile(resolve(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}${url('sitemap.xml')}\n`);
await writeFile(resolve(output, 'sitemap.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.filter(route => route.path !== '404.html').map(route => `\n  <url><loc>${origin}${url(route.path)}</loc></url>`).join('')}\n</urlset>\n`);
console.log(`Built ${routes.length} HTML pages.`);
