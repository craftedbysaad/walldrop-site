// WallDrop — mobile menu
//
// The desktop nav's Desktop/Mobile dropdowns are hover-driven mega
// menus and stay exactly that on desktop. Below 900px they're replaced
// entirely by #mobile-nav, a separate full-height overlay with its own
// open/close state and its own Desktop/Mobile accordions — see nav.njk
// and the ".mobile-nav" rules in style.css for why these are kept
// fully independent instead of reusing the desktop dropdown markup.

const hamburgerBtn = document.getElementById('hamburger-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavClose = document.getElementById('mobile-nav-close');

// The menu is a drawer over a dimmed overlay (the .mobile-nav element
// itself). Scroll is locked on both <html> and <body>, since mobile Safari
// ignores overflow:hidden on body alone.
function openMobileNav() {
  mobileNav.classList.add('is-open');
  mobileNav.setAttribute('aria-hidden', 'false');
  hamburgerBtn.classList.add('is-active');
  hamburgerBtn.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('no-scroll');
  document.body.classList.add('no-scroll');
  mobileNavClose.focus({ preventScroll: true });
}

function closeMobileNav() {
  const wasOpen = mobileNav.classList.contains('is-open');
  mobileNav.classList.remove('is-open');
  mobileNav.setAttribute('aria-hidden', 'true');
  hamburgerBtn.classList.remove('is-active');
  hamburgerBtn.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('no-scroll');
  document.body.classList.remove('no-scroll');
  if (wasOpen && mobileNav.contains(document.activeElement)) hamburgerBtn.focus({ preventScroll: true });
}

// A tap on the dimmed overlay (outside the drawer) closes the menu.
mobileNav.addEventListener('click', (event) => {
  if (event.target === mobileNav) closeMobileNav();
});

hamburgerBtn.addEventListener('click', () => {
  if (mobileNav.classList.contains('is-open')) {
    closeMobileNav();
  } else {
    openMobileNav();
  }
});

mobileNavClose.addEventListener('click', closeMobileNav);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileNav.classList.contains('is-open')) {
    closeMobileNav();
  }
});

// Tapping an actual link inside the menu should close it, not leave it
// open behind the page it just navigated to.
mobileNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeMobileNav);
});

// Desktop/Mobile accordions inside the mobile menu — tapping one opens
// its category list; the other one(s) close, so only one is open at a time.
const accordionToggles = mobileNav.querySelectorAll('[data-accordion-toggle]');

accordionToggles.forEach((toggle) => {
  toggle.addEventListener('click', () => {
    const accordion = toggle.closest('.mobile-accordion');
    const isOpen = accordion.classList.contains('is-open');

    mobileNav.querySelectorAll('.mobile-accordion.is-open').forEach((open) => {
      open.classList.remove('is-open');
      open.querySelector('[data-accordion-toggle]').setAttribute('aria-expanded', 'false');
    });

    if (!isOpen) {
      accordion.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
    }
  });
});

// Footer link groups fold into accordions on phones (all closed to start)
// so the footer stays short. On wider screens they're plain titles and the
// buttons are taken out of the tab order.
(function initFooterAccordions() {
  const toggles = document.querySelectorAll('.footer-toggle');
  if (!toggles.length) return;
  const mq = window.matchMedia('(max-width: 767px)');
  function apply() {
    toggles.forEach((btn) => {
      const col = btn.closest('.footer-col');
      if (mq.matches) {
        btn.removeAttribute('tabindex');
        btn.setAttribute('aria-expanded', String(col.classList.contains('is-open')));
      } else {
        btn.setAttribute('tabindex', '-1');
        btn.removeAttribute('aria-expanded');
      }
    });
  }
  toggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!mq.matches) return;
      const col = btn.closest('.footer-col');
      col.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(col.classList.contains('is-open')));
    });
  });
  apply();
  mq.addEventListener('change', apply);
})();

// Floating header — stays the plain transparent pill look at the very
// top of the page, but gets a full-width backdrop (see .is-scrolled in
// style.css) once the page has actually scrolled, so content passing
// underneath doesn't show through the empty space around the pill.
const siteHeader = document.querySelector('.site-header');

function updateHeaderScrolled() {
  siteHeader.classList.toggle('is-scrolled', window.scrollY > 0);
}

updateHeaderScrolled();
window.addEventListener('scroll', updateHeaderScrolled, { passive: true });

