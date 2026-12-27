document.querySelectorAll('#menu button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#menu button').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    if (btn.dataset.tab === 'map' && window.codexMap) {
      setTimeout(() => window.codexMap.invalidateSize(), 50);
    }
  });
});

let partyCache = [];

function openManifesto(pg) {
  const modal = document.getElementById('manifesto-modal');
  const content = document.getElementById('modal-content');
  if (!modal || !content) return;

  const m = pg.manifesto || {};
  const traitsHtml = (m.traits || []).map((t) => `<li>${t}</li>`).join('');
  const gearHtml = (pg.gear || []).map((item) => `<span class="char-tag">${item}</span>`).join('');
  const isDmOnly = m.secret && m.secret.dmOnly;
  const secretText = m.secret ? (typeof m.secret === 'string' ? m.secret : m.secret.text) : '';

  content.innerHTML = `
    <div class="manifesto-head">
      <img src="${pg.portrait}" alt="${pg.name}" onerror="this.style.display='none'" />
      <div>
        <h2 id="modal-title">${pg.name}</h2>
        <div class="char-meta">${pg.title} · ${pg.role}</div>
        <p class="char-meta" style="margin-top:6px;">
          <strong>Archetipo:</strong> ${m.archetype || '—'}<br>
          <strong>Allineamento:</strong> ${m.alignment || pg.alignment || 'Da confermare'}
        </p>
        <blockquote class="char-motto">“${pg.motto || 'Da confermare'}”</blockquote>
        <div class="char-tags">${gearHtml}</div>
      </div>
    </div>

    <div class="manifesto-grid">
      <div class="manifesto-block full">
        <h4>Concept</h4>
        <p>${m.concept || pg.summary || '—'}</p>
      </div>

      <div class="manifesto-block">
        <h4>Tratti</h4>
        <ul>${traitsHtml || '<li>Da completare</li>'}</ul>
      </div>

      <div class="manifesto-block">
        <h4>Estetica</h4>
        <p>${m.aesthetics || '—'}</p>
      </div>

      <div class="manifesto-block">
        <h4>Difetti</h4>
        <p>${m.personality_flaws || '—'}</p>
      </div>

      <div class="manifesto-block">
        <h4>Stile / Combattimento</h4>
        <p>${m.rock_fantasy || m.combat_style || '—'}</p>
      </div>

      ${secretText ? `
        <div class="manifesto-block full secret-block">
          <h4>Segreto ${isDmOnly ? '(Spoiler / DM)' : ''}</h4>
          ${isDmOnly
            ? `<button type="button" class="secret-toggle" onclick="this.nextElementSibling.classList.toggle('hidden'); this.textContent = this.nextElementSibling.classList.contains('hidden') ? 'Mostra segreto' : 'Nascondi segreto';">Mostra segreto</button>
               <p class="secret-text hidden" style="margin-top:8px;">${secretText}</p>`
            : `<p>${secretText}</p>`}
        </div>
      ` : ''}
    </div>
  `;

  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
}

