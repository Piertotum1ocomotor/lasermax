const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function animate(node, keyframes, options) {
  if (!node || reduceMotion.matches || typeof node.animate !== 'function') return;
  node.getAnimations?.().forEach(animation => animation.cancel());
  node.animate(keyframes, options);
}

function enter(node) {
  animate(node, [
    { opacity: .82, transform: 'translateY(12px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], { duration: 330, easing: 'cubic-bezier(.2,.75,.25,1)' });
}

function initAtlas(root) {
  const links = [...root.querySelectorAll('[data-atlas-link]')];
  const panels = [...root.querySelectorAll('[data-atlas-panel]')];
  const panelById = new Map(panels.map(panel => [panel.dataset.atlasPanel, panel]));
  let current = '';

  function show(slug, transition = true) {
    const focusLink = links.find(link => link.dataset.atlasLink === slug);
    const panel = panelById.get(slug);
    if (!panel || !focusLink || current === slug) return;
    current = slug;
    for (const link of links) {
      if (link === focusLink) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      link.setAttribute('aria-expanded', String(link === focusLink));
    }
    for (const item of panels) item.hidden = item !== panel;
    if (transition) enter(panel);
  }

  let city;
  try {
    city = localStorage.getItem('lasermax-city');
  } catch {
    city = undefined;
  }
  show(panelById.has(city) ? city : links[0]?.dataset.atlasLink, false);

  for (const link of links) {
    const panel = panelById.get(link.dataset.atlasLink);
    if (!panel) continue;
    panel.id ||= `atlas-${link.dataset.atlasLink}`;
    link.setAttribute('role', 'button');
    link.setAttribute('aria-controls', panel.id);
    link.addEventListener('keydown', event => {
      if (event.key !== ' ') return;
      event.preventDefault();
      show(link.dataset.atlasLink);
    });
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      show(link.dataset.atlasLink);
    });
  }
}

function initGallery(root) {
  const frames = [...root.querySelectorAll('[data-gallery-frame]')];
  const buttons = [...root.querySelectorAll('[data-gallery-button]')];
  const controls = root.querySelector('.gallery-controls');
  const stage = root.querySelector('.gallery-stage');
  if (frames.length < 2 || frames.length !== buttons.length || !controls || !stage) return;

  let activeIndex = 0;
  function show(index, transition = true) {
    activeIndex = (index + frames.length) % frames.length;
    frames.forEach((frame, i) => { frame.hidden = i !== activeIndex; });
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === activeIndex)));
    if (transition) {
      animate(frames[activeIndex], [
        { opacity: .35, transform: 'scale(1.017)' },
        { opacity: 1, transform: 'scale(1)' },
      ], { duration: 245, easing: 'ease-out' });
    }
  }

  show(0, false);
  root.classList.add('is-gallery-enhanced');
  controls.hidden = false;
  buttons.forEach((button, index) => button.addEventListener('click', () => show(index)));
  controls.addEventListener('keydown', event => {
    if (!buttons.includes(event.target)) return;
    const jump = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(event.key in jump)) return;
    event.preventDefault();
    show(activeIndex + jump[event.key]);
    buttons[activeIndex].focus();
  });
}

for (const atlas of document.querySelectorAll('[data-atlas]')) initAtlas(atlas);
for (const gallery of document.querySelectorAll('[data-gallery]')) initGallery(gallery);

if (!reduceMotion.matches && typeof IntersectionObserver === 'function') {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      enter(entry.target);
    }
  }, { threshold: .15 });
  for (const el of document.querySelectorAll('[data-enter]')) observer.observe(el);
}

const branchHero = document.querySelector('.branch-hero');
if (branchHero && typeof IntersectionObserver === 'function') {
  const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
  const observer = new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('is-past-branch-hero', entry.boundingClientRect.bottom <= headerHeight);
  }, { rootMargin: `-${headerHeight}px 0px 0px` });
  observer.observe(branchHero);
  document.body.classList.add('has-branch-hero-observer');
}
