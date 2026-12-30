// src/ -> index.html (one self-contained page) + sw.js. Run: npm run build
import { build } from 'esbuild'; import { readFileSync as rd, writeFileSync as wr } from 'node:fs'; import { createHash } from 'node:crypto';
const js = async (entry, o = {}) => (await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: 'es2021', charset: 'utf8', legalComments: 'none', ...o })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const [app, cloud] = await Promise.all([js('src/app.js'), js('src/cloud.js', { globalName: 'HSCloud', footer: { js: 'window.HSCloud=HSCloud;' } })]);
const css = (await Promise.all(['style', 'workouts', 'coach', 'progress', 'reminders', 'alive', 'glass', 'liquid', 'road', 'news', 'body', 'extra', 'lab'].map(n => build({ entryPoints: [`src/${n}.css`], minify: true, write: false, charset: 'utf8' })))).map(r => r.outputFiles[0].text).join('');
const v = '1.0-' + createHash('sha256').update(app + cloud + css).digest('hex').slice(0, 7), put = (h, k, x) => h.split(k).join(x);
let h = rd('src/shell.html', 'utf8'); h = put(h, '/*CSS*/', css); h = put(h, '/*CLOUD*/', cloud); h = put(h, '/*APP*/', `window.__V="${v}";` + app);
wr('index.html', h); wr('sw.js', put(rd('src/sw.js', 'utf8'), '/*V*/', v)); console.log(v, 'index.html', (h.length / 1024).toFixed(0) + ' KB, sync part', (cloud.length / 1024).toFixed(0) + ' KB');
