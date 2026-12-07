import { fromHash } from './dot-route.js';
import { entryHash } from './publicRoutes.js';
import './styles/site-wisdom.css';
import { mountSiteWisdom } from './siteWisdom.js';

export const usesDotReader = hash => Boolean(fromHash(entryHash(hash)));

function normalizeEntry() {
  const hash = entryHash(location.hash);
  if (hash !== location.hash) history.replaceState(history.state, '', hash);
  return hash;
}

const readHere = usesDotReader(normalizeEntry());
mountSiteWisdom(document.querySelector('#site-wisdom'));
document.querySelector('#skip').addEventListener('click', event => {
  const main = document.querySelector('main');
  if (!main) return;
  event.preventDefault();
  main.focus();
  main.scrollIntoView({block:'start'});
});
if (readHere) {
  document.querySelector('#dot-legacy').remove();
  void import('./dot-app.js');
} else {
  document.querySelector('#dot-app').remove();
  document.querySelector('#dot-legacy').hidden = false;
  void import('./main.js');
}
window.addEventListener('hashchange', () => {
  if (usesDotReader(normalizeEntry()) !== readHere) location.reload();
});
