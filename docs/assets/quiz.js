const steps = [
  ['zones', 'Зоны'],
  ['experience', 'Опыт'],
  ['timing', 'Когда удобно'],
  ['result', 'Итог'],
];

const experienceOptions = [
  ['first', 'Впервые'],
  ['returning', 'Уже делал(а)'],
  ['skip', 'Пропустить'],
];

const timingOptions = [
  ['soon', 'В ближайшие дни'],
  ['next-week', 'На следующей неделе'],
  ['discuss', 'Хочу уточнить'],
];

const consultationTopics = [
  ['Подготовка', 'Спросите, когда лучше сбрить волосы в выбранной зоне и когда можно прийти после загара.'],
  ['Ощущения', 'Уточните, как охлаждают кожу и как попросить паузу во время процедуры.'],
  ['Курс', 'Спросите, когда оценивают результат и сколько стоит следующий сеанс.'],
];

const currency = new Intl.NumberFormat('ru-RU');
const rubles = value => `${currency.format(value)} ₽`;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function studioContactLinks(city) {
  const links = {};
  const phone = String(city.phone ?? '').replace(/[^+\d]/g, '');
  if (/^\+?\d{10,15}$/.test(phone)) {
    links.phone = { href: `tel:${phone}`, label: String(city.phoneLabel ?? city.phone) };
  }

  try {
    const url = new URL(city.telegram);
    if (url.origin === 'https://t.me' && /^\/[a-zA-Z0-9_+/-]+$/.test(url.pathname)) {
      links.telegram = url.href;
    }
  } catch {
    // A missing or malformed link leaves the other contact methods available.
  }
  return links;
}

