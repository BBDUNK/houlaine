import {galaxyChoice} from './galaxyScene.js';

export function choiceView(q, {featured=false,nav,selections}={}) {
 return galaxyChoice(q,q.routes,{featured,nav,selections});
}