function closeManifesto() {
  const modal = document.getElementById('manifesto-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
}

document.addEventListener('click', (e) => {
  if (e.target.matches('[data-close-modal]')) closeManifesto();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeManifesto();
});

async function loadParty() {
  const grid = document.getElementById('party-grid');
  if (!grid) return;

  try {
    const res = await fetch('data/party.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    partyCache = await res.json();

    grid.innerHTML = partyCache.map((pg, idx) => `
      <article class="char-card" data-pg-index="${idx}" tabindex="0" role="button" aria-label="Apri manifesto di ${pg.name}">
        <div class="char-portrait-wrap">
          <img src="${pg.portrait}" alt="${pg.name}" onerror="this.style.display='none'" />
        </div>
        <div class="char-body">
          <h3 class="char-name">${pg.name}</h3>
          <div class="char-meta">${pg.title} · ${pg.role}</div>
          <blockquote class="char-motto">“${pg.motto}”</blockquote>
          <p class="char-summary">${pg.summary}</p>
          <div class="char-tags">
            ${(pg.gear || []).map((item) => `<span class="char-tag">${item}</span>`).join('')}
          </div>
          <div class="char-open-hint">Apri Manifesto →</div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.char-card').forEach((card) => {
      const open = () => openManifesto(partyCache[Number(card.dataset.pgIndex)]);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  } catch (err) {
    grid.innerHTML = `<p>Impossibile caricare i PG (${err.message}).</p>`;
  }
}

let chroniclesCache = [];
let activeChronicleAct = 'Tutti';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function activateTab(tabName) {
  const targetBtn = document.querySelector(`#menu button[data-tab="${tabName}"]`);
  const targetTab = document.getElementById(`tab-${tabName}`);
  if (!targetTab) return;

  document.querySelectorAll('#menu button').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));

  if (targetBtn) targetBtn.classList.add('active');
  targetTab.classList.add('active');

  if (tabName === 'map' && window.codexMap) {
    setTimeout(() => window.codexMap.invalidateSize(), 50);
  }
}

function jumpToTimelineIndex(index) {
  activateTab('map');

  if (typeof window.setTimelineIndex === 'function') {
    window.setTimelineIndex(index);
    return;
  }
  if (typeof window.goToTimelineStep === 'function') {
    window.goToTimelineStep(index);
    return;
  }

  const slider = document.querySelector('#timeline-slider, input[type="range"]');
  if (slider) {
    slider.value = String(index);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function renderChronicles() {
  const listEl = document.getElementById('chronicle-list');
  const query = (document.getElementById('chronicle-search')?.value || '').trim().toLowerCase();
  if (!listEl) return;

  const filtered = chroniclesCache.filter((entry) => {
    const matchesAct = activeChronicleAct === 'Tutti' || entry.act === activeChronicleAct;
    const haystack = [
      entry.act,
      entry.title,
      entry.location,
      entry.summary,
      ...(Array.isArray(entry.notes) ? entry.notes : [])
    ]
      .join(' ')
      .toLowerCase();
    return matchesAct && (!query || haystack.includes(query));
  });

  if (!filtered.length) {
    listEl.innerHTML = '<p class="empty-state">Nessun capitolo corrisponde ai filtri.</p>';
    return;
  }

  listEl.innerHTML = filtered
    .map((entry) => {
      const idx = Number.isInteger(entry.timelineIndex) ? entry.timelineIndex : 0;
      const notesHtml = Array.isArray(entry.notes) && entry.notes.length
        ? `<ul class="chronicle-notes">${entry.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>`
        : '';

      return `
        <article class="chronicle-card" data-id="${escapeHtml(entry.id || '')}">
          <header class="chronicle-head">
            <span class="chronicle-meta">${escapeHtml(entry.act || '')}</span>
            <h3>${escapeHtml(entry.title || '')}</h3>
            <p class="chronicle-location">${escapeHtml(entry.location || '')}</p>
          </header>
          <p class="chronicle-summary">${escapeHtml(entry.summary || '')}</p>
          ${notesHtml}
          <div class="chronicle-actions">
            <button type="button" class="btn-map" data-timeline-index="${idx}">
              Vedi sulla mappa
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-timeline-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = Number(btn.dataset.timelineIndex) || 0;
      jumpToTimelineIndex(index);
    });
  });
}

async function loadChronicles() {
  const listEl = document.getElementById('chronicle-list');
  const filtersEl = document.getElementById('chronicle-filters');
  const searchEl = document.getElementById('chronicle-search');
  if (!listEl) return;

  try {
    const res = await fetch('data/chronicles.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    chroniclesCache = await res.json();
  } catch (err) {
    console.error('Errore caricamento chronicles.json:', err);
    listEl.innerHTML = '<p class="empty-state">Impossibile caricare la cronaca.</p>';
    return;
  }

  const acts = ['Tutti', ...new Set(chroniclesCache.map((item) => item.act).filter(Boolean))];

  if (filtersEl) {
    filtersEl.innerHTML = acts
      .map(
        (act) => `
          <button
            type="button"
            class="filter-btn ${act === activeChronicleAct ? 'is-active' : ''}"
            data-act="${escapeHtml(act)}"
          >
            ${escapeHtml(act)}
          </button>
        `
      )
      .join('');

    filtersEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-act]');
      if (!btn) return;
      activeChronicleAct = btn.dataset.act;
      filtersEl.querySelectorAll('.filter-btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderChronicles();
    });
  }

  searchEl?.addEventListener('input', renderChronicles);
  renderChronicles();
}

loadChronicles();
loadParty();


