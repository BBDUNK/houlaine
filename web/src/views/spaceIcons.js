export const spaceTones = ['blue', 'jade', 'amber', 'violet', 'rose', 'cyan'];

function icon(kind,tone) {
  const color = spaceTones.includes(tone) ? tone : 'blue';
  return '<span class="route-'+kind+' route-planet--'+color+'" aria-hidden="true"></span>';
}

export function galaxyIcon(tone) {
  return icon('galaxy',tone);
}

export function planetIcon(personId,fallback) {
  if (!personId) return icon('planet',fallback);
  let hash = 0;
  for (const character of String(personId)) {
    hash = (Math.imul(hash,31) + character.codePointAt(0)) >>> 0;
  }
  return icon('planet',spaceTones[hash % spaceTones.length]);
}
