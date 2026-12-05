import { productName } from './brand.js';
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
  const text = `《${productName}》${question.title}\n看看选了这条路以后，生活是什么样。`;
  if (typeof device.share === 'function') {
    try {
      await device.share({ title: productName, text, url });
      return { status: 'shared' };
    } catch (error) {
      if (error.name === 'AbortError') return { status: 'cancelled' };
    }
  }
  const invitation = text + '\n' + url;
  return await copyInvitation(invitation, device) ? { status: 'copied' } : { status: 'manual', invitation };
}
