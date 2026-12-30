/* eslint-disable @typescript-eslint/no-require-imports */
// 앱을 서버 없이 열리는 HTML 한 파일로 만든다.
// 실행: 프로젝트 폴더에서 npm run build를 먼저 하고 node scripts/onefile.cjs
// 처음에 만든 성분추천서비스.html은 제품 10개일 때의 판이라 그대로 두고, 지금 앱은 이름 끝에 _최종을 붙인다
const OUT = 'prototype/성분추천서비스_최종.html';
const fs = require('fs'), path = require('path'); const root = process.cwd();
const ts = require(path.join(root, 'node_modules/typescript'));
const mods = {}, rel = f => path.relative(root, f).replaceAll('\\', '/');
const virtual = {
  'node:fs': `const D=${JSON.stringify(Object.fromEntries(['products', 'ingredients', 'rules', 'glowpick', 'product-about', 'product-kinds', 'shop-links', 'ingredient-info', 'combinations'].map(n => [n + '.json', JSON.stringify(JSON.parse(fs.readFileSync(`data/${n}.json`, 'utf8')))])))};exports.readFileSync=p=>{const k=p.split('/').pop();if(!(k in D))throw Error(k);return D[k]};`,
  'node:path': `exports.join=(...a)=>a.join('/');`,
  'next/link': `const R=require('react');exports.__esModule=true;exports.default=({href,...p})=>R.createElement('a',{href:'#'+href,...p});`,
  entry: `const R=require('react'),{createRoot}=require('react-dom/client');const Home=require('@/app/page').default,Pick=require('@/app/pick/page').default,Help=require('@/app/help/page').default,About=require('@/app/about/page').default;
function App(){const [h,set]=R.useState(location.hash);R.useEffect(()=>{const f=()=>{if(location.hash&&!location.hash.startsWith('#/'))return;set(location.hash);scrollTo(0,0)};addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);const pick=h.startsWith('#/pick'),help=h.startsWith('#/help'),about=h.startsWith('#/about');R.useEffect(()=>{document.title=(pick?'제품 담기 | ':help?'사용법 | ':about?'서비스 소개 | ':'')+'성분 바탕 추천 서비스'},[pick,help,about]);return R.createElement(pick?Pick:help?Help:about?About:Home)}
createRoot(document.getElementById('root')).render(R.createElement(App));`,
};
function resolve(id, from) {
  if (virtual[id]) return id;
  if (id.startsWith('@/') || id.startsWith('.')) { const b = id.startsWith('@/') ? path.join(root, id.slice(2)) : path.resolve(path.dirname(from), id);
    for (const e of ['', '.ts', '.tsx', '.js']) if (fs.existsSync(b + e) && fs.statSync(b + e).isFile()) return b + e; throw Error('못 찾음 ' + id + ' ' + from); }
  return require.resolve(id, { paths: [root] });
}
function add(id, from) {
  const f = resolve(id, from), key = virtual[f] ? f : rel(f); if (mods[key]) return key; mods[key] = true;
  let c = virtual[f] ?? fs.readFileSync(f, 'utf8');
  if (/\.tsx?$/.test(f)) c = ts.transpileModule(c, { fileName: f, compilerOptions: { module: 'commonjs', target: 'es2022', jsx: 'react-jsx', esModuleInterop: true } }).outputText;
  c = c.replaceAll('process.env.NODE_ENV', '"production"');
  if (/\.development\.js$/.test(key)) c = '';
  // 스타일은 아래에서 build 결과로 한꺼번에 넣는다
  if (/\.css$/.test(key)) c = '';
  c = c.replace(/\brequire\((['"])([^'"]+)\1\)/g, (_, q, i) => `require(${JSON.stringify(add(i, f))})`);
  mods[key] = c; return key;
}
add('entry');
const rawCss = fs.readdirSync('.next/static/chunks').filter(f => f.endsWith('.css')).map(f => fs.readFileSync('.next/static/chunks/' + f, 'utf8')).join('\n');
// 글꼴은 조각으로 나뉘어 있다. 앱에 나오는 글자가 든 조각만 파일 안에 넣는다
const appText = Object.entries(mods).filter(([k]) => !k.startsWith('node_modules')).map(([, c]) => c).join('');
const chars = [...new Set(appText + 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')].map(c => c.codePointAt(0)).filter(c => c > 32);
const css = rawCss.replace(/@font-face\s*\{[^}]*\}/g, face => {
  const range = face.match(/unicode-range:([^;}]*)/), url = face.match(/url\(([^)]+\.woff2)\)/);
  if (!url) return face;
  const used = !range || range[1].split(',').some(r => { const [a, b = a] = r.trim().slice(2).split('-').map(h => parseInt(h, 16)); return chars.some(c => c >= a && c <= b); });
  return used ? face.replace(url[0], `url(data:font/woff2;base64,${fs.readFileSync('.next/static/media/' + path.basename(url[1])).toString('base64')})`) : '';
}) + ':root{--font-nanum:"Nanum Gothic"}';
const js = `const process={cwd:()=>'',env:{}};const M={${Object.entries(mods).map(([k, c]) => `${JSON.stringify(k)}:(module,exports,require)=>{${c}\n}`).join(',\n')}};const C={};const req=k=>{if(C[k])return C[k].exports;const m=C[k]={exports:{}};M[k](m,m.exports,req);return m.exports};req('entry');`;
fs.writeFileSync(OUT, `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>성분 바탕 추천 서비스</title><!-- 글꼴: Nanum Gothic, Copyright (c) 2010, NAVER Corporation (NHN), SIL Open Font License 1.1 --><style>${css}</style></head>
<body class="min-h-dvh bg-desk text-ink antialiased"><div id="root"></div><script>(()=>{${js.replace(/<\/script/gi, '<\\/script')}})();</script></body></html>`);
console.log(Object.keys(mods).join('\n'), fs.statSync(OUT).size, 'url() in css:', (css.match(/url\((?!data:)/g) || []).length);
