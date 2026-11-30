import { CSM_CARDS } from './cards-data.js';
import { createAudioController } from './sfx.js';
import { createPackStage } from './pack-stage.js';
import { createGalleryStage } from './gallery-stage.js';

const $ = (s) => document.querySelector(s);

const handheld = matchMedia('(pointer: coarse)').matches;
const audio = createAudioController($('#mute'), handheld);

// Persistent collection tracker (`localStorage`)
const STORAGE_KEY = 'csm-holo-collected-v1';
const collected = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) saved.forEach((id) => collected.add(id));
} catch {}

function saveCollection() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...collected]));
  } catch {}
}

function updateCollectionHUD() {
  const countEl = $('#col-count');
  const pillEl = $('#col-pill');
  if (countEl) countEl.textContent = `${collected.size}/${CSM_CARDS.length}`;
  if (pillEl) pillEl.classList.toggle('complete', collected.size >= CSM_CARDS.length);
}

const packView = $('#pack-view');
const galleryView = $('#gallery-view');
const tabPack = $('#tab-pack');
const tabGallery = $('#tab-gallery');

let mode = 'pack'; // 'pack' | 'gallery' | 'inspect'

const galleryStage = createGalleryStage(galleryView, {
  getCollectedSet: () => collected,
  onCloseInspect: () => {
    audio.sfx?.tick();
    showMode('pack');
  },
});

const packStage = createPackStage(packView, {
  audio,
  getCollectedSet: () => collected,
  onCardsPulled: (pulledCards) => {
    for (const c of pulledCards) collected.add(c.id);
    saveCollection();
    updateCollectionHUD();
    galleryStage.refreshCollectionBadges();
  },
  onInspectCard: (card) => {
    showMode('inspect', card.id);
  },
});

function showMode(nextMode, cardId = null) {
  mode = nextMode;
  tabPack.classList.toggle('active', nextMode === 'pack' || nextMode === 'inspect');
  tabGallery.classList.toggle('active', nextMode === 'gallery');

  if (nextMode === 'pack') {
    galleryStage.close();
    packStage.setVisible(true);
  } else if (nextMode === 'inspect') {
    packStage.pause();
    galleryStage.open({ cardId, inspectMode: true });
  } else if (nextMode === 'gallery') {
    packStage.setVisible(false);
    galleryStage.open({ cardId, inspectMode: false });
  }
}

tabPack.addEventListener('click', () => {
  if (mode === 'pack') return;
  audio.sfx?.tick();
  showMode('pack');
});

tabGallery.addEventListener('click', () => {
  if (mode === 'gallery') return;
  audio.sfx?.tick();
  showMode('gallery');
});

$('#col-pill').addEventListener('click', () => {
  audio.sfx?.tick();
  showMode('gallery');
});

updateCollectionHUD();
showMode('pack');
