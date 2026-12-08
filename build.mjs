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
const navigation = [['#about', 'О сети'], ['cities/', 'Студии'], ['prices/', 'Цены'], ['first-visit/', 'Первый визит'], ['journal/', 'Блог']];
const routes = [];
const selectedPhotos = {
  'podgotovka-k-lazernoy-epilyatsii': 'photos/arhangelsk-studio-4.webp',
  'bolno-li-delat-lazernuyu-epilyatsiyu': 'photos/vladimir-studio-2.webp',
  'skolko-seansov-lazernoy-epilyatsii': 'photos/ivanovo-studio-3.webp',
};
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const url = path => `${base}${path}`;
const cityPath = city => `cities/${city.slug}/`;
const inCity = city => `${city.slug === 'vladimir' ? 'во' : 'в'} ${city.location}`;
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
  <link rel="stylesheet" href="${imageURL('style.css')}?v=5"><script type="module" src="${imageURL('app.js')}?v=4"></script>
  <script type="module" src="${imageURL('network.js')}?v=5"></script>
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

function editorialHead(title, lead = '', aside = '') {
  return `<div class="section-head section-heading--editorial" data-enter><div><h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}</div>${aside}</div>`;
}

function networkAbout() {
  return `<section class="section network-about" id="about"><div class="container about-layout">
    <div class="about-copy" data-enter>
      <h2>О LaserMax</h2>
      <p class="about-lead">Сеть студий лазерной эпиляции в девяти городах России.</p>
      <p>Первый визит начинается с разговора со специалистом. Вы обсудите зоны, подготовку, ощущения и особенности кожи и волос. Если вы уже проходили эпиляцию, расскажите о предыдущих сеансах, чтобы специалист мог лучше понять ваш опыт.</p>
      <p>Можно начать с одной зоны, например с подмышек, или выбрать комплекс. На консультации специалист объяснит, каких ощущений и результатов ждать от курса. Цены за сеанс и за комплексы зависят от города.</p>
      <a class="text-link" href="#cities">Выбрать студию</a>
    </div>
    <div class="about-media" data-enter>
      <figure>${img('photos/arhangelsk-studio-4.webp', 'Кабинет LaserMax в Архангельске')}<figcaption>Кабинет в Архангельске</figcaption></figure>
      <figure>${img('photos/vladimir-studio-2.webp', 'Кабинет LaserMax во Владимире')}<figcaption>Кабинет во Владимире</figcaption></figure>
    </div>
  </div></section>`;
}

function atlas() {
  return `<section class="section network-atlas" id="cities"><div class="container" data-atlas>
    ${editorialHead('Найдите свою студию', 'Выберите город, чтобы узнать адрес, часы работы и цены филиала.', link('cities/', 'Все адреса', 'text-link'))}
    <ul class="atlas-links" aria-label="Города LaserMax">${cities.map(city => `<li><a href="${url(cityPath(city))}" data-atlas-link="${esc(city.slug)}">${esc(city.name)}</a></li>`).join('')}</ul>
    <div class="atlas-panes">${cities.map((city, index) => {
      const photo = city.heroPhoto ?? city.gallery[0];
      return `<article class="atlas-panel" data-atlas-panel="${esc(city.slug)}"${index ? ' hidden' : ''}>
        <figure class="atlas-photo">${img(photo.file, photo.alt)}</figure>
        <div class="atlas-card"><h3>${esc(city.name)}</h3><p>${esc(city.address)}</p><p>${esc(city.hours)}</p>
          ${link(cityPath(city), 'Открыть студию', 'button button--dark')}
        </div>
      </article>`;
    }).join('')}</div>
  </div></section>`;
}

function firstOffer() {
  return `<section class="section network-offer" id="first-offer"><div class="container offer-layout">
    <div class="offer-copy" data-enter><h2><span>−50%</span> на первый сеанс</h2><p>Выберите филиал и уточните у администратора, действует ли скидка на нужную зону или комплекс.</p></div>
    <div class="offer-terms"><h3>Стоимость до визита</h3><p>В квизе отображается обычная цена по прайсу вашего города. Администратор подтвердит итоговую сумму с учётом акции и предложит удобное время.</p><a class="button button--dark" href="#booking">Рассчитать визит</a></div>
  </div></section>`;
}

function firstVisit() {
  return `<section class="section visit-section network-steps" id="first-visit"><div class="container">
    ${editorialHead('Как проходит визит', '', link('first-visit/', 'Подробнее о подготовке', 'text-link'))}
    <ol class="editorial-steps">${steps.map(x => `<li data-enter><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></li>`).join('')}</ol>
  </div></section>`;
}

