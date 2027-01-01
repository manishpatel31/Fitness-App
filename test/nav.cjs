// How a person gets to a page: by the menu, by the top bar, or on a phone through Me to the scale and lab reports.
module.exports = async (p, v) => {
  const direct = p.locator(`#nav button[data-v=${v}]:visible, #top .icb[data-v=${v}]:visible`); if (await direct.count()) return direct.first().click();
  if (v !== 'body') throw Error('no way to ' + v); await p.click('#nav button[data-v=prog]:visible'); await p.waitForSelector('#view .lb-sw');
  const scale = p.locator('#view .lb-sw [data-v=scale]'); await (await scale.count() ? scale : p.locator('#view .lb-sw [data-v=lab]')).click();
};