function validPrice(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function estimate(city, selection) {
  if (!selection.length) return undefined;
  const ids = new Set(selection.map(zone => zone.id));
  const pack = city.packages?.find(item => validPrice(item.price)
    && item.zoneIds?.length === ids.size
    && [...ids].every(id => item.zoneIds.includes(id)));
  if (pack) return pack.price;

  const prices = selection.map(zone => city.prices?.[zone.id]);
  if (prices.every(validPrice)) return prices.reduce((sum, price) => sum + price, 0);
  return undefined;
}

function radioChoices(name, options, selected) {
  return options.map(([value, label]) => `<label class="quiz-option">
    <input type="radio" name="${name}" value="${value}"${selected === value ? ' checked' : ''}>
    <span class="quiz-option-body"><strong>${label}</strong></span>
  </label>`).join('');
}

export function initializeVisitQuiz(quiz, { zones, currentCity, siteBase }) {
  const form = quiz.querySelector('.quiz-main');
  const progress = quiz.querySelector('.quiz-progress');
  const panel = quiz.querySelector('[data-quiz-panel]');
  const aside = quiz.querySelector('[data-quiz-aside]');
  const zonesById = new Map(zones.map(zone => [zone.id, zone]));
  const picked = new Set();
  const answers = { experience: '', timing: '', consultation: false };
  let step = 0;
  let renderedCitySlug;

  function includedZones() {
    return new Set([...picked].flatMap(id => zonesById.get(id)?.includes ?? []));
  }

  function selection() {
    if (answers.consultation) return [];
    const included = includedZones();
    return zones.filter(zone => picked.has(zone.id) && !included.has(zone.id));
  }

  function renderProgress() {
    progress.innerHTML = `<ol class="quiz-steps">${steps.map(([, label], index) =>
      `<li${index === step ? ' aria-current="step"' : ''}${index < step ? ' class="is-complete"' : ''}><span>${index + 1}</span> ${label}</li>`
    ).join('')}</ol>`;
  }

  function updateAside() {
    const copy = [
      ['Зоны', 'Подберите визит', 'Выберите зоны или перейдите к консультации, если ещё решаете.'],
      ['Опыт', 'Подготовьтесь к разговору', 'Ответ о предыдущих процедурах поможет администратору понять, с чего начать.'],
      ['Время', 'Укажите удобный период', 'Администратор сможет предложить свободные окна на подходящие дни.'],
      ['Перед визитом', 'Подтвердите дату со студией', 'При записи администратор подтвердит стоимость и свободное время.'],
    ];
    const [label, title, description] = copy[step];
    const city = currentCity();
    renderedCitySlug = city.slug;
    aside.innerHTML = `<p class="quiz-aside-label">${label}</p>
      <p class="quiz-aside-title">${title}</p>
      <p class="quiz-aside-text">${description}</p>
      <p class="quiz-aside-context"><span data-current-city>${escapeHtml(city.name)}</span></p>`;
  }

  function actions(next) {
    return `<div class="quiz-actions">
      ${step > 0 ? '<button class="button button--light quiz-back" type="button" data-quiz-back>Назад</button>' : ''}
      <button class="button button--dark quiz-next" type="submit" data-quiz-next>${next}</button>
    </div>`;
  }

  function zonesPage() {
    return `<h3 class="quiz-heading" id="quiz-heading" tabindex="-1">Какие зоны вас интересуют?</h3>
      <div class="quiz-selection-intro">
        <p class="quiz-intro">Выберите одну или несколько зон.</p>
        <button class="quiz-help" type="button" data-quiz-consultation>Пока не знаю</button>
      </div>
      <fieldset class="quiz-options quiz-options--zones" aria-labelledby="quiz-heading">
        ${zones.map(zone => `<label class="quiz-option" data-quiz-zone>
          <input type="checkbox" name="quiz-zone" value="${escapeHtml(zone.id)}">
          <span class="quiz-option-body"><strong>${escapeHtml(zone.name)}</strong><small></small></span>
        </label>`).join('')}
      </fieldset>
      ${actions('Дальше')}`;
  }

  function experiencePage() {
    return `<h3 class="quiz-heading" id="quiz-heading" tabindex="-1">Вы уже делали лазерную эпиляцию?</h3>
      <fieldset class="quiz-options" aria-labelledby="quiz-heading">
        ${radioChoices('experience', experienceOptions, answers.experience)}
      </fieldset>
      ${actions('Дальше')}`;
  }

  function timingPage() {
    return `<h3 class="quiz-heading" id="quiz-heading" tabindex="-1">Когда вам удобно прийти?</h3>
      <fieldset class="quiz-options" aria-labelledby="quiz-heading">
        ${radioChoices('timing', timingOptions, answers.timing)}
      </fieldset>
      ${actions('Посмотреть итог')}`;
  }

  function resultDetails() {
    const city = currentCity();
    const selected = selection();
    const price = estimate(city, selected);
    const service = selected.map(zone => zone.name).join(', ') || 'Консультация по выбору зон';
    const experience = experienceOptions.find(([value]) => value === answers.experience)?.[1];
    const timing = timingOptions.find(([value]) => value === answers.timing)?.[1];
    const items = [
      ['Город', city.name],
      [answers.consultation ? 'Запрос' : 'Зоны', service],
      ...(experience && answers.experience !== 'skip' ? [['Опыт', experience]] : []),
      ['Когда удобно', timing],
    ];
    return { city, price, items };
  }

  function messageBody(items, price) {
    return [
      'Здравствуйте! Хочу обсудить визит в LaserMax.',
      ...items.map(([name, value]) => `${name}: ${value}`),
      ...(price === undefined ? [] : [`Расчёт по прайсу: ${rubles(price)} за визит`]),
    ].join('\n');
  }

  function resultPage() {
    const { city, price, items } = resultDetails();
    const contact = studioContactLinks(city);
    const message = messageBody(items, price);
    return `<div class="quiz-result">
      <h3 class="quiz-heading" id="quiz-heading" tabindex="-1">${answers.consultation ? 'Подготовьтесь к консультации' : 'Ваш визит'}</h3>
      <dl class="quiz-result-lines">${items.map(([term, value]) =>
        `<div><dt>${term}</dt><dd>${escapeHtml(value)}</dd></div>`
      ).join('')}</dl>
      ${price === undefined
        ? `<p class="quiz-intro">Стоимость уточнит администратор. ${answers.consultation ? ''
          : `<a href="${siteBase}cities/${escapeHtml(city.slug)}/#price-list">Посмотреть прайс</a>`}</p>`
        : `<p class="quiz-result-total"><strong>${rubles(price)}</strong> <span>за визит по прайсу</span></p>`}
      ${answers.consultation ? `<div class="quiz-guides">${consultationTopics.map(([label, text]) =>
        `<details name="quiz-guide"><summary>${label}</summary><p>${text}</p></details>`
      ).join('')}</div>` : ''}
      <p class="quiz-intro">Передайте ответы администратору, чтобы обсудить запись.</p>
      <div class="quiz-actions quiz-contact-links">
        ${contact.telegram ? `<a class="button button--dark" href="${escapeHtml(contact.telegram)}" target="_blank" rel="noopener noreferrer">Написать в Telegram</a>` : ''}
        ${contact.phone ? `<a class="button ${contact.telegram ? 'button--light' : 'button--dark'}" href="${contact.phone.href}">Позвонить в студию</a>` : ''}
        ${!contact.telegram && !contact.phone ? `<a class="button button--dark" href="${siteBase}cities/${escapeHtml(city.slug)}/">Страница студии</a>` : ''}
        <button class="button button--light" type="button" data-quiz-copy>Скопировать сообщение</button>
      </div>
      <p class="quiz-contact-status" role="status"></p>
      <label class="form-field quiz-message" hidden>Текст для администратора
        <textarea readonly rows="5">${escapeHtml(message)}</textarea>
      </label>
      <button class="quiz-help" type="button" data-quiz-edit>Изменить ответы</button>
    </div>`;
  }

  function updateControls() {
    const next = panel.querySelector('[data-quiz-next]');
    if (step !== 0) {
      if (next) next.disabled = !answers[steps[step][0]];
      return;
    }

    const included = includedZones();
    for (const label of panel.querySelectorAll('[data-quiz-zone]')) {
      const input = label.querySelector('input');
      const zone = zonesById.get(input.value);
      input.disabled = included.has(input.value);
      input.checked = picked.has(input.value) && !input.disabled;
      label.classList.toggle('is-included', input.disabled);
      label.querySelector('small').textContent = input.disabled ? 'Уже входит в выбранную зону'
        : (zone.includes ?? []).map(id => zonesById.get(id)?.name).filter(Boolean).join(', ');
    }
    next.disabled = ![...picked].some(id => !included.has(id));
  }

  function render(moveFocus = true) {
    const pages = [zonesPage, experiencePage, timingPage, resultPage];
    renderProgress();
    panel.innerHTML = pages[step]();
    updateControls();
    updateAside();
    if (moveFocus) panel.querySelector('.quiz-heading').focus();
  }

  form.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'quiz-zone') {
      if (input.checked) picked.add(input.value);
      else picked.delete(input.value);
    } else if (input.name === 'experience' || input.name === 'timing') {
      answers[input.name] = input.value;
    } else {
      return;
    }
    updateControls();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const button = panel.querySelector('[data-quiz-next]');
    if (!button || button.disabled) return;
    if (step === 0) answers.consultation = false;
    step += 1;
    render();
  });

  form.addEventListener('click', async event => {
    if (event.target.closest('[data-quiz-copy]')) {
      const message = panel.querySelector('.quiz-message');
      const textarea = message.querySelector('textarea');
      const status = panel.querySelector('.quiz-contact-status');
      try {
        await navigator.clipboard.writeText(textarea.value);
        status.textContent = 'Сообщение скопировано.';
      } catch {
        status.textContent = 'Выделили сообщение. Скопируйте его вручную.';
        message.hidden = false;
        textarea.focus();
        textarea.select();
      }
      return;
    }

    if (event.target.closest('[data-quiz-consultation]')) {
      answers.consultation = true;
      step = 1;
    } else if (event.target.closest('[data-quiz-back]')) {
      step -= 1;
    } else if (event.target.closest('[data-quiz-edit]')) {
      step = 0;
    } else {
      return;
    }
    render();
  });

  render(false);
  quiz.hidden = false;
  return () => {
    if (currentCity().slug === renderedCitySlug) return;
    if (step === steps.length - 1) render(false);
    else updateAside();
  };
}
