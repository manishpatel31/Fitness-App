// Free AI services, called straight from this browser with your own keys. Keys live only in this device's
// localStorage (see coach.js), travel only in request headers, and are never put in errors, logs, backups or the cloud.
export const PROVIDERS = {
  gemini: { name: 'Google Gemini', note: 'Best first choice. Good Hindi and English.', url: 'https://aistudio.google.com/apikey', steps: 'Sign in with Google, tap Create API key, copy it.' },
  groq: { name: 'Groq', note: 'Very fast. A good backup.', url: 'https://console.groq.com/keys', steps: 'Sign in, tap Create API Key, copy it.' },
  openrouter: { name: 'OpenRouter', note: 'Many free models. A second backup.', url: 'https://openrouter.ai/settings/keys', steps: 'Sign in, tap Create key, copy it. Only free models are used.' },
};
export const IDS = Object.keys(PROVIDERS);
const G = 'https://generativelanguage.googleapis.com/v1beta/models', Q = 'https://api.groq.com/openai/v1', O = 'https://openrouter.ai/api/v1';
// used only until the service has told us its own list
const START = { gemini: ['gemini-flash-latest', 'gemini-flash-lite-latest'], groq: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], openrouter: ['openrouter/free'] };

export const blank = () => ({ keys: {}, models: {}, at: {}, cool: {}, bad: {}, share: { weight: true, health: true }, morning: true });
export function readCfg(text) {
  let c; try { c = JSON.parse(text || 'null'); } catch (e) { c = null; }
  const b = blank(); if (!c || typeof c !== 'object') return b;
  for (const k of ['keys', 'models', 'at', 'cool', 'bad', 'share']) if (c[k] && typeof c[k] === 'object') Object.assign(b[k], c[k]);
  b.morning = c.morning !== false; for (const p in b.keys) if (!PROVIDERS[p] || !cleanKey(b.keys[p])) delete b.keys[p];
  return b;
}
/** A key is one run of plain characters. Anything else would not survive a request header. */
export const cleanKey = k => { const s = String(k || '').trim(); return /^[\x21-\x7e]{16,300}$/.test(s) ? s : ''; };
export const ready = c => IDS.filter(p => c.keys[p] && !c.bad[p]);

export class AiError extends Error { constructor(code, msg, wait) { super(msg); this.code = code; this.wait = wait || 0; } }
const SAY = {
  key: n => `${n} did not accept the key. Check it in Settings.`, limit: n => `The free limit for ${n} is used up for now. Try again later, or add a second free key in Settings.`,
  model: n => `${n} does not offer that model any more.`, busy: n => `${n} is busy right now. Try again in a minute.`, net: () => 'Could not reach the coach. Check the internet and try again.',
  timeout: n => `${n} took too long to answer. Try again.`, empty: n => `${n} sent an empty answer. Try again.`, none: () => 'Add a free AI key in Settings first.', bad: n => `${n} could not use that request.`,
};
const err = (code, p, wait) => new AiError(code, SAY[code](p ? PROVIDERS[p].name : ''), wait);

/** Turns a refused request into one of a few plain reasons. The body is only looked at, never shown. */
async function why(res, p) {
  let t = ''; try { t = (await res.text()).slice(0, 4000); } catch (e) {}
  const s = res.status;
  if (s === 401 || (s === 403 && !/model|region|location/i.test(t)) || (s === 400 && /API[_ ]KEY[_ ]INVALID|api key not valid|invalid api key/i.test(t))) return err('key', p);
  if (s === 429 || s === 402) {
    const h = parseFloat(res.headers.get('retry-after')), m = /"retryDelay":\s*"(\d+)/.exec(t), day = /per ?day|PerDay|daily|\bRPD\b|\bTPD\b/i.test(t);
    return err('limit', p, day || s === 402 ? 4 * 3600e3 : Math.min(3600, h || (m && +m[1]) || 60) * 1000);
  }
  if (s === 404 || s === 403) return err('model', p); if (s >= 500 || s === 408) return err('busy', p); return err('bad', p);
}
async function get(f, url, init, p, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms); let res;
  try { res = await f(url, { ...init, signal: c.signal, credentials: 'omit' }); if (!res.ok) throw await why(res, p); return await res.json(); }
  catch (e) { if (e instanceof AiError) throw e; throw c.signal.aborted ? err('timeout', p) : e instanceof SyntaxError ? err('empty', p) : err('net', p); } finally { clearTimeout(t); }
}
const auth = (p, key) => p === 'gemini' ? { 'x-goog-api-key': key } : { Authorization: 'Bearer ' + key };

