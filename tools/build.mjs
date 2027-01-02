// src/ -> index.html (one self-contained page) + sw.js. Run: npm run build
import { build } from 'esbuild'; import { readFileSync as rd, writeFileSync as wr, readdirSync, rmSync, mkdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
const js = async (entry, o = {}) => (await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: 'es2021', charset: 'utf8', legalComments: 'none', ...o })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
// the 3D films (three.js) are one extra file, loaded only when a film is opened. Its name holds its content, so a phone never has to load it twice
const film = await js('src/film/index.js', { format: 'esm', target: 'es2022' }), filmName = `film-${createHash('sha256').update(film).digest('hex').slice(0, 8)}.js`; mkdirSync('more', { recursive: true });
for (const f of readdirSync('more')) if (/^film-.*\.js$/.test(f) && f !== filmName) rmSync('more/' + f); wr('more/' + filmName, '/* three.js, MIT licence, https://threejs.org */\n' + film);
const [app, cloud] = await Promise.all([js('src/app.js', { define: { __FILM__: JSON.stringify(filmName) } }), js('src/cloud.js', { globalName: 'HSCloud', footer: { js: 'window.HSCloud=HSCloud;' } })]);
const css = (await Promise.all(['style', 'workouts', 'coach', 'progress', 'reminders', 'alive', 'glass', 'liquid', 'road', 'news', 'body', 'extra', 'lab', 'story', 'habit', 'nights', 'smart', 'vale', 'plus', 'timeline', 'rooms'].map(n => build({ entryPoints: [`src/${n}.css`], minify: true, write: false, charset: 'utf8' })))).map(r => r.outputFiles[0].text).join('');
const v = '1.0-' + createHash('sha256').update(app + cloud + css).digest('hex').slice(0, 7), put = (h, k, x) => h.split(k).join(x);
let h = rd('src/shell.html', 'utf8'); h = put(h, '/*CSS*/', css); h = put(h, '/*CLOUD*/', cloud); h = put(h, '/*APP*/', `window.__V="${v}";` + app);
wr('index.html', h); wr('sw.js', put(rd('src/sw.js', 'utf8'), '/*V*/', v)); console.log(v, 'index.html', (h.length / 1024).toFixed(0) + ' KB, sync part', (cloud.length / 1024).toFixed(0) + ' KB, film', (film.length / 1024).toFixed(0) + ' KB');
