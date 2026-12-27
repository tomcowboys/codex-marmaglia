(async function initMap() {
  const imgUrl = 'assets/map-dalelands.web.webp';
  const img = new Image();
  img.src = imgUrl;

  img.onload = async () => {
    const h = img.naturalHeight;
    const w = img.naturalWidth;

    const map = L.map('map', { crs: L.CRS.Simple, minZoom: -3, maxZoom: 2 });
    window.codexMap = map;

    const bounds = [[0, 0], [h, w]];
    L.imageOverlay(imgUrl, bounds).addTo(map);
    map.fitBounds(bounds);
    map.setZoom(map.getZoom() + 0.5);

    const slider = document.getElementById('timeline-slider');
    const info = document.getElementById('stage-info');
    const playBtn = document.getElementById('timeline-play');
    const counter = document.getElementById('timeline-counter');

    let stages = [];
    try {
      const res = await fetch('data/timeline.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      stages = await res.json();
    } catch (err) {
      if (info) info.innerHTML = `<p>Errore caricamento timeline: ${err.message}</p>`;
      return;
    }

    const maxIndex = Math.max(0, stages.length - 1);
    slider.min = '0';
    slider.max = String(maxIndex);
    slider.value = '0';

    const routeLine = L.polyline([], { color: '#e0a938', weight: 4 }).addTo(map);
    const partyMarker = L.circleMarker([h / 2, w / 2], {
      radius: 9,
      color: '#fff',
      fillColor: '#d93829',
      fillOpacity: 1
    }).addTo(map);

    let currentIndex = 0;
    let playTimer = null;
    const STEP_DELAY_MS = 2000;

    function updateSliderFill(index) {
      const pct = maxIndex > 0 ? (index / maxIndex) * 100 : 0;
      slider.style.setProperty('--pct', `${pct}%`);
      slider.style.background = `linear-gradient(90deg, #f2c357 0%, #e0a938 ${pct}%, rgba(255, 255, 255, 0.14) ${pct}%, rgba(255, 255, 255, 0.14) 100%)`;
    }

    function stopPlay() {
      if (playTimer !== null) {
        clearInterval(playTimer);
        playTimer = null;
      }
      if (playBtn) {
        playBtn.textContent = '▶ Play';
        playBtn.classList.remove('is-playing');
        playBtn.setAttribute('aria-pressed', 'false');
      }
    }

    function startPlay() {
      if (stages.length <= 1) return;
      stopPlay();
      playTimer = setInterval(() => {
        const next = (currentIndex + 1) % stages.length;
        renderStage(next);
      }, STEP_DELAY_MS);
      if (playBtn) {
        playBtn.textContent = '❚❚ Pausa';
        playBtn.classList.add('is-playing');
        playBtn.setAttribute('aria-pressed', 'true');
      }
    }

    function renderStage(index) {
      const s = stages[index];
      if (!s) return;
      currentIndex = index;

      slider.value = String(index);
      updateSliderFill(index);

      if (counter) {
        counter.textContent = `${index + 1} / ${stages.length}`;
      }

      const validCoords = stages
        .slice(0, index + 1)
        .map((x) => x.coords)
        .filter((c) => Array.isArray(c) && c.length === 2);

      routeLine.setLatLngs(validCoords);

      if (Array.isArray(s.coords) && s.coords.length === 2) {
        partyMarker.setLatLng(s.coords).setStyle({ opacity: 1, fillOpacity: 1 });
      } else {
        partyMarker.setStyle({ opacity: 0, fillOpacity: 0 });
      }

      const actLabel = s.act ?? s.label ?? '';
      if (info) {
        info.innerHTML = `<strong>${actLabel}</strong><br><h3>${s.title}</h3><p><em>${s.location}</em></p><p>${s.summary}</p>`;
      }
    }

    slider.addEventListener('input', (e) => {
      stopPlay();
      renderStage(Number(e.target.value));
    });

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (playTimer !== null) stopPlay();
        else startPlay();
      });
    }

    map.on('click', (e) => {
      const y = Math.round(e.latlng.lat);
      const x = Math.round(e.latlng.lng);
      L.popup().setLatLng(e.latlng).setContent(`coords: [${y}, ${x}]`).openOn(map);
    });

    renderStage(0);
  };
})();