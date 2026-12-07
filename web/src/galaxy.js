export function matchesGender(answer, gender) {
  return !gender || (answer.gender ?? 'undisclosed') === gender;
}

export function galaxyPlanets(branch, gender) {
  return (branch.narrators ?? branch.answers).flatMap((person, index) => {
    if (!matchesGender(person, gender)) return [];
    const id = person.id ?? person.url.split('?')[0].split('/').filter(Boolean).at(-1);
    return [{ id, person, index, title: branch.narrators ? person.author : person.title }];
  });
}

export function eligibleBranches(item, gender) {
  return item.branches.filter(branch => galaxyPlanets(branch, gender).length);
}