function branchHero(city, title) {
  const photo = city.heroPhoto ?? city.gallery[0];
  return `<section class="branch-hero" aria-labelledby="branch-title"><div class="container branch-hero-grid">
    <div class="branch-hero-copy" data-enter>
      <nav class="breadcrumb" aria-label="Хлебные крошки"><ol><li>${link('', 'Главная')}</li><li>${link('cities/', 'Студии')}</li><li aria-current="page">${esc(city.name)}</li></ol></nav>
      <h1 id="branch-title">${esc(title)}</h1>
      <dl class="branch-facts">
        <div><dt>Адрес студии</dt><dd>${esc(city.address)}</dd></div>
        <div><dt>График</dt><dd>${esc(city.hours)}</dd></div>
        <div><dt>Телефон</dt><dd><a href="tel:${esc(city.phone)}">${esc(city.phoneLabel)}</a></dd></div>
      </dl>
      <div class="hero-actions"><a class="button button--dark" href="#booking">Рассчитать визит</a><a class="button button--light" href="#price-list">Смотреть цены</a></div>
      <p class="branch-first-offer"><strong>−50% на первый сеанс.</strong> Условия уточнит администратор.</p>
    </div>
    <figure class="branch-hero-media" data-enter><img src="${imageURL(photo.file)}" alt="${esc(photo.alt)}" fetchpriority="high" decoding="async"><figcaption>LaserMax ${esc(inCity(city))}</figcaption></figure>
  </div></section>
  <nav class="branch-nav" aria-label="Разделы филиала"><div class="container"><ul>
    <li><a href="#studio">Студия</a></li><li><a href="#price-list">Прайс</a></li><li><a href="#team">Специалисты</a></li><li><a href="#booking">Расчёт визита</a></li><li><a href="#contacts">Как добраться</a></li>
  </ul></div></nav>`;
}

function studio(city) {
  return `<section class="section studio-section" id="studio"><div class="container">
    ${editorialHead('Внутри студии', `Фотографии LaserMax ${inCity(city)}.`)}
    <div class="branch-gallery" data-gallery aria-label="Фотографии студии">
      <div class="gallery-stage">${city.gallery.map((photo, index) => `<figure class="gallery-slide" data-gallery-frame="${index}">${img(photo.file, photo.alt)}</figure>`).join('')}</div>
      <div class="gallery-controls" hidden>${city.gallery.map((photo, index) => `<button type="button" class="gallery-thumb" data-gallery-button="${index}" aria-label="Фото ${index + 1}" aria-pressed="${index === 0}">${img(photo.file)}</button>`).join('')}</div>
    </div>
  </div></section>`;
}

