import { fromHash } from './dot-route.js';
import './styles/site-wisdom.css';
import { mountSiteWisdom } from './siteWisdom.js';
import { carryStepOnReload } from './stepNavigation.js';

export const usesDotReader = hash => hash === '#/dot' || Boolean(fromHash(hash));
const readHere = usesDotReader(location.hash);
mountSiteWisdom(document.querySelector('#site-wisdom'));
if (readHere) {
  document.querySelector('#dot-legacy').remove();
  void import('./dot-app.js');
} else {
  document.querySelector('#dot-app').remove();
  document.querySelector('#dot-legacy').hidden = false;
  void import('./main.js');
}
window.addEventListener('hashchange', () => {
  if (usesDotReader(location.hash) !== readHere) {
    carryStepOnReload(location.hash);
    location.reload();
  }
});