// Fade sections (and the cards inside them) in as they scroll into view.
const revealEls = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  },
  // threshold: 0 — a .reveal section wraps its whole card grid, so it can
  // be hundreds/thousands of px tall. A ratio threshold (e.g. 0.15) needs
  // that much of the WHOLE section visible before firing, which the first
  // on-screen row of cards never satisfies on short mobile viewports —
  // they'd sit stuck at opacity 0 until scrolled well past the fold.
  // threshold 0 fires as soon as any part of the section is on screen.
  // The positive bottom margin fires it a little BEFORE the element reaches
  // the screen, so fast scrolling doesn't catch blank, still-fading areas.
  { threshold: 0, rootMargin: '0px 0px 5% 0px' }
);

// Stagger siblings inside a .reveal-group, then watch every .reveal element
// under root. Called again after search and favorites render their cards.
function observeReveals(root = document) {
  root.querySelectorAll('.reveal-group').forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      child.style.setProperty('--d', `${Math.min(i, 8) * 0.035}s`);
    });
  });
  root.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => revealObserver.observe(el));
}

observeReveals();

// ==========================================================
// Phone | Desktop switch. One shared choice for the whole site, kept on
// <html data-device="mobile|desktop"> (set before first paint by the
// inline script in base.njk) and saved in localStorage when a visitor
// picks one. CSS uses the attribute to show the matching grids
// ([data-device-panel]) and mark the active button, so every switch on
// the page, and every grid it controls, stays in sync automatically.
// ==========================================================
const DEVICE_KEY = 'walldrop_device';

function getDevice() {
  const current = document.documentElement.getAttribute('data-device');
  if (current === 'mobile' || current === 'desktop') return current;
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

function syncDeviceUI() {
  const device = getDevice();
  document.querySelectorAll('[data-device-set]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.deviceSet === device));
  });
  // "View all" links point at a category in the chosen format.
  document.querySelectorAll('[data-view-all]').forEach((link) => {
    const href = device === 'desktop' ? link.dataset.hrefDesktop : link.dataset.hrefMobile;
    if (href) link.setAttribute('href', href);
  });
}

function setDevice(device) {
  if (device !== 'mobile' && device !== 'desktop') return;
  document.documentElement.setAttribute('data-device', device);
  try {
    localStorage.setItem(DEVICE_KEY, device);
  } catch (err) {
    // Storage blocked: the choice still applies for this page view.
  }
  syncDeviceUI();
  document.dispatchEvent(new CustomEvent('walldrop:devicechange', { detail: device }));
}

document.querySelectorAll('[data-device-set]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.deviceSet !== getDevice()) setDevice(btn.dataset.deviceSet);
  });
});

syncDeviceUI();

// Shorter search placeholder on phones, where the long one gets cut off.
// Desktop keeps the original text.
(function swapMobilePlaceholders() {
  const inputs = document.querySelectorAll('[data-placeholder-mobile]');
  if (!inputs.length) return;
  const mq = window.matchMedia('(max-width: 767px)');
  inputs.forEach((input) => {
    input.dataset.placeholderDesktop = input.getAttribute('placeholder') || '';
  });
  function apply() {
    inputs.forEach((input) => {
      input.setAttribute('placeholder', mq.matches ? input.dataset.placeholderMobile : input.dataset.placeholderDesktop);
    });
  }
  apply();
  mq.addEventListener('change', apply);
})();

// ==========================================================
// Category page — filter chips + sort dropdown (real filtering,
// not decorative). Selection is written to the URL as ?chip=&sort=
// so it's shareable and survives the back button.
// ==========================================================
const chipRow = document.getElementById('chip-row');
const wallpaperGrid = document.getElementById('wallpaper-grid');

