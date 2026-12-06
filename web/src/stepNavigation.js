export function trailStepTargets(stops, currentHref, fallback) {
  const index = stops.findIndex(stop => stop.href === currentHref);
  if (index < 0) return { back: fallback };

  const questionId = stops[index].id;
  let questionStart = index;
  while (questionStart > 0 && stops[questionStart - 1].id === questionId) questionStart--;

  let previous = questionStart - 1;
  while (previous > 0 && stops[previous - 1].id === stops[previous].id) previous--;
  return {
    back: stops[previous]?.href ?? (index > questionStart ? stops[questionStart].href : fallback),
    forward: stops[index + 1]?.href,
  };
}

export function bindStepTargets(root, stops, currentHref, baseHref) {
  for (const controls of root.querySelectorAll('.step-controls')) {
    const back = controls.querySelector('[data-step-direction="back"]');
    const forward = controls.querySelector('[data-step-direction="forward"]');
    const fallback = back?.dataset.stepFallback;
    const targets = trailStepTargets(stops, currentHref, currentHref && fallback === '#/' ? baseHref : fallback);
    if (back) bindTarget(back, targets.back);
    bindTarget(forward, targets.forward);
  }
}

function bindTarget(button, href) {
  if (href && href !== location.hash) button.dataset.stepTarget = href;
  else delete button.dataset.stepTarget;
  button.disabled = !button.dataset.stepTarget;
}
