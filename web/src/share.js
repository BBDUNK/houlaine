import { questionLink } from './router.js';
export async function shareQuestion(question, location, device) {
  const url = location.origin + location.pathname + questionLink(question.id);
  const text = question.title + '\n你最想知道哪条路的后来？打开选一条。';
  if (typeof device.share === 'function') {
    try {
      await device.share({ title: '后来呢', text, url });
      return { status: 'shared' };
    } catch (error) {
      if (error.name === 'AbortError') return { status: 'cancelled' };
    }
  }
  const invitation = text + '\n' + url;
  try {
    await device.clipboard.writeText(invitation);
    return { status: 'copied' };
  } catch {
    return { status: 'manual', invitation };
  }
}