if (chipRow && wallpaperGrid) {
  const sortSelect = document.getElementById('sort-select');
  const chipEmpty = document.getElementById('chip-empty');
  const chips = Array.from(chipRow.querySelectorAll('.chip'));
  const cards = Array.from(wallpaperGrid.querySelectorAll('.wallpaper-card'));

  function readFilterState() {
    const params = new URLSearchParams(window.location.search);
    return {
      chip: params.get('chip') || 'all',
      sort: params.get('sort') || 'latest',
    };
  }

  function writeFilterState(state, push) {
    const params = new URLSearchParams(window.location.search);
    if (state.chip && state.chip !== 'all') params.set('chip', state.chip);
    else params.delete('chip');
    if (state.sort && state.sort !== 'latest') params.set('sort', state.sort);
    else params.delete('sort');
    const query = params.toString();
    const url = window.location.pathname + (query ? `?${query}` : '');
    if (push) window.history.pushState(state, '', url);
    else window.history.replaceState(state, '', url);
  }

  function applyFilterState(state) {
    chips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.chip === state.chip);
    });

    let visibleCount = 0;
    cards.forEach((card) => {
      const tags = (card.dataset.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
      const matches = state.chip === 'all' || card.dataset.subcategory === state.chip || tags.includes(state.chip);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    // Only for "this category has wallpapers, but none match the current
    // chip" — a category with zero wallpapers at all (cards.length === 0)
    // already has its own server-rendered message in the grid itself, so
    // this stays hidden then rather than showing two empty-states at once.
    if (chipEmpty) chipEmpty.hidden = visibleCount !== 0 || cards.length === 0;

    // Sort by re-appending cards in the desired order — CSS grid follows
    // DOM order, so this is enough without touching layout markup.
    const ordered = cards.slice();
    if (state.sort === 'oldest') {
      ordered.sort((a, b) => new Date(a.dataset.date) - new Date(b.dataset.date));
    } else if (state.sort === 'random') {
      for (let i = ordered.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      }
    } else {
      ordered.sort((a, b) => new Date(b.dataset.date) - new Date(a.dataset.date));
    }
    ordered.forEach((card) => wallpaperGrid.appendChild(card));
  }

  const initialFilterState = readFilterState();
  if (sortSelect) sortSelect.value = initialFilterState.sort;
  applyFilterState(initialFilterState);
  writeFilterState(initialFilterState, false);

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const state = readFilterState();
      state.chip = chip.dataset.chip;
      applyFilterState(state);
      writeFilterState(state, true);
    });
  });

  const chipEmptyReset = document.getElementById('chip-empty-reset');
  if (chipEmptyReset) {
    chipEmptyReset.addEventListener('click', () => {
      const state = readFilterState();
      state.chip = 'all';
      applyFilterState(state);
      writeFilterState(state, true);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      const state = readFilterState();
      state.sort = sortSelect.value;
      applyFilterState(state);
      writeFilterState(state, true);
    });
  }

  window.addEventListener('popstate', () => {
    const state = readFilterState();
    if (sortSelect) sortSelect.value = state.sort;
    applyFilterState(state);
  });
}

// ==========================================================
// Shared card rendering — used by both the /search/ results page and
// the /favorites/ page (both render wallpaper cards client-side from a
// build-time JSON index) so there's one implementation of "wallpaper
// data object -> the same markup/classes as wallpaperCard in
// macros.njk" instead of two copies drifting apart.
// ==========================================================
const heartIconSvg =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"></path></svg>';

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

// Mirrors mediaOrFallback in macros.njk: an image that loads or fails gets
// is-loaded on its parent, which removes the shimmer sweep.
function mediaMarkup(src, alt, gradientClass, cssClass, width, height) {
  const size = width && height ? ` width="${width}" height="${height}"` : '';
  if (src) {
    return `<img class="${cssClass}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${size} loading="lazy" decoding="async" onload="this.parentElement.classList.add('is-loaded');" onerror="this.style.display='none';this.nextElementSibling.style.display='block';this.parentElement.classList.add('is-loaded');"><div class="${cssClass} ${gradientClass || 'grad-1'}" style="display:none;"></div>`;
  }
  return `<div class="${cssClass} ${gradientClass || 'grad-1'}"></div>`;
}

