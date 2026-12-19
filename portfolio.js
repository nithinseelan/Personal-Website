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
const orbit = document.querySelector('.orbit');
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
// Keep the destination selected while native smooth scrolling crosses other sections.
let destination = null;
let settleTimer;
function trackNavigation() {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    destination = null;
    markCurrentSection();
  }, 150);
}
header.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  destination = link.classList.contains('logo') ? 0 : navigation.indexOf(link);
  markCurrentSection();
});
function markCurrentSection() {
  if (destination !== null) trackNavigation();
  const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const active = destination ?? (atEnd ? targets.length - 1 :
    targets.findLastIndex(section => section.getBoundingClientRect().top <= 140));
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

const themeButton = document.querySelector('#theme');
const root = document.documentElement;
themeButton.setAttribute('aria-pressed', root.dataset.theme === 'dark');
themeButton.onclick = () => {
  const dark = root.dataset.theme !== 'dark';
  const theme = dark ? 'dark' : 'light';
  root.dataset.theme = theme;
  if (!reducedMotion.matches) {
    document.body.animate([{ opacity: .86 }, { opacity: 1 }], { duration: 200 });
  }
  themeButton.setAttribute('aria-pressed', dark);
  try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
};

const backToTop = document.querySelector('.to-top');
const roles = [...document.querySelectorAll('#experience article')];
function updateTimeline() {
  backToTop.hidden = scrollY < window.innerHeight * .8;
  const line = window.innerHeight * .46;
  const bounds = roles.map(role => role.getBoundingClientRect());
  const current = bounds.findLastIndex(rect => rect.top + 17 <= line);
  roles.forEach((role, i) => {
    const rect = bounds[i];
    const fraction = Math.min(1, Math.max(0, (line - rect.top - 17) / rect.height));
    role.style.setProperty('--fill', (fraction * 100).toFixed(1) + '%');
    role.classList.toggle('current', i === current && rect.bottom > 0);
  });
}
window.addEventListener('scroll', updateTimeline, {passive:true});
window.addEventListener('resize', updateTimeline);
updateTimeline();

const hoverPointer = matchMedia('(hover:hover) and (pointer:fine)');
document.querySelectorAll('.sky, .cards article, .primary, .outline').forEach(element => {
  const magnetic = element.matches('.primary,.outline');
  element.addEventListener('pointermove', event => {
    if (!hoverPointer.matches || reducedMotion.matches) return;
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (magnetic) {
      element.style.translate = (x / rect.width - .5) * 8 + 'px ' + (y / rect.height - .5) * 6 + 'px';
    } else {
      element.style.setProperty('--x', x + 'px');
      element.style.setProperty('--y', y + 'px');
    }
  });
  element.addEventListener('pointerleave', () => {
    for (const prop of ['--x','--y','translate']) element.style.removeProperty(prop);
  });
});

// Project sharing
const projects = [...document.querySelectorAll('.cards article')];
const notice = document.querySelector('.notice');
let noticeTimer;


for (const card of projects) {
  const button = document.createElement('button');
  const title = card.querySelector('h3').textContent;
  button.className = 'copy-link';
  button.title = 'Copy project link';
  button.setAttribute('aria-label', 'Copy link to ' + title);
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3m-4-10 3-3a4 4 0 0 1 6 6l-3 3"/></svg>';
  button.onclick = async () => {
    const url = new URL(location.href);
    url.hash = card.id;
    try {
      await navigator.clipboard.writeText(url.href);
      clearTimeout(noticeTimer);
      notice.textContent = 'Project link copied';
      noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2200);
    } catch {
      window.prompt('Copy project link', url.href);
    }
  };
  card.append(button);
}
