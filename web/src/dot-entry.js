import { fromHash } from './dot-route.js';
import { carryStepOnReload } from './stepNavigation.js';

export const usesDotReader = hash => hash === '#/dot' || Boolean(fromHash(hash));
const readHere = usesDotReader(location.hash);
if (readHere) {
  document.querySelector('#dot-legacy').remove();
  document.querySelector('#dot-loading-shell')?.remove();
  void import('./dot-app.js');
} else {
  document.querySelector('#dot-app').remove();
  void import('./main.js');
}
window.addEventListener('hashchange', () => {
  if (usesDotReader(location.hash) !== readHere) {
    carryStepOnReload(location.hash);
    location.reload();
  }
});