// Same card as wallpaperCard in macros.njk: a wrapper div holding the link
// and a sibling Save heart, with the resolution badge shown on hover.
function renderWallpaperCard(item) {
  const ratio = item.category === 'desktop' ? 'ratio-16-9' : 'ratio-9-16';
  // Cards show the thumbnail (falls back to the full image) — the full
  // image itself is only ever linked from the wallpaper's own download
  // button, not loaded into a grid tile.
  const cardSrc = item.thumbnail || item.image;
  const hasImage = cardSrc ? ' has-image' : '';
  // Same size hint as the server-rendered card: 480px wide at the image's
  // real ratio (from its '3840 × 2160' resolution string).
  const dims = String(item.resolution || '').match(/(\d+)\s*[×x]\s*(\d+)/);
  const thumbH = dims ? Math.round((480 * dims[2]) / dims[1]) : (item.category === 'desktop' ? 270 : 853);
  const badge = item.label ? `<span class="res-badge">${escapeHtml(item.label)}</span>` : '';
  // Favorites ids are the wallpaper's file slug, the last part of its URL.
  const slug = item.slug || String(item.url || '').split('/').filter(Boolean).pop() || '';
  return `<div class="wallpaper-card reveal" data-category="${escapeHtml(item.category)}">
      <a href="${item.url}" class="card-link">
        <div class="thumb ${ratio}${hasImage}">
          ${mediaMarkup(cardSrc, item.imageAlt || item.title, item.gradientClass, 'thumb-bg', 480, thumbH)}
          ${badge}
        </div>
        <div class="card-info">
          <h3 class="card-title">${escapeHtml(item.title)}</h3>
        </div>
      </a>
      <button type="button" class="card-save" data-save-id="${escapeHtml(slug)}" aria-label="Save wallpaper" aria-pressed="false">${heartIconSvg}</button>
    </div>`;
}

// Search results and favorites mix portrait and landscape wallpapers. In
// one grid, a landscape card next to a tall portrait card leaves a big
// empty gap, so they're rendered as two groups instead, each in its own
// grid: Phone (9:16) and Desktop (16:9). The visitor's current Phone |
// Desktop choice goes first.
function renderGroupedCards(items, container) {
  const groups = [
    { key: 'mobile', title: 'Phone', gridClass: 'wallpaper-grid-mobile' },
    { key: 'desktop', title: 'Desktop', gridClass: 'wallpaper-grid-desktop' },
  ];
  if (getDevice() === 'desktop') groups.reverse();
  container.innerHTML = groups
    .map((g) => {
      const list = items.filter((item) => (item.category === 'desktop' ? 'desktop' : 'mobile') === g.key);
      if (!list.length) return '';
      return `<div class="result-group" data-group="${g.key}">
          <h3 class="result-group-title">${g.title} <span class="result-group-count">${list.length}</span></h3>
          <div class="${g.gridClass} reveal-group">${list.map(renderWallpaperCard).join('')}</div>
        </div>`;
    })
    .join('');
  syncCardSaves(container);
  observeReveals(container);
}

// Fetches /wallpapers-index.json once and caches the promise — the
// Favorites page, the header's "Surprise me" shuffle, and the detail
// "Surprise me" and the favorites page both need the same full wallpaper list, so
// whichever of them runs first on a given page fetches it and the rest
// reuse that same in-flight/resolved request instead of each firing
// their own.
let wallpaperIndexPromise = null;

function getWallpaperIndex() {
  if (!wallpaperIndexPromise) {
    wallpaperIndexPromise = fetch('/wallpapers-index.json').then((res) => res.json());
  }
  return wallpaperIndexPromise;
}

function renderArticleCard(item) {
  const hasImage = item.image ? ' has-image' : '';
  return `<a href="${item.url}" class="article-card reveal">
      <div class="thumb${hasImage}">${mediaMarkup(item.image, item.imageAlt, item.gradientClass, 'thumb-bg', 1200, 675)}</div>
      <div class="card-info">
        <p class="card-eyebrow">${escapeHtml(item.category)}</p>
        <h3 class="card-title">${escapeHtml(item.title)}</h3>
        <p class="card-excerpt">${escapeHtml(item.excerpt || '')}</p>
      </div>
    </a>`;
}

// ==========================================================
// Search page — fetches the build-time /search-index.json and
// matches title / tags / category / subcategory for wallpapers,
// title / category / excerpt for articles.
// ==========================================================
const searchWallpapersEl = document.getElementById('search-results-wallpapers');

