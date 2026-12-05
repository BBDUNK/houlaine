import { fromHash } from './dot-route.js';
const hash = location.hash;
const useDot = !hash || hash === '#/' || hash === '#/dot' || Boolean(fromHash(hash));
if (useDot) {
  document.querySelector('#dot-legacy')?.remove();
  void import('./dot-app.js');
  window.addEventListener('hashchange', () => {
    const nextHash = location.hash;
    if (nextHash && nextHash !== '#/' && nextHash !== '#/dot' && !fromHash(nextHash)) location.reload();
  });
} else {
  document.querySelector('#dot-app')?.remove();
  document.querySelector('#dot-legacy').hidden = false;
  void import('./main.js');
  window.addEventListener('hashchange', () => {
    if (!location.hash || ['#/','#/dot'].includes(location.hash) || fromHash(location.hash)) location.reload();
  });
}