function prices(city) {
  const subscriptions = city.slug === 'vladimir';
  const featured = [
    ['Подмышки', /^Подмышечные впадины$/iu, 'underarms'],
    ['Классическое бикини', /^Бикини классическое$/iu, 'bikini'],
    ['Подмышки и бикини', /подмышки\s*\+\s*бикини[)\s]*$/iu],
    ['Ноги полностью', /^Ноги полностью(?:\s|$)/iu],
  ].map(([label, test, durationKey]) => {
    const row = city.table.find(item => test.test(item.label));
    const duration = durationKey && city.durations?.[durationKey];
    return row ? `<li><span>${esc(label)}${duration ? `<small class="price-duration">Около ${duration} мин</small>` : ''}</span><strong>${rubles(row.values[0])}</strong></li>` : '';
  }).join('');
  return `<section class="section rate-section branch-prices" id="price-list"><div class="container">
    ${editorialHead(`Цены ${inCity(city)}`, subscriptions ? 'В примерах указана цена за один сеанс. Тарифы абонементов есть в полном прайсе.' : 'Цены за один сеанс по прайсу студии, без учёта акции.')}
    <ul class="price-highlights">${featured}</ul>
    <details class="branch-rate-details"><summary>Весь прайс филиала</summary>
      <div class="rate-scroll" tabindex="0" role="region" aria-label="Таблица цен: ${esc(city.name)}"><table class="rate-table">
        <thead><tr><th scope="col">Зона или комплекс</th><th scope="col">1 сеанс</th>${subscriptions ? '<th scope="col">8 сеансов</th><th scope="col">10 сеансов</th><th scope="col">12 сеансов</th>' : ''}</tr></thead>
        <tbody>${city.table.map(row => `<tr><th scope="row">${esc(row.label)}</th>${row.values.map(value => `<td>${rubles(value)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </details>
  </div></section>`;
}

function team(city) {
  return `<section class="section team-section branch-team" id="team"><div class="container">
    ${editorialHead(`Специалисты ${inCity(city)}`)}
    <div class="team-grid">${city.staff.map(person => `<article class="team-person">
      ${img(person.file, `${person.name}, LaserMax, ${city.name}`)}
      <h3>${esc(person.name)}</h3>${person.experience ? `<p>Опыт работы: ${esc(person.experience)}</p>` : ''}
    </article>`).join('')}</div>
  </div></section>`;
}

function directions(city) {
  const query = encodeURIComponent(`LaserMax, ${city.name}, ${city.address}`);
  const map = typeof city.map === 'string' && /^https:\/\/(?:yandex\.ru|yandex\.com)\/maps\//u.test(city.map)
    ? city.map : `https://yandex.ru/maps/?text=${query}`;
  return `<section class="section branch-contact" id="contacts"><div class="container">
    ${editorialHead('Как добраться')}
    <div class="studio-contact"><div><p class="studio-address">${esc(city.name)}, ${esc(city.address)}</p><p>${esc(city.hours)}</p><p><a href="tel:${esc(city.phone)}">${esc(city.phoneLabel)}</a></p></div>
      <div>${contactLinks(city)}<a class="text-link" href="${esc(map)}" rel="noopener">Маршрут на Яндекс Картах</a></div>
    </div>
  </div></section>`;
}

const serviceQuestions = [
  { title: 'Как уточнить скидку на первый визит?', text: 'Для первой процедуры действует предложение со скидкой 50%. Перед записью администратор уточнит, на какие зоны и комплексы оно распространяется.' },
  ...questions
];

function faq(city) {
  const localQuestions = city ? [
    { title: 'Где находится студия и как она работает?', text: `${city.name}, ${city.address}. ${city.hours}.` },
    city.consultationFree && { title: 'Можно прийти только на консультацию?', text: 'Да, консультация перед процедурой бесплатная. Можно познакомиться со специалистом, обсудить интересующие зоны и подготовку.' },
    city.durations && { title: 'Сколько времени заложить на сеанс?', text: `Ориентиры по зонам: подмышки — ${city.durations.underarms} минут, бикини — ${city.durations.bikini} минут, голени — ${city.durations.shins} минут. Если планируете несколько зон или приходите впервые, уточните общую длительность при записи.` },
  ].filter(Boolean) : [];
  return `<section class="section faq-section" id="faq"><div class="container">${editorialHead('Частые вопросы')}
    <div class="faq-list">${[...localQuestions, ...serviceQuestions].map(q => `<details><summary>${esc(q.title)}</summary><p>${esc(q.text)}</p></details>`).join('')}</div>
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
    <div class="container light-hero-content"><div class="light-hero-copy network-hero-copy" data-enter>
      <p class="light-hero-offer">50% на первый сеанс</p>
      <h1 id="hero-title">Лазерная эпиляция <span class="network-hero-geography">в 9 городах</span></h1>
      <p class="light-hero-lead">Выберите студию поблизости, познакомьтесь со специалистами и узнайте стоимость визита.</p>
      <div class="hero-actions"><a class="button light-hero-action" href="#cities">Найти студию</a><a class="light-hero-link" href="#booking">Рассчитать визит</a></div>
    </div><p class="light-hero-caption">Иллюстрация студии</p></div>
  </section>
  ${networkAbout()}${atlas()}${firstOffer()}${firstVisit()}${quiz()}${faq()}${journal()}` });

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
  const title = `Лазерная эпиляция ${inCity(city)}`;
  const photo = city.heroPhoto ?? city.gallery[0];
  routes.push({ path: cityPath(city), city, kind: 'city-page', title, description: `LaserMax ${inCity(city)}. ${city.address}. Цены за сеанс, специалисты, фотографии и контакты.`, photo: photo.file,
    schema: { '@context':'https://schema.org', '@type':'BeautySalon', name:`LaserMax, ${city.name}`, url:origin+url(cityPath(city)), image:origin+imageURL(photo.file), telephone:city.phone, address:{'@type':'PostalAddress',addressLocality:city.name,streetAddress:city.address,addressCountry:'RU'}, openingHours:'Mo-Su 09:00-21:00' },
    content: `
    ${branchHero(city, title)}${studio(city)}${prices(city)}${team(city)}${firstVisit()}${quiz()}${faq(city)}${directions(city)}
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