if (searchWallpapersEl) {
  const searchArticlesEl = document.getElementById('search-results-articles');
  const wallpapersSection = document.getElementById('search-wallpapers-section');
  const articlesSection = document.getElementById('search-articles-section');
  const emptyEl = document.getElementById('search-empty');
  const emptyTextEl = document.getElementById('search-empty-text');
  const heading = document.getElementById('search-heading');
  const subheading = document.getElementById('search-subheading');
  const pageInput = document.getElementById('search-page-input');
  const formatChips = Array.from(document.querySelectorAll('[data-format-filter]'));
  const formatEmpty = document.getElementById('search-format-empty');
  const formatEmptyText = document.getElementById('search-format-empty-text');
  const formatShowAll = document.getElementById('search-format-show-all');

  // Phone | Desktop | All filter. Starts from the visitor's saved Phone /
  // Desktop choice; with none saved, phones get Phone and larger screens
  // get All. Picking Phone or Desktop here also saves it site-wide.
  let formatFilter = (() => {
    let saved = null;
    try {
      saved = localStorage.getItem(DEVICE_KEY);
    } catch (err) {
      saved = null;
    }
    if (saved === 'mobile' || saved === 'desktop') return saved;
    return window.innerWidth < 768 ? 'mobile' : 'all';
  })();

  function applyFormatFilter() {
    formatChips.forEach((chip) => {
      const active = chip.dataset.formatFilter === formatFilter;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
    const groups = Array.from(searchWallpapersEl.querySelectorAll('.result-group'));
    let visible = 0;
    groups.forEach((group) => {
      const show = formatFilter === 'all' || group.dataset.group === formatFilter;
      group.hidden = !show;
      if (show) visible += group.querySelectorAll('.wallpaper-card').length;
    });
    // Group headings only matter when both groups can show.
    searchWallpapersEl.classList.toggle('is-filtered', formatFilter !== 'all');
    if (formatEmpty) {
      formatEmpty.hidden = visible !== 0 || groups.length === 0;
      const label = formatFilter === 'mobile' ? 'phone' : 'desktop';
      if (formatEmptyText) formatEmptyText.textContent = `No ${label} wallpapers match this search.`;
    }
  }

  formatChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      formatFilter = chip.dataset.formatFilter;
      if (formatFilter !== 'all') setDevice(formatFilter);
      applyFormatFilter();
    });
  });

  if (formatShowAll) {
    formatShowAll.addEventListener('click', () => {
      formatFilter = 'all';
      applyFormatFilter();
    });
  }

  applyFormatFilter();

  function matchItem(item, needle) {
    const haystack = [item.title, item.category, item.subcategory, item.excerpt, ...(item.tags || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  }

  function runSearch(query) {
    const trimmed = (query || '').trim();
    if (pageInput) pageInput.value = trimmed;

    if (!trimmed) {
      if (heading) heading.textContent = 'Search wallpapers';
      if (subheading) subheading.textContent = 'Search by title, category, or tag.';
      wallpapersSection.hidden = true;
      articlesSection.hidden = true;
      emptyEl.hidden = true;
      return;
    }

    if (heading) heading.textContent = `Results for "${trimmed}"`;

    fetch('/search-index.json')
      .then((res) => res.json())
      .then((index) => {
        const needle = trimmed.toLowerCase();
        const matches = index.filter((item) => matchItem(item, needle));
        const wallpapers = matches.filter((item) => item.type === 'wallpaper');
        const articles = matches.filter((item) => item.type === 'article');

        if (matches.length === 0) {
          wallpapersSection.hidden = true;
          articlesSection.hidden = true;
          if (subheading) subheading.textContent = '';
          if (emptyTextEl) emptyTextEl.textContent = `No wallpapers found for "${trimmed}".`;
          emptyEl.hidden = false;
          return;
        }

        emptyEl.hidden = true;
        if (subheading) {
          const wallpaperCount = `${wallpapers.length} wallpaper${wallpapers.length === 1 ? '' : 's'}`;
          const articleCount = articles.length ? `, ${articles.length} article${articles.length === 1 ? '' : 's'}` : '';
          subheading.textContent = `${wallpaperCount}${articleCount} found.`;
        }

        if (wallpapers.length) {
          renderGroupedCards(wallpapers, searchWallpapersEl);
          applyFormatFilter();
          wallpapersSection.hidden = false;
        } else {
          wallpapersSection.hidden = true;
        }

        if (articles.length) {
          searchArticlesEl.innerHTML = articles.map(renderArticleCard).join('');
          observeReveals(searchArticlesEl);
          articlesSection.hidden = false;
        } else {
          articlesSection.hidden = true;
        }
      });
  }

  runSearch(new URLSearchParams(window.location.search).get('q'));
}

// ==========================================================
// Favorites — localStorage-only, no account (matches the site's
// "no signup" positioning). The heart button on wallpaper.njk toggles
// ids in this same key; the /favorites/ page cross-references those
// ids against the build-time /wallpapers-index.json and renders
// matches with the same renderWallpaperCard used above, so results
// look identical to every other wallpaper grid on the site.
// ==========================================================
const FAVORITES_KEY = 'walldrop_favorites';

function getFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    // localStorage disabled/unavailable — treat as "nothing saved" rather
    // than let the button or page break.
    return [];
  }
}

