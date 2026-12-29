'use strict';
const ANIMALS = {
  giraffe:['','기린','멀리까지 내다봐요'], deer:['','사슴','조심스럽고 잘 놀라요'], sloth:['','나무늘보','느긋하게 쉬어요'],
  fish:['','물고기','첫 도전에 두근거려요'], octopus:['','문어','신나게 춤춰요'],
  rabbit:['','토끼','이리저리 망설여요'], rhino:['','코뿔소','묵직하고 힘이 세요'],
  bear:['','북극곰','있을 곳을 생각해요'], penguin:['','펭귄','서로 꼭 붙어요'],
  cricket:['','반딧불이','조용하다가 반짝여요'], monkey:['','원숭이','함께 어울려 놀아요'],
  leopard:['','표범','생각에 잠겨요'], dog:['','강아지','궁금해서 킁킁거려요'],
  custom:['','내가 그린 동물','직접 그려요']
};
const EXAMPLES = {
  giraffe:['멀리 내다보며 상상하는 걸 좋아해요','앞으로 어떤 일이 생길지 궁금하기'],
  deer:['작은 소리에도 깜짝 놀라요','주변을 조심스럽게 살피기'],
  sloth:['혼자 조용히 쉬는 시간이 좋아요','그때 마음이 편안해지기'],
  fish:['처음 해 보는 일 앞에서 두근거려요','잘하고 싶은 마음이 크기'],
  octopus:['혼자 힘으로 해내면 춤추고 싶어요','내가 자랑스럽기'],
  rabbit:['무엇을 고를지 자꾸 망설여요','다 좋아 보이기'],
  rhino:['화를 잘 안 내지만 가끔은 크게 내요','참았던 마음이 한꺼번에 나오기'],
  bear:['가끔 내 자리가 없는 것 같아 외로워요','새로운 반이 아직 낯설기'],
  penguin:['누가 따뜻하게 대해 주면 마음이 풀려요','혼자가 아니라고 느끼기'],
  cricket:['조용하다가도 금세 수다쟁이가 돼요','좋아하는 이야기가 나왔기'],
  monkey:['친구들과 같이 놀 때 가장 신나요','함께 웃으면 더 재미있기'],
  leopard:['엉뚱한 상상에 자주 빠져요','머릿속에 이야기가 가득하기'],
  dog:['궁금한 게 생기면 계속 생각해요','답을 꼭 알고 싶기']
};
const CHEERS = ['나도 그래','반가워','더 알게 됐어'];
const isOwn = id => String(id).startsWith('custom');
const OWN_MAX = 10;
const picOf = id => `/img/${id === 'cricket' ? 'firefly' : id}.webp`;
const byName = list => [...list].sort((x,y) => x.name.localeCompare(y.name, 'ko'));

