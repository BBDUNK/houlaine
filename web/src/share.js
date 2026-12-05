import { questionLink } from './router.js';

export async function copyInvitation(invitation, device) {
  try {
    await device.clipboard.writeText(invitation);
    return true;
  } catch {
    return false;
  }
}

export async function shareQuestion(question, location, device) {
  const url = location.origin + location.pathname + questionLink(question.id);
  const text = `《后来呢》${question.title}\n你最想知道哪条路的后来？打开选一颗星球着陆看看。`;
  if (typeof device.share === 'function') {
    try {
      await device.share({ title: '后来呢', text, url });
      return { status: 'shared' };
    } catch (error) {
      if (error.name === 'AbortError') return { status: 'cancelled' };
    }
  }
  const invitation = text + '\n' + url;
  return await copyInvitation(invitation, device) ? { status: 'copied' } : { status: 'manual', invitation };
}