function setFavorites(ids) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch (err) {
    // Same as above — fail silently, the heart just won't persist.
  }
}

// Heart/save button on the wallpaper detail page.
const saveBtn = document.getElementById('save-btn');

if (saveBtn) {
  const wallpaperId = saveBtn.dataset.wallpaperId;

  function applySavedState(isSaved) {
    saveBtn.classList.toggle('is-saved', isSaved);
    saveBtn.setAttribute('aria-pressed', String(isSaved));
    saveBtn.setAttribute('aria-label', isSaved ? 'Remove from favorites' : 'Save to favorites');
  }

  applySavedState(getFavorites().includes(wallpaperId));

  saveBtn.addEventListener('click', () => {
    const favorites = getFavorites();
    const existingIndex = favorites.indexOf(wallpaperId);
    if (existingIndex === -1) {
      favorites.push(wallpaperId);
    } else {
      favorites.splice(existingIndex, 1);
    }
    setFavorites(favorites);
    applySavedState(existingIndex === -1);
    syncCardSaves();
  });
}

// ==========================================================
// Card Save hearts — the heart on every wallpaper card. Uses the same
// favorites list as the detail page's heart, so a wallpaper saved from a
// card shows up on /favorites/. The button sits next to the card's link,
// not inside it, and the click is stopped so it never opens the page.
// One delegated listener covers server-rendered cards and the ones search
// and favorites render later.
// ==========================================================
function syncCardSaves(root = document) {
  const saved = new Set(getFavorites());
  root.querySelectorAll('.card-save[data-save-id]').forEach((btn) => {
    const isSaved = saved.has(btn.dataset.saveId);
    btn.classList.toggle('is-saved', isSaved);
    btn.setAttribute('aria-pressed', String(isSaved));
  });
}

document.addEventListener('click', (event) => {
  const btn = event.target.closest('.card-save[data-save-id]');
  if (!btn) return;
  event.preventDefault();
  event.stopPropagation();
  const id = btn.dataset.saveId;
  const favorites = getFavorites();
  const index = favorites.indexOf(id);
  if (index === -1) favorites.push(id);
  else favorites.splice(index, 1);
  setFavorites(favorites);
  // Every card for this wallpaper on the page (it can appear in more than
  // one grid), plus the detail page's own heart if present.
  syncCardSaves();
  if (saveBtn && saveBtn.dataset.wallpaperId === id) {
    saveBtn.classList.toggle('is-saved', index === -1);
    saveBtn.setAttribute('aria-pressed', String(index === -1));
  }
});

syncCardSaves();

// The /favorites/ listing page itself.
const favoritesGrid = document.getElementById('favorites-grid');

if (favoritesGrid) {
  const favoritesEmpty = document.getElementById('favorites-empty');
  const savedIds = getFavorites();

  if (savedIds.length === 0) {
    favoritesEmpty.hidden = false;
  } else {
    getWallpaperIndex()
      .then((index) => {
        const bySlug = new Map(index.map((w) => [w.slug, w]));
        // A saved id that no longer exists (e.g. deleted from the CMS
        // since it was saved) is skipped silently rather than rendering
        // a broken card.
        const matches = savedIds.map((id) => bySlug.get(id)).filter(Boolean);
        if (matches.length === 0) {
          favoritesEmpty.hidden = false;
          return;
        }
        renderGroupedCards(matches, favoritesGrid);
      })
      .catch(() => {
        favoritesEmpty.hidden = false;
      });
  }
}

// ==========================================================
// "Surprise me" — header shuffle button. Picks a random wallpaper from
// wallpapers-index.json and navigates straight to its detail page. If
// the pick happens to be the wallpaper already on screen, it re-rolls
// once (not in a loop — a single re-roll is enough to make repeats rare
// without any risk of getting stuck). The link's real href is a safe
// browse-all page, used if the index fails to load.
// ==========================================================
const surpriseBtn = document.getElementById('surprise-btn');

