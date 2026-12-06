// Decorative map only: topic links and visit history remain in the existing router.
const branches = [
  { trace: 'M500 194 Q449 143 382 144 T259 105 Q190 59 105 55',
    twigs: 'M382 144 Q354 110 304 57 Q277 33 233 28 M259 105 Q174 118 62 151 M105 55 Q70 32 32 38',
    nodes: [[382,144], [259,105], [105,55], [304,57], [233,28], [62,151], [32,38]] },
  { trace: 'M500 194 Q558 145 630 140 T750 99 Q813 49 899 57',
    twigs: 'M630 140 Q655 100 685 57 Q714 26 763 25 M750 99 Q829 113 937 136 M899 57 Q939 34 974 43',
    nodes: [[630,140], [750,99], [899,57], [685,57], [763,25], [937,136], [974,43]] },
  { trace: 'M500 194 Q438 231 386 245 T253 276 Q186 321 103 311',
    twigs: 'M386 245 Q344 282 308 326 Q273 351 226 352 M253 276 Q167 250 66 241 M103 311 Q66 342 31 328',
    nodes: [[386,245], [253,276], [103,311], [308,326], [226,352], [66,241], [31,328]] },
  { trace: 'M500 194 Q555 244 627 246 T749 283 Q811 333 907 312',
    twigs: 'M627 246 Q649 291 690 327 Q731 356 778 349 M749 283 Q829 257 945 240 M907 312 Q942 339 972 320',
    nodes: [[627,246], [749,283], [907,312], [690,327], [778,349], [945,240], [972,320]] },
];

export function knowledgeWebView() {
  return `<svg class="journey-knowledge-web" viewBox="0 0 1000 380" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path class="knowledge-web-cross" d="M62 151 Q243 175 253 276 M105 55 Q88 167 66 241 M937 136 Q833 182 749 283 M899 57 Q920 162 945 240 M233 28 Q484 113 685 57 M308 326 Q498 274 690 327"/>
    ${branches.map(({trace, twigs, nodes},i)=>`<g class="knowledge-web-branch" style="--web-delay:${i * 420}ms">
      <path class="knowledge-web-trace" d="${trace}"/>
      <path class="knowledge-web-twigs" d="${twigs}"/>
      <path class="knowledge-web-signal" d="${trace}" pathLength="100"/>
      ${nodes.map(([x,y],j)=>`<circle class="knowledge-web-node${j<3?' knowledge-web-node--hub':''}" cx="${x}" cy="${y}" r="${j<3?4:2.6}" style="--web-step:${j * 100}ms"/>`).join('')}
    </g>`).join('')}
  </svg>`;
}
