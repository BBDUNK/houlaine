import { shareBlindLink } from './router.js';

export async function copyInvitation(invitation, device) {
  try {
    await device.clipboard.writeText(invitation);
    return true;
  } catch {
    return false;
  }
}

export async function shareQuestion(question, location, device) {
  const url = location.origin + location.pathname + shareBlindLink(question.id);
  const text = question.title + '\n如果此刻由你决定，你会先选哪条路？点开直接盲选，再对照两条平行人生。';
  if (typeof device.share === 'function') {
    try {
      await device.share({ title: '回到未来', text, url });
      return { status: 'shared' };
    } catch (error) {
      if (error.name === 'AbortError') return { status: 'cancelled' };
    }
  }
  const invitation = text + '\n' + url;
  return await copyInvitation(invitation, device) ? { status: 'copied' } : { status: 'manual', invitation };
}
