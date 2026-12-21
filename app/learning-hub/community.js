export const communityUrl = 'https://chat.whatsapp.com/DJXhLhiqPSe0dHIg5471eN?s=cl&p=a&iam=2';

export function openWhatsAppShare(text) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}
