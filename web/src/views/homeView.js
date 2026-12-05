import { branchLink, comparisonLink, readingLink } from '../router.js';
import { categories } from '../discovery.js';
import { planetFor, planetVisual } from '../planets.js';
import { esc } from './common.js';

const routeNames = { 'direct-tech': '直接工作', 'domestic-grad': '国内读研', 'abroad-study': '出国留学', 'civil-entry': '考公考编' };

export function homeView(catalog, resume) {
  const story = id => catalog.find(item => item.id === id && item.format === 'story');
  const lead = story('grad-four-paths') ?? catalog.find(item => item.format === 'story');
  const cards = ['city-choice', 'college-major', 'high-school-love'].map(story).filter(Boolean);
  return `<div class="editorial-home">
    <header class="cover">
      <div class="cover-copy">
        <p class="cover-kicker">知乎亲历故事集</p>
        <h1>当初那条路，<br>后来怎样了？</h1>
        <p class="cover-intro">同样站在毕业的路口，有人工作，有人继续读书。沿着知乎答主写下的经历，看他们几年后的生活。</p>
        <div class="hero-actions"><a class="primary" href="${esc(comparisonLink(lead))}">读毕业后的四条路 <span aria-hidden="true">→</span></a>
          <a href="#/plaza">全部 ${catalog.length} 个问题</a></div>
      </div>
      <nav class="cover-space" aria-label="选择毕业后的一条路">
        ${lead.branches.map(branch => `<a href="${esc(branchLink(lead, branch.id))}">
          ${planetVisual(planetFor(lead, branch))}<span>${esc(routeNames[branch.id] ?? branch.name)}</span>
        </a>`).join('')}
      </nav>
    </header>
    ${resume ? `<a class="resume-card surface" href="${esc(resume.href)}"><span><b>接着上次读</b><small>${esc(resume.label)}</small></span><span aria-hidden="true">→</span></a>` : ''}
    <section class="home-shelf" aria-labelledby="shelf-title">
      <div class="section-head"><h2 id="shelf-title">从一个人生路口读起</h2><a class="back" href="#/plaza">更多问题 →</a></div>
      <div class="home-cards">${cards.map(item => {
        const route = item.branches[0];
        const person = route.narrators[0];
        const scene = person.scenes[1] ?? person.scenes[0];
        return `<article class="shelf-card"><div class="shelf-meta">${esc(categories[item.category])}${planetVisual(planetFor(item, route), { size: 'chip' })}</div>
          <h3><a href="${esc(comparisonLink(item))}">${esc(item.title)}</a></h3>
          <blockquote>${esc(scene.evidenceQuote)}</blockquote>
          <a class="shelf-byline" href="${esc(readingLink(item, route, person, scene))}">读${esc(person.author)}的经历 →</a></article>`;
      }).join('')}</div>
    </section>

  </div>`;
}