if (surpriseBtn) {
  const surpriseFallbackHref = surpriseBtn.getAttribute('href');

  surpriseBtn.addEventListener('click', (event) => {
    event.preventDefault();
    const detailEl = document.querySelector('.wallpaper-detail');
    const currentSlug = detailEl ? detailEl.dataset.currentSlug : null;

    getWallpaperIndex()
      .then((index) => {
        if (!index.length) {
          window.location.href = surpriseFallbackHref;
          return;
        }
        let pick = index[Math.floor(Math.random() * index.length)];
        if (pick.slug === currentSlug && index.length > 1) {
          pick = index[Math.floor(Math.random() * index.length)];
        }
        window.location.href = pick.url;
      })
      .catch(() => {
        window.location.href = surpriseFallbackHref;
      });
  });
}


// ==========================================================
// Hero marquee. Slows to 20% on hover instead of stopping, so it keeps
// moving; pauses when it is off-screen, the tab is hidden, or focus is
// inside it; and does not auto-scroll for reduced-motion users. Touch
// taps do not trigger the hover slowdown.
// ==========================================================
(function initMarquee() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const SLOW_RATE = 0.2;

  // One controller per strip. A strip that is hidden at this screen size has
  // no running animation, so it is set up only when it is first shown.
  function setUp(marquee) {
    const track = marquee.querySelector('.track');
    let anim = null;
    let hovered = false;
    let focused = false;
    let inView = true;
    let rate = 1;
    let targetRate = 1;
    let rafId = null;
    let lastTs = null;

    // Ease the playback rate toward its target a little each frame. Changing
    // playbackRate keeps the current position, so nothing skips.
    function step(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = ts - lastTs;
      lastTs = ts;
      const diff = targetRate - rate;
      rate += diff * Math.min(1, dt / 120);
      anim.playbackRate = rate;
      if (Math.abs(diff) > 0.002) {
        rafId = requestAnimationFrame(step);
      } else {
        rate = targetRate;
        anim.playbackRate = rate;
        rafId = null;
        lastTs = null;
      }
    }

    function apply() {
      if (!anim) return;
      targetRate = hovered ? SLOW_RATE : 1;
      const shouldRun = inView && !document.hidden && !focused;
      if (!shouldRun) {
        anim.pause();
        return;
      }
      if (anim.playState !== 'running') anim.play();
      if (rafId === null) {
        lastTs = null;
        rafId = requestAnimationFrame(step);
      }
    }

    function start() {
      // Hidden strips have no animation yet. Retry while this strip is shown.
      const found = track.getAnimations()[0];
      if (!found) {
        if (marquee.offsetParent !== null) window.requestAnimationFrame(start);
        return;
      }
      anim = found;

      marquee.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        hovered = true;
        apply();
      });
      marquee.addEventListener('pointerleave', () => {
        hovered = false;
        apply();
      });
      // Only keyboard focus pauses the strip. A mouse click or tap also moves
      // focus, but it does not match :focus-visible, so it does not count.
      marquee.addEventListener('focusin', (event) => {
        if (!event.target.matches(':focus-visible')) return;
        focused = true;
        apply();
      });
      marquee.addEventListener('focusout', (event) => {
        if (marquee.contains(event.relatedTarget)) return;
        focused = false;
        apply();
      });

      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        apply();
      }).observe(marquee);

      document.addEventListener('visibilitychange', apply);

      apply();
    }

    // Back to normal speed and state, used when the page is restored from the
    // back/forward cache with the strip still paused or slowed.
    function reset() {
      hovered = false;
      focused = false;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = null;
      rate = 1;
      targetRate = 1;
      if (anim) {
        anim.playbackRate = 1;
        apply();
      }
    }

    start();
    return { marquee, reset };
  }

  const strips = Array.from(document.querySelectorAll('.marquee'));
  const started = new Set();

  const controllers = [];

  function startVisible() {
    strips.forEach((strip) => {
      if (strip.offsetParent !== null && !started.has(strip)) {
        started.add(strip);
        controllers.push(setUp(strip));
      }
    });
  }

  // Restored from the back/forward cache: the strip may have been left paused
  // (keyboard focus on a link that was then clicked) or slowed (a hover that
  // ended while the page was away). Reset it, and drop focus that is only a
  // mouse or tap click.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    controllers.forEach(({ marquee, reset }) => {
      const active = document.activeElement;
      if (active && marquee.contains(active) && !active.matches(':focus-visible')) active.blur();
      reset();
    });
  });

  startVisible();
  window.matchMedia('(max-width: 767px)').addEventListener('change', startVisible);
  // On phones the Phone | Desktop switch decides which strip shows.
  document.addEventListener('walldrop:devicechange', startVisible);
})();
