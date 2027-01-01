// What is new: one slim line on Today after a big update, and the whole list in Settings. Each row opens the thing itself.
const V = 'new2';
export default H => {
  const { I, S, P, store, sheet, head, close, isToday, noK, render, A } = H;
  const LIST = () => [
    ['Start with these', [
      ['flame', 't-food', 'One small habit', 'You choose when and what. Each time, a lamp lights up and a small gift opens.', 'hbopen'],
      ['sun', 't-move', 'Earlier mornings', 'Bed and alarm move together, 15 minutes at a time.', 'slopen'],
      ['plus', '', 'The plus in the menu', 'Write “2 roti, 1 dal, 3 glass pani” in one line, or tap.', 'plus']]],
    ['Where things are now', [
      ['body', '', 'Me', 'Your progress, scale reports and lab reports, all in one place.', 'tab', 'prog'],
      ['coach', 't-steps', 'Your coach', 'The face at the top of every screen.', 'tab', 'coach'],
      ['prog', '', 'One graph to slide', 'Pull it back with a finger and read any day.', 'tab', 'prog']]],
    ['Food and body', [
      ...(noK() ? [] : [['target', 't-food', 'What your body really burns', 'After three weeks the target comes from your own numbers.', 'tab', 'prog']]),
      ['food', 't-food', 'Dinner ideas that fit', 'Made from your own meals, for what is left today.', 'plopen', 'd'],
      ...(noK() ? [] : [['scale', 't-kilo', 'Your katori', 'Measure it once with water, and every portion gets right.', 'ktopen']]),
      ['work', 't-move', 'Strength ladder', 'The next exercise opens when this one is easy.', 'tab', 'work']]],
    ...(window.HalfstepApp || /Android/i.test(navigator.userAgent) ? [['On your phone, with the new app', [
      ['bell', 't-kilo', 'Kitchen alarm', 'It stops only when you scan a packet in the kitchen.', 'wkopen'],
      ['check', 't-food', 'Log from the ring', 'Dinner, habit and workout have buttons on the notification.', 'nwapp'],
      ['coach', 't-steps', 'Share words and pictures', 'Any text, or several screenshots at once: Share, then Halfstep.', 'nwapp'],
      ['book', '', 'The postman rings', 'When your steps have opened the next chapter.', 'newsall']]]] : []),
    ['When life happens', [
      ['half', '', 'Pause', 'Fever, travel or a wedding: your streak waits for you.', 'bkpause'],
      ['shield', 't-water', 'A copy of every day', 'If something goes missing, you can bring it back.', 'rwopen']]],
  ];
  const row = ([ic, hue, t, s, go, v]) => `<button class="ln-b bk-row" data-a="nwgo" data-go="${go}"${v ? ` data-v="${v}"` : ''}><span class="ic s ${hue}">${I(ic, 20)}</span><span class="col grow"><b>${t}</b><span class="soft sm nw-s">${s}</span></span>${I('next', 18)}</button>`;
  const seen = () => { if (!(S.main.seen || {})[V]) store.main({ ['seen.' + V]: 1 }); };
  const days = () => Object.keys(S.days).filter(d => d < P.today() && P.hasLog(S.days[d])).length;
  return {
    first: () => isToday() && days() > 2 && !(S.main.seen || {})[V] ? `<div class="rm-soft row nw"><span class="grow"><b>Halfstep has grown.</b> New things, and a new menu.</span><button class="txt" data-a="nwopen">Show me</button></div>` : '',
    settings: () => `<section class="card"><button class="ln-b" data-a="nwopen"><span class="ic s">${I('spark', 19)}</span><span class="col grow"><b>What is new</b><span class="soft sm">And where things moved</span></span>${I('next', 18)}</button></section>`,
    actions: {
      nwopen() { seen(); render(true); sheet(`${head('What is new', 'Tap one to open it. No hurry, one a day is plenty.')}${LIST().map(([n, l]) => `<div class="col nw-g"><b class="eye">${n}</b>${l.map(row).join('')}</div>`).join('')}`); },
      nwapp() { const app = window.HalfstepApp; if (!app || !app.inbox) return app ? A.anupdate() : A.anget(); sheet(`${head('It works by itself')}<div class="soft">When a reminder rings, pull the notification down a little. The buttons are under it: one tap, and it is saved. Halfstep stays closed.</div><div class="soft">From WhatsApp, Zomato or your gallery: <b>Share</b>, then <b>Halfstep</b>.</div><button class="btn big" data-a="close">Good</button>`); },
      nwgo(b) { const { go, v } = b.dataset; close(); A[go]({ dataset: v ? { v } : {} }); },
    },
  };
};