/** Best free text model first. Names change often, so this reads the pattern of a name, not a fixed list. */
export function rank(p, ids) {
  const ver = s => { const m = /(\d+(?:\.\d+)?)/.exec(s); return m ? +m[1] : 0; }, uniq = [...new Set(ids)];
  if (p === 'gemini') {
    const sc = s => (/flash/.test(s) ? 40 : 0) + (/latest/.test(s) ? 30 : 0) - (/lite/.test(s) ? 12 : 0) - (/preview|exp/.test(s) ? 6 : 0) - (/pro\b/.test(s) ? 60 : 0) + ver(s);
    return uniq.filter(s => /^gemini/.test(s) && !/tts|image|embed|live|audio|vision|computer|robotics|native|video|research/i.test(s)).sort((a, b) => sc(b) - sc(a));
  }
  if (p === 'groq') { const sc = s => (/gpt-oss-120b/.test(s) ? 50 : /qwen/.test(s) ? 40 : /llama.*70b/.test(s) ? 35 : /gpt-oss-20b/.test(s) ? 30 : 10); return uniq.filter(s => !/whisper|tts|guard|playai|orpheus|distil|compound|prompt|arabic|allam/i.test(s)).sort((a, b) => sc(b) - sc(a)); }
  const sc = s => (s === 'openrouter/free' ? 90 : 0) + (/gemma|llama|qwen|gpt-oss|mistral|deepseek/.test(s) ? 10 : 0) - (/coder|code|math|vision|guard|nano|-1b|-3b|safety/.test(s) ? 20 : 0);
  return ['openrouter/free', ...uniq.filter(s => /:free$/.test(s))].filter((s, i, a) => a.indexOf(s) === i).sort((a, b) => sc(b) - sc(a));
}
/** Checks a key and returns the models it can use. */
export async function listModels(p, key, f = fetch) {
  const h = { headers: auth(p, key) }, ms = 20000;
  if (p === 'gemini') { const j = await get(f, G + '?pageSize=1000', h, p, ms); return rank(p, (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name || '').replace(/^models\//, ''))); }
  if (p === 'groq') { const j = await get(f, Q + '/models', h, p, ms); return rank(p, (j.data || []).filter(m => m && m.id && m.active !== false).map(m => String(m.id))); }
  await get(f, O + '/key', h, p, ms); let ids = []; try { ids = ((await get(f, O + '/models', {}, p, ms)).data || []).map(m => String(m.id || '')); } catch (e) {} return rank(p, ids);
}
async function once(p, key, model, q, f) {
  let j, text = '';
  if (p === 'gemini') {
    j = await get(f, `${G}/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth(p, key) }, body: JSON.stringify({ systemInstruction: { parts: [{ text: q.sys }] }, contents: q.msgs.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })), generationConfig: { temperature: q.json ? 0.2 : 0.5, maxOutputTokens: 8192, ...(q.json ? { responseMimeType: 'application/json' } : {}) } }) }, p, 45000);
    const c = (j.candidates || [])[0]; text = ((c && c.content && c.content.parts) || []).filter(x => x && x.text && !x.thought).map(x => x.text).join('');
  } else {
    const b = { model, temperature: q.json ? 0.2 : 0.5, messages: [{ role: 'system', content: q.sys }, ...q.msgs.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }))] };
    if (p === 'groq') { b.max_completion_tokens = 2500; if (/gpt-oss/.test(model)) b.reasoning_effort = 'low'; if (q.json) b.response_format = { type: 'json_object' }; } else b.max_tokens = 3000;
    j = await get(f, (p === 'groq' ? Q : O) + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth(p, key) }, body: JSON.stringify(b) }, p, 45000);
    if (j.error) throw err(+j.error.code === 429 ? 'limit' : 'busy', p, 60000);
    const m = ((j.choices || [])[0] || {}).message; text = m && typeof m.content === 'string' ? m.content : '';
  }
  text = text.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim(); if (!text) throw err('empty', p); return text;
}
/**
 * Asks the services one after another until one answers. q = { sys, msgs:[{role,text}], json, check(text) }.
 * A used-up or missing model is rested, a refused key is marked, and the next one is tried. cfg is changed in place; save(cfg) stores it.
 */
export async function ask(cfg, q, { f = fetch, save = () => {}, now = Date.now, maxTries = 7 } = {}) {
  const ps = IDS.filter(p => cfg.keys[p] && !cfg.bad[p]); if (!ps.length) throw Object.keys(cfg.keys).length ? err('key', Object.keys(cfg.keys)[0]) : err('none');
  let last = null, tries = 0; const t0 = now();
  for (const p of ps) {
    if (!cfg.models[p] || !cfg.models[p].length || now() - (cfg.at[p] || 0) > 3 * 864e5) {
      try { cfg.models[p] = (await listModels(p, cfg.keys[p], f)).slice(0, 12); cfg.at[p] = now(); save(cfg); }
      catch (e) { last = e; if (e.code === 'key') { cfg.bad[p] = 1; save(cfg); continue; } if (e.code === 'net') continue; }
    }
    const rested = m => (cfg.cool[p + ' ' + m] || 0) > now(), list = ((cfg.models[p] || []).length ? cfg.models[p] : START[p]).filter(m => !rested(m));
    if (!list.length) { last = last || err('limit', p); continue; }
    for (const model of list.slice(0, 3)) {
      if (tries++ >= maxTries || now() - t0 > 90000) throw last || err('busy', p);
      try { const text = await once(p, cfg.keys[p], model, q, f); if (q.check && !q.check(text)) throw err('empty', p); return { text, provider: p, model }; }
      catch (e) {
        if (!(e instanceof AiError)) throw e; last = e;
        if (e.code === 'key') { cfg.bad[p] = 1; save(cfg); break; }
        if (e.code === 'limit' || e.code === 'model' || e.code === 'bad') { cfg.cool[p + ' ' + model] = now() + (e.code === 'limit' ? e.wait || 60000 : 864e5); save(cfg); }
        if (e.code === 'net' || e.code === 'timeout') break;
      }
    }
  }
  throw last;
}
