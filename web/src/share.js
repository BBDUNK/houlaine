import { shareBlindLink, theaterLink } from './router.js';

export function buildInvitation(question, locationObj, { blind = true, params = null } = {}) {
  const base = locationObj.href.split('#')[0];
  if (blind) {
    const url = base + shareBlindLink(question.id);
    const routes = question.routes.map(r => `「${r.name}」`).join(' / ');
    return {
      url,
      invitation: `《后来呢》平行人生盲选：${question.title}\n${routes}——如果是你，会先走哪一条？选完展开知乎过来人的真实后来：\n${url}`
    };
  }
  const clean = new URLSearchParams(params ?? {});
  clean.delete('pick');
  const url = base + theaterLink(question, clean);
  return {
    url,
    invitation: `《后来呢》平行时间轴对照：${question.title}\n这组知乎过来人的真实后来对照很有意思，点开直接看同屏对比：\n${url}`
  };
}

export async function copyInvitation(text, nav = navigator) {
  try {
    await nav.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareQuestion(question, locationObj = location, nav = navigator, options = {}) {
  const { url, invitation } = buildInvitation(question, locationObj, options);
  if (typeof nav.share === 'function' && options.blind !== false) {
    try {
      await nav.share({ title: question.title + ' · 后来呢', text: invitation, url });
      return { status: 'shared', invitation };
    } catch (error) {
      if (error?.name === 'AbortError') return { status: 'cancelled', invitation };
    }
  }
  if (await copyInvitation(invitation, nav)) return { status: 'copied', invitation };
  return { status: 'manual', invitation };
}
