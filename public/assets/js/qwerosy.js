 (async () => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  try {
    const response = await fetch('/.netlify/functions/admin-api', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({action:'cards.public'}), credentials:'same-origin'});
    const data = await response.json();
    if (response.ok && Array.isArray(data.cards)) {
      const labels={ai:['AI WORKSPACE','✧'],cyber:['SECURITY LAB','⌘'],dev:['DEVELOPER TOOLS','{ }'],games:['ARCADE ZONE','🎮'],general:['EVERYDAY TOOLS','✦']};
      for (const card of data.cards) {
        const slug=String(card.slug||'').toLowerCase(); if(!slug || document.querySelector(`[data-card][data-slug="${CSS.escape(slug)}"]`)) continue;
        const cat=['ai','cyber','dev','games','general'].includes(card.category)?card.category:'general';
        let section=document.querySelector(`[data-category-section="${cat}"]`);
        if(!section){ section=document.createElement('section');section.className='project-category';section.id='category-'+cat;section.dataset.categorySection=cat;section.innerHTML=`<div class="category-heading"><div class="category-icon">${labels[cat][1]}</div><div class="category-title"><p class="eyebrow">${labels[cat][0]}</p><h3>${cat==='cyber'?'Siber güvenlik araçları':cat==='dev'?'Geliştirici araçları':cat==='games'?'Oyun merkezi':cat==='ai'?'Yapay zeka':'Genel araçlar'}</h3><p>Eklenen projeler.</p></div><span class="category-total">00</span><button class="collapse-button" type="button" aria-expanded="true">−</button></div><div class="project-grid" data-category-grid></div>`;document.querySelector('#projectGroups')?.append(section); }
        const grid=section.querySelector('[data-category-grid]'); if(!grid)continue;
        const href=String(card.url||('/'+slug+'/'));
        const article=document.createElement('article');article.className='tool-card';article.dataset.card='';article.dataset.category=cat;article.dataset.slug=slug;article.dataset.search=`${card.name||''} ${card.description||''} ${slug}`.toLocaleLowerCase('tr-TR');
        const a=document.createElement('a');a.className='tool-card-main';a.href=href;a.dataset.projectLink='';
        const top=document.createElement('div');top.className='tool-card-top';const icon=document.createElement('span');icon.className='tool-icon';if(card.logo&&/^https:\/\//i.test(card.logo)){const img=document.createElement('img');img.src=card.logo;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.style.cssText='width:34px;height:34px;object-fit:contain;border-radius:8px';icon.append(img)}else icon.textContent='✦';const tag=document.createElement('span');tag.className='tool-tag';tag.textContent=labels[cat][0];top.append(icon,tag);
        const h=document.createElement('h4');h.textContent=card.name||slug;const desc=document.createElement('p');desc.textContent=card.description||'';const open=document.createElement('span');open.className='tool-open';open.textContent='Aracı aç ↗';a.append(top,h,desc,open);
        const fav=document.createElement('button');fav.className='favorite-button';fav.type='button';fav.dataset.favorite='';fav.setAttribute('aria-pressed','false');fav.textContent='♡';fav.setAttribute('aria-label','Favorilere ekle');article.append(a,fav);grid.append(article);
        const total=section.querySelector('.category-total');if(total)total.textContent=String(grid.querySelectorAll('[data-card]').length).padStart(2,'0');
      }
    }
  } catch {}

  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const search = $('#projectSearch');
  const cards = $$('[data-card]');
  const groups = $$('[data-category-section]');
  const count = $('#visibleCount');
  const noResults = $('#noResults');
  const categoryButtons = $$('[data-category-filter]');
  const modeButtons = $$('[data-filter]');
  let category = 'all';
  let mode = 'all';
  let favoriteIds = [];
  let recentIds = [];
  function cardId(card) { return (card.dataset.slug || '').toLowerCase(); }
  function updateFavorites() {
    $$('[data-favorite]').forEach(button => {
      const card = button.closest('[data-card]');
      const active = favoriteIds.includes(cardId(card));
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? '♥' : '♡';
      button.setAttribute('aria-label', active ? 'Favorilerden çıkar' : 'Favorilere ekle');
    });
  }
  function renderRecent() {
    const wrap = $('#recentWrap'), list = $('#recentList');
    if (!wrap || !list) return;
    const recentCards = recentIds.map(id => cards.find(card => cardId(card) === id)).filter(Boolean).slice(0, 6);
    list.replaceChildren();
    recentCards.forEach(card => {
      const link = card.querySelector('[data-project-link]');
      if (!link) return;
      const a = document.createElement('a'); a.href = link.href; a.textContent = card.querySelector('h4')?.textContent || 'Proje';
      if (link.target === '_blank') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      list.appendChild(a);
    });
    wrap.hidden = recentCards.length === 0;
  }
  function applyFilters() {
    const query = (search?.value || '').trim().toLocaleLowerCase('tr-TR');
    let visible = 0;
    cards.forEach(card => {
      const matchesCategory = category === 'all' || card.dataset.category === category;
      const matchesMode = mode !== 'favorites' || favoriteIds.includes(cardId(card));
      const haystack = (card.dataset.search || '').toLocaleLowerCase('tr-TR');
      const matchesSearch = !query || haystack.includes(query);
      const show = matchesCategory && matchesMode && matchesSearch;
      card.hidden = !show;
      if (show) visible++;
    });
    groups.forEach(group => {
      const hasVisible = $$('[data-card]', group).some(card => !card.hidden);
      const locked = !!$('.locked-card', group);
      group.hidden = (category !== 'all' && group.dataset.categorySection !== category) || (locked && (query.length > 0 || mode === 'favorites'));
      if (!hasVisible && !locked) group.hidden = true;
    });
    if (count) count.textContent = String(visible).padStart(2, '0');
    if (noResults) noResults.hidden = visible !== 0;
    updateFavorites();
  }
  $$( '[data-favorite]' ).forEach(button => button.addEventListener('click', () => {
    const id = cardId(button.closest('[data-card]'));
    if (!id) return;
    favoriteIds = favoriteIds.includes(id) ? favoriteIds.filter(x => x !== id) : [id, ...favoriteIds];
    applyFilters();
  }));
  cards.forEach(card => {
    const link = $('[data-project-link]', card);
    link?.addEventListener('click', () => {
      const id = cardId(card); if (!id) return;
      recentIds = [id, ...recentIds.filter(x => x !== id)].slice(0, 12);
    });
  });
  search?.addEventListener('input', applyFilters);
  categoryButtons.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.categoryFilter || 'all';
    categoryButtons.forEach(item => item.classList.toggle('active', item === button));
    applyFilters();
  }));
  modeButtons.forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.filter || 'all';
    modeButtons.forEach(item => item.classList.toggle('active', item === button));
    applyFilters();
  }));
  $$('.collapse-button').forEach(button => button.addEventListener('click', () => {
    const group = button.closest('.project-category');
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    button.textContent = open ? '+' : '−';
    group.classList.toggle('is-collapsed', open);
    button.setAttribute('aria-label', open ? 'Kategoriyi genişlet' : 'Kategoriyi daralt');
  }));
  $('#clearRecent')?.addEventListener('click', () => { recentIds = []; renderRecent(); });

  const panel = $('#sidePanel'), scrim = $('#panelScrim'), menu = $('#menuToggle');
  function setPanel(open) {
    panel?.classList.toggle('open', open); scrim?.classList.toggle('open', open);
    panel?.setAttribute('aria-hidden', String(!open)); panel?.toggleAttribute('inert', !open);
    menu?.setAttribute('aria-expanded', String(open));
    if (open) $('#panelClose')?.focus(); else menu?.focus();
  }
  menu?.addEventListener('click', () => setPanel(!panel.classList.contains('open')));
  $('#panelClose')?.addEventListener('click', () => setPanel(false));
  scrim?.addEventListener('click', () => setPanel(false));
  $$('#sidePanel a').forEach(link => link.addEventListener('click', () => setPanel(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setPanel(false);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search?.focus(); }
  });

  updateFavorites(); renderRecent(); applyFilters();

  // Cards reveal as they enter the viewport; the page remains visible without JS.
  const motionOff = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!motionOff && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('reveal-ready');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -28px 0px' });
    cards.forEach((card, index) => {
      card.style.transitionDelay = `${Math.min(index % 3, 2) * 65}ms`;
      observer.observe(card);
    });
  } else {
    cards.forEach(card => card.classList.add('is-visible'));
  }
})();