/* ---------- 서버 호출 ---------- */
async function call(action, ...args) {
  say('');
  const buttons = document.querySelectorAll('button:not(:disabled)');
  buttons.forEach(b => b.disabled = true);
  const slow = setTimeout(() => say('잠시만 기다려 주세요…'), 400);
  try {
    const res = await fetch('/api', { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify({ action, args }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '서버에 연결할 수 없어요. 잠시 뒤 다시 해 주세요.');
    say('');
    return data.result;
  } catch (e) {
    say(e instanceof TypeError ? '인터넷 연결을 확인해 주세요.' : e.message); window.scrollTo(0,0); throw e;
  } finally { clearTimeout(slow); buttons.forEach(b => b.disabled = false); }
}
// 새로고침해도 로그인 유지(탭을 닫으면 사라짐)
function remember(v) { try { v ? sessionStorage.setItem('zoo', JSON.stringify(v)) : sessionStorage.removeItem('zoo'); } catch (e) {} }
async function resume() {
  try { const c = JSON.parse(localStorage.getItem('zoo-class')); room.last = [c.school, c.grade, c.classNo].join('-'); } catch (e) {}
  let v = null;
  try { v = JSON.parse(sessionStorage.getItem('zoo')); } catch (e) {}
  try {
    if (v && v.s) { me = await call('studentState', v.s); return myZoo(); }
    if (v && v.t) { pw = v.t; teacher = await call('teacherState', pw); return teacherView(); }
  } catch (e) {}
  const message = document.getElementById('msg').textContent;
  home(); say(message);
}

const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say = t => { document.getElementById('msg').textContent = t || ''; };
const $ = id => document.getElementById(id);
const nameOf = c => isOwn(c.animal) ? esc(c.name) : ANIMALS[c.animal][1];
const srcOf = c => isOwn(c.animal) ? esc(c.img) : picOf(c.animal);
const img = c => `<img src="${srcOf(c)}" alt="${nameOf(c)}">`;
let me = null, pw = '', teacher = null, tab = 'check';

function show(html, actions, wide) {
  document.querySelector('main').classList.toggle('wide', !!wide);
  app.innerHTML = html;
  app.onclick = e => {
    const el = e.target.closest('[data-do]');
    if (el && !el.disabled) actions[el.dataset.do](el.dataset.arg);
  };
  window.scrollTo(0,0);
}
const ZONE = { fish:'water', octopus:'water', penguin:'ice', bear:'ice', giraffe:'savanna', rhino:'savanna', leopard:'savanna', cricket:'night', custom:'mine' };
// 내 구역 안에 동물마다 한 칸
function zonesHtml(cards, buttons) {
  return `<div class="zones">${cards.map(c => `<section class="zone ${ZONE[isOwn(c.animal) ? 'custom' : c.animal] || ''}">
    <span class="sign">${nameOf(c)}네 집</span><br>${img(c)}
    <p class="says">나는 ${esc(c.a)}.<br>왜냐하면 ${esc(c.b)} 때문이에요.</p>
    ${buttons ? `<p><button class="sub" data-do="edit" data-arg="${c.animal}">고치기</button>
    <button class="sub" data-do="remove" data-arg="${c.animal}">지우기</button></p>` : ''}</section>`).join('')}</div>`;
}
/* ---------- 존중의 말 (문구는 여기서 바꿀 수 있어요) ---------- */
const WELCOME = '모든 친구들은 저마다의 모습으로 소중해요.';
const VISIT = [
  '나와 다르다고 틀린 것은 아니에요.',
  '친구의 모습을 이해해요.',
  '친구의 이야기를 끝까지 읽어 주세요.',
  '누구에게나 여러 가지 모습이 있어요.',
  '내가 듣고 싶은 말을 친구에게 건네요.',
  '친구의 동물원 이야기는 소중하게 지켜 주세요.'
];
let visitTurn = Math.floor(Math.random() * VISIT.length);
const nextVisit = () => VISIT[visitTurn++ % VISIT.length];
// 화면 가운데에 뜨는 안내 창
function notice(message) {
  const box = document.createElement('div');
  box.className = 'veil';
  box.innerHTML = `<div class="notice" role="alertdialog" aria-modal="true" aria-label="${esc(message)}">
    <p class="heart">💛</p><p>${esc(message)}</p><button>네, 기억할게요</button></div>`;
  document.body.appendChild(box);
  const ok = box.querySelector('button');
  ok.onclick = () => box.remove();
  ok.focus();
}
// 선생님이 승인한 뒤 처음 내 동물원을 볼 때 한 번 보여 준다
function welcomeOnce() {
  const key = 'zoo-welcome-' + room.last + '-' + me.name;
  try {
    if (me.status !== 'open') return localStorage.removeItem(key);
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch (e) { if (me.status !== 'open') return; }
  notice(WELCOME);
}
function commentHtml(c, action) {
  return `<div class="box" style="overflow-wrap:anywhere"><b>${esc(c.from)}</b>: ${esc(c.text)}
    ${action ? `<button class="sub" data-do="${action}" data-arg="${c.id}">지우기</button>` : ''}</div>`;
}
// 학생마다 울타리 한 칸, 이름 순서
function parkHtml(zoos, mine) {
  if (!zoos.length) return '<p class="box">아직 문을 연 동물원이 없어요.</p>';
  return `<div class="park"><div class="gate">🎪 우리 반 마음 동물원 🌳</div><div class="pens">${zoos.map((z,i) => `
    <button class="pen ${z.name===mine?'mine':''}" data-do="go" data-arg="${i}">
      <span class="sign">${esc(z.name)}${z.name===mine?' (나)':''}</span>
      <span class="yard">${z.cards.map(c => `<span class="resident">${img(c)}<br>${nameOf(c)}</span>`).join('')}</span></button>`).join('')}</div></div>`;
}

/* ---------- 첫 화면 ---------- */
function home() {
  me = null; teacher = null; pw = ''; say(''); remember(null);
  let last = {};
  try { last = JSON.parse(localStorage.getItem('zoo-class')) || {}; } catch (e) {}
  show(`<div class="box"><h2>우리 학급</h2>
      <input id="school" placeholder="학교 이름 (예: 새싹초)" maxlength="30" value="${esc(last.school || '')}">
      <p class="row"><label style="flex:1">학년 <input id="grade" type="number" min="1" max="6" value="${esc(last.grade || '')}"></label>
      <label style="flex:1">반 <input id="classNo" type="number" min="1" max="30" value="${esc(last.classNo || '')}"></label></p></div>
    <div class="box"><h2>학생</h2>
      <input id="name" placeholder="내 이름" maxlength="20" autocomplete="off">
      <p><input id="spw" type="password" placeholder="내 비밀번호" maxlength="30" autocomplete="off"></p>
      <button data-do="student">동물원 들어가기</button></div>
    <div class="box"><h2>선생님</h2>
      <input id="pw" type="password" placeholder="선생님 비밀번호">
      <p><button class="sub" data-do="teacher">교사 화면</button></p></div>`, {
    student: async () => {
      me = await call('studentLogin', ...room(), $('name').value, $('spw').value); remember({ s:me.token }); myZoo();
    },
    teacher: async () => {
      pw = (await call('teacherLogin', ...room(), $('pw').value)).token; remember({ t:pw });
      teacher = await call('teacherState', pw); list.filter = ''; resetList(); tab = teacher.students.length ? 'check' : 'setup'; teacherView();
    }
  });
}
// 학교·학년·반은 다음에도 쓰도록 기억한다(비밀번호는 저장하지 않음)
function room() {
  const v = { school:$('school').value, grade:$('grade').value, classNo:$('classNo').value };
  try { localStorage.setItem('zoo-class', JSON.stringify(v)); } catch (e) {}
  room.last = [v.school, v.grade, v.classNo].join('-');
  return [v.school, v.grade, v.classNo];
}

/* ---------- 학생: 내 동물원 ---------- */
function myZoo() {
  const have = me.cards.map(c => c.animal), left = me.need - have.length;
  const owns = have.filter(isOwn).length;
  const status = me.status === 'open' ? '내 동물원이 열렸어요!' :
    me.status === 'waiting' ? '선생님이 확인하고 있어요.' :
    left > 0 ? `동물 친구를 ${left}마리 더 만나면 문을 열 수 있어요.` : '이제 동물원 문을 열 수 있어요!';
  const cheers = CHEERS.filter(k => me.cheers[k]).map(k => `${k} ${me.cheers[k]}`).join(' · ');
  show(`<div class="row"><b>${esc(me.name)}의 동물원</b>
      <button class="sub" data-do="refresh">새로고침</button><button class="sub" data-do="out">나가기</button></div>
    <p>${status}</p>${me.status === 'open' ? `<p class="kind">💛 ${WELCOME}</p>` : ''}${cheers ? `<p>💌 친구들의 마음: ${cheers}</p>` : ''}
    <p class="row">${me.status === 'writing' ? `<button data-do="open" ${left > 0 ? 'disabled' : ''}>내 동물원 문 열기</button>`
      : '<button data-do="visit">우리 반 동물원 가기</button>'}</p>
    ${me.cards.length ? '<h2>🏡 내 동물원</h2>' + zonesHtml(me.cards, true) : ''}
    <h2>나를 닮은 동물을 골라요</h2>
    <div class="grid"><button class="animal ${owns?'done':'empty'}" data-do="draw" ${owns >= OWN_MAX ? 'disabled' : ''}>
      <span class="pic"><span class="blank">✏️</span></span><b>${owns ? '하나 더 그리기' : '내가 그리는 동물'}</b><br><span class="small">${owns ? `${owns}마리 그렸어요` : '직접 그려요'}</span></button>${Object.keys(ANIMALS).filter(id => id !== 'custom').map(id => `<button class="animal ${have.includes(id)?'done':''}" data-do="edit" data-arg="${id}">
      <span class="pic"><img src="${picOf(id)}" alt=""></span><b>${ANIMALS[id][1]}</b>${have.includes(id)?' ✔':''}<br><span class="small">${ANIMALS[id][2]}</span></button>`).join('')}</div>
    ${me.comments.length ? '<h2>친구들이 남긴 댓글</h2>' + me.comments.map(c => commentHtml(c)).join('') : ''}
    `, {
    edit: id => editor(id),
    draw: () => editor(['custom', ...Array.from({ length: OWN_MAX - 1 }, (_, i) => 'custom-' + (i + 2))].find(id => !have.includes(id))),
    remove: async id => { if (confirm('이 동물 카드를 지울까요?')) { me = await call('deleteCard', me.token, id); myZoo(); } },
    open: async () => { me = await call('openZoo', me.token); myZoo(); if (me.status === 'waiting') notice('내 모습도, 친구의 모습도 모두 소중해요.'); },
    visit: () => zooPark(),
    refresh: async () => { me = await call('studentState', me.token); myZoo(); },
    out: home
  });
  welcomeOnce();
}

const COLORS = ['#33302a','#e0483e','#f28c28','#f4c430','#4caf50','#2f86d6','#8e5bc2','#f48fb1','#8d5b3e'];
function editor(id) {
  const c = me.cards.find(x => x.animal === id) || {a:'', b:'', name:'', img:''};
  const own = isOwn(id);
  const ex = own ? ['밤에도 눈이 반짝여요','궁금한 것이 많기'] : EXAMPLES[id];
  say('');
  let pad = null;
  show(`<div class="box">${own ? `<h2 style="text-align:center">내가 그리는 동물</h2>
      <canvas id="pad" width="300" height="300" aria-label="동물 그리는 칸"></canvas>
      <p class="row">${COLORS.map((col,i) => `<button class="color ${i===0?'on':''}" style="background:${col}" data-do="color" data-arg="${i}" aria-label="색 ${i+1}"></button>`).join('')}</p>
      <p class="row"><button class="sub tool" data-do="size" data-arg="4">가는 붓</button><button class="sub tool on" data-do="size" data-arg="9">보통 붓</button>
        <button class="sub tool" data-do="size" data-arg="22">굵은 붓</button><button class="sub" data-do="eraser" id="eraser">지우개</button>
        <button class="sub" data-do="undo">한 번 되돌리기</button><button class="sub" data-do="wipe">그림 모두 지우기</button></p>
      <label>동물 이름 <input id="aname" maxlength="12" value="${esc(c.name || '')}" placeholder="예: 반짝 고양이"></label>`
    : `<span class="pic"><img src="${picOf(id)}" alt=""></span><h2 style="text-align:center">${ANIMALS[id][1]}</h2>`}
    <p class="small">💡 예시: 나는 ${ex[0]}. 왜냐하면 ${ex[1]} 때문이에요.</p>
    <label>나는 <input id="a" maxlength="60" value="${esc(c.a)}" placeholder="예: ${ex[0]}"></label>
    <label>왜냐하면 <input id="b" maxlength="100" value="${esc(c.b)}" placeholder="예: ${ex[1]}"></label>
    <p>때문이에요.</p>
    <div class="row"><button data-do="save">저장하기</button>
    <button class="sub" data-do="clear">글 지우기</button><button class="sub" data-do="back">돌아가기</button></div></div>`, {
    color: i => { pad.color = COLORS[i]; pad.erase = false; mark('.color', i); $('eraser').classList.add('sub'); },
    size: v => { pad.size = Number(v); mark('.tool', v); },
    eraser: () => { pad.erase = !pad.erase; $('eraser').classList.toggle('sub', !pad.erase); },
    undo: () => pad.undo(),
    wipe: () => pad.wipe(),
    save: async () => {
      me = await call('saveCard', me.token, id, $('a').value, $('b').value,
        own ? $('aname').value : '', own ? pad.data() : ''); myZoo();
    },
    clear: () => { $('a').value = $('b').value = ''; $('a').focus(); },
    back: myZoo
  });
  if (own) pad = drawingPad($('pad'), c.img);
}
function mark(selector, arg) {
  app.querySelectorAll(selector).forEach(el => el.classList.toggle('on', el.dataset.arg === String(arg)));
}
function drawingPad(cv, saved) {
  const x = cv.getContext('2d'), history = [];
  const pad = { color:COLORS[0], size:9, erase:false, empty:true };
  let last = null;
  const keep = () => { history.push([x.getImageData(0,0,300,300), pad.empty]); if (history.length > 20) history.shift(); };
  const point = e => { const r = cv.getBoundingClientRect(), b = 3; return [(e.clientX-r.left-b)*300/(r.width-2*b), (e.clientY-r.top-b)*300/(r.height-2*b)]; };
  const line = (from, to) => {
    x.globalCompositeOperation = pad.erase ? 'destination-out' : 'source-over';
    x.strokeStyle = pad.color; x.lineWidth = pad.erase ? pad.size * 2 : pad.size; x.lineCap = x.lineJoin = 'round';
    x.beginPath(); x.moveTo(...from); x.lineTo(to[0]+.01, to[1]); x.stroke();
    if (!pad.erase) pad.empty = false;
  };
  cv.onpointerdown = e => { keep(); cv.setPointerCapture(e.pointerId); last = point(e); line(last, last); };
  cv.onpointermove = e => { if (!last) return; const p = point(e); line(last, p); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { last = null; };
  if (saved) { const im = new Image(); im.onload = () => { x.globalCompositeOperation = 'source-over'; x.drawImage(im,0,0,300,300); }; im.src = saved; pad.empty = false; }
  pad.undo = () => { const h = history.pop(); if (h) { x.putImageData(h[0],0,0); pad.empty = h[1]; } };
  pad.wipe = () => { keep(); x.clearRect(0,0,300,300); pad.empty = true; };
  pad.data = () => {
    if (pad.empty) return '';
    const shrink = size => { const s = document.createElement('canvas'); s.width = s.height = size; s.getContext('2d').drawImage(cv, 0, 0, size, size); return s; };
    const webp = shrink(200).toDataURL('image/webp', 0.75);
    return webp.startsWith('data:image/webp') ? webp : shrink(160).toDataURL('image/png');
  };
  return pad;
}

/* ---------- 학생: 우리 반 동물원 ---------- */
async function zooPark() {
  const zoos = await call('listZoos', me.token);
  show(`<div class="row"><button class="sub" data-do="back">내 동물원</button><button class="sub" data-do="again">새로고침</button></div>
    <p class="kind">💛 ${WELCOME}</p><p>울타리를 누르면 친구의 동물원에 들어가요.</p>${parkHtml(zoos, me.name)}`, {
    back: myZoo, again: zooPark,
    go: async i => {
      if (zoos[i].name === me.name) return myZoo();
      friendZoo(await call('visitZoo', me.token, zoos[i].name)); notice(nextVisit());
    }
  }, true);
}
function friendZoo(z) {
  show(`<div class="row"><button class="sub" data-do="back">우리 반 동물원</button></div>
    <h2>${esc(z.name)}의 동물원</h2><p class="kind">💛 나와 다르다고 틀린 것은 아니에요.</p>${zonesHtml(z.cards)}
    <div class="box"><p>친구의 모습을 보고 내 마음을 전해요.</p><div class="row">
    ${CHEERS.map((k,i) => `<button class="${z.mine===k?'':'sub'}" data-do="cheer" data-arg="${i}" aria-pressed="${z.mine===k}">${k}</button>`).join('')}</div></div>
    <h2>댓글</h2>${z.comments.map(c => commentHtml(c, c.from === me.name ? 'uncomment' : '')).join('') || '<p class="small">첫 댓글을 남겨 보세요.</p>'}
    <div class="box"><textarea id="c" rows="3" maxlength="100" aria-label="댓글" placeholder="친구에게 하고 싶은 말을 써 보세요."></textarea>
    <p><button data-do="comment">댓글 남기기</button></p></div>`, {
    back: zooPark,
    comment: async () => friendZoo(await call('addComment', me.token, z.name, $('c').value)),
    uncomment: async id => { if (confirm('이 댓글을 지울까요?')) friendZoo(await call('deleteComment', me.token, z.name, id)); },
    cheer: async i => friendZoo(await call('sendCheer', me.token, z.name, CHEERS[i]))
  });
}

/* ---------- 교사 ---------- */
const LABEL = { writing:'작성 중', waiting:'확인 기다림', open:'공개' };
function studentBox(s, i) {
  return `<div class="box"><div class="row"><b>${esc(s.name)}</b><span class="badge ${s.status}">${LABEL[s.status]}</span><span class="small">${s.cards.length}마리</span></div>
    ${s.cards.map(c => `<div class="mini">${img(c)}<div><b>${nameOf(c)}</b><br>나는 ${esc(c.a)}. 왜냐하면 ${esc(c.b)} 때문이에요.</div></div>`).join('')}
    <h3>💬 댓글 ${s.comments.length}개</h3>${s.comments.map(c => commentHtml(c, 'drop')).join('') || '<p class="small">아직 댓글이 없어요.</p>'}
    <p class="row">${s.cards.length ? `<button class="sub" data-do="pdf" data-arg="${i}">📄 PDF 저장</button>` : ''}${s.status==='waiting' ? `<button data-do="approve" data-arg="${i}">공개하기</button>` : ''}
    ${s.status!=='writing' ? `<button class="sub" data-do="reject" data-arg="${i}">다시 쓰게 하기</button>` : ''}</p></div>`;
}
/* ---------- 교사 목록: 이름 검색 + 페이지 넘김 ---------- */
const PER_PAGE = 8;
const list = { filter:'', word:'', page:0, name:'' };
const resetList = () => Object.assign(list, { word:'', page:0, name:'' });
function listHtml(students) {
  const word = list.word.replace(/\s/g, '');
  const found = students.filter(s => s.name.replace(/\s/g, '').includes(word));
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  list.page = Math.min(list.page, pages - 1);
  const rows = found.slice(list.page * PER_PAGE, (list.page + 1) * PER_PAGE).map(s => `<button class="line" data-do="pick" data-arg="${esc(s.name)}">
    <b>${esc(s.name)}</b><span class="badge ${s.status}">${LABEL[s.status]}</span><span>🐾 ${s.cards.length}마리</span><span>💬 ${s.comments.length}개</span><span>보기 ›</span></button>`).join('');
  return `${rows || `<p class="box">${word ? '찾는 이름이 없어요.' : '아직 없어요.'}</p>`}
    <p class="row pager"><button class="sub" data-do="page" data-arg="-1" ${list.page ? '' : 'disabled'}>‹ 이전</button>
    <span>${list.page + 1} / ${pages}</span><button class="sub" data-do="page" data-arg="1" ${list.page < pages - 1 ? '' : 'disabled'}>다음 ›</button></p>`;
}
function teacherView() {
  const t = teacher, sorted = byName(t.students);
  const of = k => sorted.filter(s => s.status === k);
  const open = of('open');
  if (!list.filter) list.filter = of('waiting').length ? 'waiting' : 'open';
  const shown = () => tab === 'park' ? open : list.filter === 'all' ? sorted : of(list.filter);
  const picked = sorted.find(s => s.name === list.name);
  const search = () => `<p><button class="sub" data-do="pdfAll">📦 우리 반 PDF 모두 저장</button></p><input id="find" type="search" placeholder="🔍 학생 이름 검색" aria-label="학생 이름 검색" value="${esc(list.word)}">
    <div id="list">${listHtml(shown())}</div>`;
  const detail = () => `<p><button class="sub" data-do="map">‹ 목록으로</button></p>${studentBox(picked, t.students.indexOf(picked))}`;
  const body = {
    check: () => picked ? detail() : `<div class="stats">${[['all','전체 학생',t.students.length],['writing','작성 중',of('writing').length],['waiting','확인 기다림',of('waiting').length],['open','공개',open.length]]
        .map(([f,k,v]) => `<button class="stat ${list.filter===f?'on':''}" data-do="filter" data-arg="${f}" aria-pressed="${list.filter===f}">${k}<b>${v}</b></button>`).join('')}</div>
      ${of('waiting').length > 1 ? '<p><button data-do="all">기다리는 동물원 모두 공개</button></p>' : ''}${search()}`,
    park: () => picked ? detail() : search(),
    setup: () => `<div class="cols"><div class="box"><h2>학생 명단</h2><p class="small">한 줄에 <b>이름, 비밀번호</b>를 써 주세요. 예: 민지, 1234<br>이미 등록한 학생은 이름만 두면 비밀번호가 유지되고, 새로 쓰면 바뀌어요.</p>
        <p><a class="btn" href="/roster_template.xlsx" download="학생명단_양식.xlsx">① 엑셀 양식 내려받기</a></p>
        <label>② 작성한 엑셀 파일 불러오기<input id="xlsx" type="file" accept=".xlsx"></label>
        <p class="small">불러온 학생은 아래 칸에 더해져요. 확인한 뒤 <b>③ 명단 저장</b>을 눌러야 등록돼요.</p>
        <textarea id="roster" rows="10">${esc(t.students.map(s => s.name).join('\n'))}</textarea><p><button data-do="roster">명단 저장</button></p></div>
      <div><div class="box"><p class="small">🗓️ 학생 기록은 명단에 등록한 날부터 1년이 지나면 자동으로 삭제돼요.</p><h2>활동 설정</h2><label>문을 열려면 필요한 동물 수 <input id="need" type="number" min="1" max="14" value="${t.need}"></label>
        <p><label><input id="approve" type="checkbox" style="width:auto" ${t.approve?'checked':''}> 선생님이 확인한 뒤 공개하기</label></p><button data-do="settings">설정 저장</button></div>
      </div></div>`
  };
  const refresh = async () => { teacher = await call('teacherState', pw); teacherView(); };
  const change = async (...args) => { teacher = await call(...args); teacherView(); };
  show(`<div class="row"><b>${esc(t.label)} · 교사 화면</b><button class="sub" data-do="refresh">새로고침</button><button class="sub" data-do="out">나가기</button></div>
    <nav class="tabs">${[['check','동물원 확인'],['park','우리 반 동물원'],['setup','명단·설정']].map(([k,v]) => `<button class="${tab===k?'on':''}" data-do="tab" data-arg="${k}">${v}</button>`).join('')}</nav>
    ${body[tab]()}`, {
    tab: k => { tab = k; resetList(); say(''); teacherView(); },
    filter: f => { list.filter = f; resetList(); teacherView(); },
    pick: name => { list.name = name; teacherView(); },
    page: d => { list.page += Number(d); $('list').innerHTML = listHtml(shown()); },
    refresh, out: () => { list.filter = ''; resetList(); home(); },
    map: () => { list.name = ''; teacherView(); },
    roster: () => {
      const next = $('roster').value.split('\n').map(x => x.split(/[,\t]/)[0].replace(/\s+/g,' ').trim()).filter(Boolean);
      const gone = t.students.filter(s => !next.includes(s.name) && s.cards.length).map(s => s.name);
      if (!gone.length || confirm(gone.join(', ') + ' 학생의 기록이 지워져요. 계속할까요?')) change('saveRoster', pw, $('roster').value);
    },
    settings: () => change('saveSettings', pw, $('need').value, $('approve').checked),
    approve: i => change('setZoo', pw, t.students[i].name, 'open'),
    all: () => change('openAll', pw),
    reject: i => change('setZoo', pw, t.students[i].name, 'writing'),
    pdfAll: () => saveAllPdf(t.label, sorted),
    pdf: async i => {
      say('PDF를 만들고 있어요…');
      try { await savePdf(t.label, t.students[i]); say('PDF를 저장했어요.'); }
      catch (e) { console.error(e); say('PDF를 만들지 못했어요. 새로고침한 뒤 다시 해 주세요.'); }
    },
    drop: async id => {
      const owner = t.students.find(s => (s.comments || []).some(c => c.id === id));
      if (owner && confirm('이 댓글을 지울까요?')) change('removeComment', pw, owner.name, id);
    }
  }, true);
  if ($('find')) $('find').oninput = e => { list.word = e.target.value; list.page = 0; $('list').innerHTML = listHtml(shown()); };
  if ($('xlsx')) $('xlsx').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try { say(addToRoster(await readRoster(file)) + '명을 불러왔어요. 확인한 뒤 명단 저장을 눌러 주세요.'); }
    catch (err) { say(err.message); }
    e.target.value = '';
    window.scrollTo(0,0);
  };
}
/* ---------- 큰 도구 파일은 선생님이 쓸 때만 불러온다 ---------- */
const loaded = {};
const load = name => loaded[name] ||= new Promise((ok, no) => {
  const el = document.createElement('script');
  el.src = `/vendor/${name}.min.js`;
  el.onload = ok;
  el.onerror = () => { delete loaded[name]; el.remove(); no(new Error('파일을 불러오지 못했어요. 다시 해 주세요.')); };
  document.head.appendChild(el);
});
/* ---------- 학생 동물원 PDF ---------- */
// 조각(제목, 동물 카드, 댓글)을 하나씩 그림으로 만들어 A4에 쌓는다. 조각이 쪽 사이에서 잘리지 않는다.
const fileName = text => text.replace(/[\\/:*?"<>|]/g, '').replace(/ /g, '_');
async function savePdf(label, s, keep) {
  await Promise.all([load('html2canvas'), load('jspdf.umd')]);
  const sheet = document.createElement('div');
  sheet.className = 'pdf-sheet';
  const cheers = (s.cheers || []).map(c => `${esc(c.kind)} ${c.n}`).join(' · ');
  sheet.innerHTML = `<div class="pdf-part pdf-title"><h2>🌿 ${esc(s.name)}의 마음 동물원</h2><p>${esc(label)}</p></div>
    <div class="pdf-grid">${s.cards.map(c => `<div class="pdf-part pdf-card">${img(c)}<div><b>${nameOf(c)}</b><br>나는 ${esc(c.a)}.<br>왜냐하면 ${esc(c.b)} 때문이에요.</div></div>`).join('')}</div>
    <div class="pdf-part"><h3>💌 친구들이 보낸 마음</h3><p>${cheers || '아직 없어요.'}</p></div>
    <div class="pdf-part"><h3>💬 친구들의 댓글</h3>${(s.comments || []).length ? '' : '<p>아직 없어요.</p>'}</div>
    <div class="pdf-grid">${(s.comments || []).map(c => `<div class="pdf-part pdf-comment"><b>${esc(c.from)}</b>: ${esc(c.text)}</div>`).join('')}</div>`;
  document.body.appendChild(sheet);
  try {
    await Promise.all([...sheet.querySelectorAll('img')].map(i => i.decode()));
    // A4 한 장에 맞춘다: 내용이 길면 종이 폭을 넓혀 여러 칸으로 배치한 뒤 통째로 줄인다
    const pdf = new jspdf.jsPDF({ unit:'mm', format:'a4' }), margin = 12, width = 186, height = 273;
    for (let w = 680; w <= 2040 && sheet.offsetHeight > sheet.offsetWidth * height / width; w += 170) sheet.style.width = `${w}px`;
    const canvas = await html2canvas(sheet, { scale:2, backgroundColor:'#ffffff' });
    const fit = Math.min(width / canvas.width, height / canvas.height);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin + (width - canvas.width * fit) / 2, margin, canvas.width * fit, canvas.height * fit);
    const name = fileName(`${label}_${s.name}_동물원.pdf`);
    if (keep) return { name, data: new Uint8Array(pdf.output('arraybuffer')) };
    pdf.save(name);
  } finally { sheet.remove(); }
}
/* ---------- 모두 PDF 저장: 압축 파일(zip) 하나로 묶는다 ---------- */
const CRC = Array.from({ length:256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function makeZip(files) {
  const parts = [], index = [];
  let at = 0;
  const bytes = list => new Uint8Array(list.flatMap(([v, n]) => Array.from({ length:n }, (_, i) => (v >>> (8 * i)) & 255)));
  for (const f of files) {
    const name = new TextEncoder().encode(f.name);
    let crc = 0xffffffff;
    for (const b of f.data) crc = CRC[(crc ^ b) & 255] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    // 버전, UTF-8 이름 표시, 압축 없음, 시각, 날짜, 검사값, 크기, 이름 길이
    const info = [[20,2],[0x800,2],[0,2],[0,2],[0x21,2],[crc,4],[f.data.length,4],[f.data.length,4],[name.length,2],[0,2]];
    const head = bytes([[0x04034b50,4], ...info]);
    index.push(bytes([[0x02014b50,4],[20,2], ...info, [0,2],[0,2],[0,2],[0,4],[at,4]]), name);
    parts.push(head, name, f.data);
    at += head.length + name.length + f.data.length;
  }
  const size = index.reduce((n, p) => n + p.length, 0);
  return new Blob([...parts, ...index, bytes([[0x06054b50,4],[0,4],[files.length,2],[files.length,2],[size,4],[at,4],[0,2]])], { type:'application/zip' });
}
let saving = false;
async function saveAllPdf(label, students) {
  if (saving) return;
  const targets = students.filter(s => s.cards.length);
  if (!targets.length) return say('저장할 동물원이 아직 없어요.');
  saving = true;
  try {
    const files = [];
    for (const [i, s] of targets.entries()) {
      say(`PDF를 만들고 있어요… ${i + 1} / ${targets.length}명 (화면을 닫지 마세요)`);
      files.push(await savePdf(label, s, true));
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(makeZip(files));
    link.download = fileName(`${label}_마음동물원_모두.zip`);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    say(`${files.length}명의 PDF를 압축 파일 하나로 저장했어요.`);
  } catch (e) {
    console.error(e);
    say('PDF를 모두 만들지 못했어요. 새로고침한 뒤 다시 해 주세요.');
  } finally { saving = false; }
}
/* ---------- 엑셀 일괄 등록 ---------- */
async function readRoster(file) {
  await load('read-excel-file');
  let result;
  try { result = await readXlsxFile(file); }
  catch (e) { throw new Error('엑셀 파일(.xlsx)을 열 수 없어요. 양식을 사용해 주세요.'); }
  // 라이브러리 버전에 따라 행 목록 또는 시트 목록을 돌려준다
  const rows = Array.isArray(result[0]) ? result : result[0].data;
  const head = (rows[0] || []).map(v => String(v ?? '').trim());
  if (head[0] !== '이름' || head[1] !== '비밀번호') throw new Error('첫 줄은 이름, 비밀번호여야 해요. 양식을 사용해 주세요.');
  const list = rows.slice(1).map(r => ({ name:String(r[0] ?? '').replace(/\s+/g,' ').trim(), password:String(r[1] ?? '').trim() })).filter(x => x.name);
  if (!list.length) throw new Error('파일에 학생 이름이 없어요.');
  if (list.some(x => /[,\t]/.test(x.name))) throw new Error('이름에는 쉼표를 쓸 수 없어요.');
  const names = list.map(x => x.name), dup = names.find((n,i) => names.indexOf(n) !== i);
  if (dup) throw new Error('파일에 같은 이름이 있어요: ' + dup);
  return list;
}
// 기존 명단은 지우지 않고 더하거나 비밀번호만 바꾼다
function addToRoster(list) {
  const lines = new Map($('roster').value.split('\n').filter(x => x.trim()).map(x => [x.split(/[,\t]/)[0].replace(/\s+/g,' ').trim(), x]));
  list.forEach(x => lines.set(x.name, x.password ? `${x.name}, ${x.password}` : lines.get(x.name) || x.name));
  $('roster').value = [...lines.values()].join('\n');
  return list.length;
}
resume();

