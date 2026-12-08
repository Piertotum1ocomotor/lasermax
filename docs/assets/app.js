import { cities, zones } from './data.js';
import { escapeHtml, initializeVisitQuiz, studioContactLinks } from './quiz.js?v=4';

const citiesBySlug = new Map(cities.map(city => [city.slug, city]));
const cityKey = 'lasermax-city';
const localCity = citiesBySlug.get(document.body.dataset.pageCity);
const siteBase = document.body.dataset.siteBase ?? '/lasermax/';
const refreshQuizzes = [];

function readCity() {
  try {
    return citiesBySlug.get(localStorage.getItem(cityKey));
  } catch {
    return undefined;
  }
}

function rememberCity(city) {
  try {
    localStorage.setItem(cityKey, city.slug);
  } catch {
    // A city page always exposes its own city independently of browser storage.
  }
}

function currentCity() {
  return localCity ?? readCity() ?? cities[0];
}

function updateCityLabels() {
  const city = currentCity();
  if (localCity) rememberCity(localCity);
  for (const name of document.querySelectorAll('[data-current-city]')) {
    name.textContent = city.name;
  }
  for (const link of document.querySelectorAll('#city-dialog [data-city-link]')) {
    if (link.dataset.cityLink === city.slug) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

function refreshCity() {
  updateCityLabels();
  for (const refresh of refreshQuizzes) refresh();
}

updateCityLabels();
window.addEventListener('pageshow', refreshCity);
window.addEventListener('storage', event => {
  if (event.key === cityKey && !localCity) refreshCity();
});

const hero = document.querySelector('.light-hero');
if (hero && typeof IntersectionObserver === 'function') {
  const headerHeight = document.querySelector('.site-header').getBoundingClientRect().height;
  const observer = new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('is-past-hero', entry.boundingClientRect.bottom <= headerHeight);
  }, { rootMargin: `-${headerHeight}px 0px 0px` });
  observer.observe(hero);
  document.body.classList.add('has-hero-observer');
}

const nav = document.querySelector('#site-nav');
const menuToggle = document.querySelector('.menu-toggle');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

setMenu(false);
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true' && !document.querySelector('dialog[open]')) {
    setMenu(false);
    menuToggle.focus();
  }
});

function isRegularClick(event) {
  return event.button === 0 && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

const cityDialog = document.querySelector('#city-dialog');
const bookingDialog = document.querySelector('#booking-dialog');
const bookingForm = bookingDialog?.querySelector('[data-booking-form]');
const bookingTitle = bookingDialog?.querySelector('#booking-title');
const bookingNote = bookingDialog?.querySelector('[data-booking-note]');
const bookingProgress = bookingDialog?.querySelector('[data-booking-progress]');
const dialogTriggers = new WeakMap();

function openDialog(dialog, trigger, heading) {
  dialogTriggers.set(dialog, trigger);
  dialog.showModal();
  heading?.focus();
}

for (const dialog of [cityDialog, bookingDialog]) {
  if (!dialog) continue;
  dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialogTriggers.get(dialog)?.focus();
    dialogTriggers.delete(dialog);
  });
}

for (const trigger of document.querySelectorAll('[data-city-trigger]')) {
  if (typeof cityDialog?.showModal !== 'function') continue;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', event => {
    if (!isRegularClick(event)) return;
    event.preventDefault();
    setMenu(false);
    updateCityLabels();
    openDialog(cityDialog, trigger, cityDialog.querySelector('h2'));
  });
}

for (const quiz of document.querySelectorAll('[data-visit-quiz]')) {
  refreshQuizzes.push(initializeVisitQuiz(quiz, { zones, currentCity, siteBase }));
}

function renderBooking(city) {
  const contact = studioContactLinks(city);
  bookingForm.querySelector('[data-booking-contacts]').innerHTML = `<div class="dialog-controls">
    ${contact.telegram ? `<a class="button button--dark" href="${escapeHtml(contact.telegram)}" target="_blank" rel="noopener noreferrer">Написать в Telegram</a>` : ''}
    ${contact.phone ? `<a class="button ${contact.telegram ? 'button--light' : 'button--dark'}" href="${contact.phone.href}">Позвонить: ${escapeHtml(contact.phone.label)}</a>` : ''}
    ${!contact.telegram && !contact.phone ? `<a class="button button--dark" href="${siteBase}cities/${escapeHtml(city.slug)}/">Страница студии</a>` : ''}
  </div>`;
}

if (bookingForm && typeof bookingDialog.showModal === 'function') {
  for (const trigger of document.querySelectorAll('[data-book]')) {
    trigger.setAttribute('aria-haspopup', 'dialog');
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-book]');
    if (!trigger || !isRegularClick(event)) return;
    event.preventDefault();
    setMenu(false);
    const city = currentCity();
    bookingTitle.textContent = 'Запись в LaserMax';
    if (bookingNote) bookingNote.textContent = 'Администратор подберёт свободное время и подтвердит стоимость.';
    if (bookingProgress) bookingProgress.hidden = true;
    bookingForm.innerHTML = `<label class="form-field">Город
      <select name="city">${cities.map(option =>
        `<option value="${escapeHtml(option.slug)}"${option.slug === city.slug ? ' selected' : ''}>${escapeHtml(option.name)}</option>`
      ).join('')}</select>
    </label><div data-booking-contacts></div>`;
    renderBooking(city);
    openDialog(bookingDialog, trigger, bookingTitle);
  });

  bookingForm.addEventListener('change', event => {
    if (event.target.name !== 'city') return;
    const city = citiesBySlug.get(event.target.value);
    if (city) renderBooking(city);
  });
  bookingForm.addEventListener('submit', event => event.preventDefault());
}
