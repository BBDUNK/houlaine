import { back, esc, kanshanAvatar } from './common.js';
import {
  describeKanshan,
  KANSHAN_ACCESSORIES,
  KANSHAN_GEARS,
  KANSHAN_HATS,
  KANSHAN_PERSONAS,
  KANSHAN_ZONES,
  personaInfo,
  zoneInfo
} from '../domain/kanshan.js';
import { plazaLink } from '../router.js';

function slotSection(title, slotKey, options, currentId) {
  return `<section class="ks-slot">
    <h3>${title}</h3>
    <div class="ks-options" role="group" aria-label="${title}">
      ${options.map(opt => `<button type="button" class="ks-opt" data-action="ks-pick" data-slot="${slotKey}" data-value="${opt.id}" aria-pressed="${currentId === opt.id ? 'true' : 'false'}">
        <strong>${esc(opt.label)}</strong>
        ${opt.tag ? `<span>${esc(opt.tag)}</span>` : opt.desc ? `<span>${esc(opt.desc)}</span>` : ''}
      </button>`).join('')}
    </div>
  </section>`;
}

export function kanshanView(profile) {
  const persona = personaInfo(profile);
  const zone = zoneInfo(profile);
  const targetUrl = plazaLink({ stage: profile.zone });

  return `<div class="studio-page">
    <div class="theater-crumb">
      ${back}
      <div class="crumb-actions">
        <button type="button" class="secondary secondary--sm" data-action="ks-random">🎲 随机搭配一套</button>
        <button type="button" class="text-button" data-action="ks-reset">清空重搭</button>
      </div>
    </div>

    <div class="studio-layout">
      <aside class="studio-stage">
        <span class="pill-tag pill-tag--blue">实时伴读形象 · 自动保存</span>
        <div class="studio-preview-wrap">
          ${kanshanAvatar(profile, { size: 'lg', alt: '你定制的刘看山伴读形象' })}
        </div>
        <h1 class="studio-name">你的刘看山 · ${esc(zone.label)}</h1>
        <p class="studio-summary">装备：${esc(describeKanshan(profile))}</p>
        <p class="studio-summary">性格：<strong>${esc(persona.label)}</strong>（${esc(persona.desc)}）</p>

        <blockquote class="studio-bubble" style="--ks-bg:${persona.bg};--ks-border:${persona.border}">
          <span>伴读试听</span>
          <p>「${esc(persona.sample)}」</p>
        </blockquote>

        <div class="studio-cta-group">
          <a class="primary" href="${targetUrl}">带着 TA 去${profile.zone === 'all' ? '平行广场' : `「${esc(zone.label)}」星区`} →</a>
          <p class="meta-text">你的定制会即时同步到导航栏、广场推荐与每场剧场的刘看山伴读。形象仅限赛事演示使用。</p>
        </div>
      </aside>

      <div class="studio-controls">
        <header class="studio-controls-head">
          <h2>定制你的伴读身份、装备与性格</h2>
          <p class="section-desc">5 个维度自由组合：不仅能一眼区分外观，还会真实改变广场推荐星区与剧场伴读的提醒风格。</p>
        </header>

        ${slotSection('01 当前关注的人生星区（决定首页优先推荐）', 'zone', KANSHAN_ZONES, profile.zone)}
        ${slotSection('02 头饰（7 款高区分度轮廓）', 'hat', KANSHAN_HATS, profile.hat)}
        ${slotSection('03 面部与颈部配饰（7 款）', 'accessory', KANSHAN_ACCESSORIES, profile.accessory)}
        ${slotSection('04 随身装备（7 款）', 'gear', KANSHAN_GEARS, profile.gear)}

        <section class="ks-slot">
          <h3>05 伴读性格与光环色（真实改变剧场伴读文案）</h3>
          <div class="ks-persona-grid" role="group" aria-label="选择伴读性格">
            ${KANSHAN_PERSONAS.map(p => `<button type="button" class="ks-persona-card" data-action="ks-pick" data-slot="persona" data-value="${p.id}" aria-pressed="${profile.persona === p.id ? 'true' : 'false'}" style="--p-bg:${p.bg};--p-border:${p.border};--p-ring:${p.ring}">
              <span class="ks-persona-dot" aria-hidden="true"></span>
              <div>
                <strong>${esc(p.label)}</strong>
                <p>${esc(p.desc)}</p>
              </div>
            </button>`).join('')}
          </div>
        </section>
      </div>
    </div>
  </div>`;
}
