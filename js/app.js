// Main Application Entry & Tab Router

import { LESSONS } from './data/lessons.js';
import { PUZZLES } from './data/puzzles.js';
import { loadStore } from './store/storage.js';
import { mountLearnView } from './ui/learnView.js';
import { mountPracticeView } from './ui/practiceView.js';
import { mountReviewView } from './ui/reviewView.js';
import { mountPuzzleView } from './ui/puzzleView.js';
import { mountProfileView } from './ui/profileView.js';

const mainEl = document.getElementById('appMain');
const navEl = document.getElementById('mainNav');
const toastRoot = document.getElementById('toastRoot');

let currentTab = 'learn';
let cleanupView = null;
let toastTimer = null;

function showToast(msg) {
  if (!toastRoot) return;
  if (toastTimer) clearTimeout(toastTimer);
  toastRoot.innerHTML = `<div class="toast">${msg}</div>`;
  toastTimer = setTimeout(() => {
    toastRoot.innerHTML = '';
  }, 2600);
}

function refreshBadges() {
  const store = loadStore();
  const bLearn = document.getElementById('badgeLearn');
  const bRev = document.getElementById('badgeReview');
  const bPuz = document.getElementById('badgePuzzle');
  if (bLearn) bLearn.textContent = `${store.completedLessons.length}/${LESSONS.length}`;
  if (bRev) bRev.textContent = `${store.games.length}`;
  if (bPuz) bPuz.textContent = `${store.solvedPuzzles.length}/${PUZZLES.length}`;
}

function navigate(tab, initialState = null) {
  currentTab = tab;

  // Update active nav button
  navEl.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  if (cleanupView) {
    try { cleanupView(); } catch { /* ignore */ }
    cleanupView = null;
  }

  const ctx = {
    initialState,
    navigate,
    showToast,
    refreshBadges
  };

  if (tab === 'learn') cleanupView = mountLearnView(mainEl, ctx);
  else if (tab === 'practice') cleanupView = mountPracticeView(mainEl, ctx);
  else if (tab === 'review') cleanupView = mountReviewView(mainEl, ctx);
  else if (tab === 'puzzle') cleanupView = mountPuzzleView(mainEl, ctx);
  else if (tab === 'profile') cleanupView = mountProfileView(mainEl, ctx);

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

navEl.querySelectorAll('.nav-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    if (tab) navigate(tab);
  });
});

// Boot application
loadStore();
refreshBadges();
navigate('learn');
