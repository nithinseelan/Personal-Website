const progress = document.querySelector('.progress');
function updateProgress() {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = 'scaleX(' + (range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0) + ')';
}
window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
updateProgress();
if ('ResizeObserver' in window) new ResizeObserver(updateProgress).observe(document.body);

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arrive');
      reveal.unobserve(entry.target);
    }
  });
  document.querySelectorAll('h2, article, .tools, .portrait').forEach(el => reveal.observe(el));
}

const portrait = document.querySelector('.portrait');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let awayFromTop = scrollY > 80;
window.addEventListener('scroll', () => {
  if (scrollY > 80) awayFromTop = true;
  if (!awayFromTop || scrollY > 0) return;
  awayFromTop = false;
  animatePortrait();
}, { passive: true });

window.addEventListener('load', animatePortrait, { once: true });

function animatePortrait() {
  if (reducedMotion.matches) return;

  portrait.animate(
    [
      { transform: 'perspective(1100px) rotateY(0deg)', easing: 'ease-in-out' },
      { transform: 'perspective(1100px) rotateY(-14deg)', offset: 0.4, easing: 'ease-in-out' },
      { transform: 'perspective(1100px) rotateY(0deg)' }
    ],
    { duration: 850 }
  );
}

const header = document.querySelector('header');
const menu = document.querySelector('#menu');
const links = document.querySelector('.links');
const orbit = document.querySelector('.orbit');
const mobile = matchMedia('(max-width: 800px)');
header.classList.add('enhanced');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
}
menu.onclick = () => {
  const opening = !links.classList.contains('open');
  toggleMenu(opening);
  if (opening) links.querySelector('a').focus({preventScroll:true});
};
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
mobile.addEventListener('change', () => toggleMenu(false));

const navigation = [...document.querySelectorAll('nav a[href^="#"]:not(.logo)')];
const targets = navigation.map(link => document.querySelector(link.hash));
function markCurrentSection() {
  const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const active = atEnd ? targets.length - 1 :
    targets.findLastIndex(section => section.getBoundingClientRect().top <= 140);
  header.classList.toggle('scrolled', scrollY > 8);
  if (!reducedMotion.matches && scrollY < 1000) {
    orbit.style.setProperty('--turn', Math.max(0, scrollY) * 0.09 + 'deg');
  }
  const current = navigation[active];
  const showIndicator = !mobile.matches && current?.parentElement === links;
  links.classList.toggle('ready', showIndicator);
  if (showIndicator) {
    links.style.setProperty('--indicator-width', current.offsetWidth + 'px');
    links.style.setProperty('--indicator-x', current.offsetLeft + 'px');
  }
  navigation.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markCurrentSection, { passive: true });
window.addEventListener('resize', markCurrentSection);
markCurrentSection();
document.fonts.ready.then(markCurrentSection);

// Keep each internship album independent and leave scrolling to the browser.
document.querySelectorAll('.album').forEach(album => {
  const photos = [...album.querySelectorAll('.print')];
  if (photos.length < 2) return;
  const output = album.querySelector('output');
  const stack = album.querySelector('.prints');
  let current = 0;
  function show(index) {
    current = (index + photos.length) % photos.length;
    photos.forEach((photo, i) => {
      photo.dataset.depth = (i - current + photos.length) % photos.length;
      photo.setAttribute('aria-hidden', i !== current);
    });
    const count = document.createElement('span');
    count.textContent = (current + 1) + ' / ' + photos.length;
    output.replaceChildren(photos[current].getAttribute('aria-label'), count);
  }
  const [previous, next] = album.querySelectorAll('button');
  previous.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  album.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  let start;
  stack.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    stack.setPointerCapture(event.pointerId);
    start = event.clientX;
  });
  stack.addEventListener('pointerup', event => {
    if (!event.isPrimary) return;
    const distance = event.clientX - start;
    if (Math.abs(distance) > 40) show(current + Math.sign(-distance));
  });
  show(0);
});

const finder = document.querySelector('#finder');
const query = finder.querySelector('input');
const results = finder.querySelector('.results');
const entries = navigation.map((link, i) => ({
  label: link.textContent.replace(' ↗', ''), group: 'Section', target: targets[i]
}));
function addEntries(selector, group, heading) {
  document.querySelectorAll(selector).forEach(target => {
    entries.push({ label: target.querySelector(heading).textContent, group, target });
  });
}
addEntries('#experience article', 'Experience', 'h3');
addEntries('.cards article', 'Project', 'h3');
addEntries('.leadership', 'Leadership', 'h4');
addEntries('#awards article', 'Award', 'h3');
document.querySelectorAll('.tools').forEach(target => {
  entries.push({label: target.previousElementSibling.textContent, group: 'Skills', target});
});

function renderMatches() {
  const term = query.value.trim().toLowerCase();
  const matches = entries.filter(({label, target, group}) =>
    label.toLowerCase().includes(term) ||
    (group !== 'Section' && target.textContent.toLowerCase().includes(term))
  );
  results.replaceChildren();
  if (!matches.length) results.textContent = 'No matches. Try Python, Oracle or GuruAI.';
  for (const {label, group, target} of matches) {
    const row = document.createElement('button');
    const category = document.createElement('span');
    category.textContent = group;
    row.append(label, category);
    row.onclick = () => {
      finder.close();
      target.tabIndex = -1;
      target.focus({preventScroll: true});
      target.scrollIntoView({block: group === 'Section' ? 'start' : 'center'});
    };
    results.append(row);
  }
  results.scrollTop = 0;
}
function openFinder() {
  query.value = '';
  renderMatches();
  finder.showModal();
  query.focus();
}
document.querySelector('#find').onclick = openFinder;
finder.querySelector('button').onclick = () => finder.close();
query.oninput = renderMatches;
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!finder.open) openFinder();
  }
});
finder.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target === query) results.firstElementChild?.click();
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const rows = [query, ...results.children];
  const step = event.key === 'ArrowDown' ? 1 : -1;
  rows[(rows.indexOf(document.activeElement) + step + rows.length) % rows.length].focus();
});

const copyStatus = document.querySelector('#copy-status');
let clearStatus;
document.querySelector('#copy-email').onclick = async () => {
  const address = document.querySelector('.email-row a').href.slice(7);
  try {
    await navigator.clipboard.writeText(address);
    copyStatus.textContent = 'Email copied';
  } catch {
    window.prompt('Copy email address', address);
  }
  clearTimeout(clearStatus);
  clearStatus = setTimeout(() => { copyStatus.textContent = ''; }, 2200);
};
