/* The shopping list. Works with or without the 3D scene. */
export const list = new Set(), NAMES = { rice: 'Rice', oil: 'Oil', spice: 'Spices', ghee: 'Ghee', milk: 'Milk', cheese: 'Cheese', butter: 'Butter', yoghurt: 'Yoghurt', prawn: 'Prawns', steak: 'Beef', fries: 'Fries', carton: 'Packaging' };
const send = document.getElementById('send'), buttons = {}, watchers = [];
export const onChange = f => watchers.push(f);
export function toggle(id) {
  list.has(id) ? list.delete(id) : list.add(id);
  for (const k in buttons) buttons[k].setAttribute('aria-pressed', list.has(k));
  const lines = [...list].map(k => '- ' + NAMES[k]).join('\r\n');
  send.textContent = list.size ? `Email this list (${list.size})` : 'Email us';
  send.href = 'mailto:info@khatfatalburak.com' + (list.size ? `?subject=${encodeURIComponent('Supply enquiry')}&body=${encodeURIComponent('Hello,\r\n\r\nPlease send us a quote for:\r\n' + lines + '\r\n\r\nCompany:\r\nCity:\r\nPhone:\r\n')}` : '?subject=Supply%20enquiry');
  watchers.forEach(f => f());
}
for (const id in NAMES) { const b = buttons[id] = document.createElement('button'); b.type = 'button'; b.textContent = NAMES[id]; b.setAttribute('aria-pressed', 'false'); b.onclick = () => toggle(id); document.getElementById('chips').append(b); }
