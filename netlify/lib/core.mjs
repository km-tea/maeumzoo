import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { purge } from './purge.mjs';

const ANIMALS = ['giraffe','deer','sloth','fish','octopus','rabbit','rhino','bear','penguin','cricket','monkey','leopard','dog'];
// 직접 그린 동물: custom, custom-2 ... custom-10
const OWN = /^custom(-([2-9]|10))?$/;
const CHEERS = ['나도 그래','반가워','더 알게 됐어'];
const DRAWING = /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/;

class Oops extends Error {}
const fail = (message) => { throw new Oops(message); };
const clean = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (password, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(password, salt, 32).toString('hex');
const matches = (password, stored) => timingSafeEqual(Buffer.from(hash(password, stored.split(':')[0])), Buffer.from(stored));
// '새싹초', '새싹 초등학교', '새싹초교'를 모두 '새싹초'로 맞춘다
export const schoolName = (text) => clean(text, 40).normalize('NFC').replace(/ /g, '')
  .replace(/(초등학교|초등|초교)$/, '초').replace(/중학교$/, '중').replace(/(고등학교|고교)$/, '고').slice(0, 30);
function classKey(school, grade, classNo) {
  const name = schoolName(school), g = Number(grade), c = Number(classNo);
  if (!name || !Number.isInteger(g) || g < 1 || g > 6 || !Number.isInteger(c) || c < 1 || c > 30) fail('학교 이름, 학년(1~6), 반(1~30)을 확인해 주세요.');
  return [name, g, c];
}

export function createApi(q, env) {
  const sign = (body) => createHmac('sha256', env.SESSION_SECRET).update(body).digest('base64url');
  const same = (x, y) => timingSafeEqual(Buffer.from(sign(String(x))), Buffer.from(sign(String(y))));
  const issue = (data) => {
    const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + 12 * 3600e3 })).toString('base64url');
    return body + '.' + sign(body);
  };
  const read = (token, role) => {
    const [body, mac] = String(token).split('.');
    if (body && mac && mac.length === 43 && timingSafeEqual(Buffer.from(mac), Buffer.from(sign(body)))) {
      const data = JSON.parse(Buffer.from(body, 'base64url'));
      if (data.role === role && data.exp > Date.now()) return data;
    }
    return fail('다시 들어와 주세요.');
  };

  const settings = async (classId) => {
    const [r] = await q('select need, approve from classes where id = $1', [classId]);
    return r ? { need: r.need, approve: r.approve } : fail('다시 들어와 주세요.');
  };
  const me = async (token) => {
    const [row] = await q('select id, class_id, name, status from students where id = $1', [read(token, 'student').id]);
    return row || fail('다시 들어와 주세요.');
  };
  const teacher = (token) => read(token, 'teacher').classId;
  const toCard = (r) => ({ animal: r.animal, a: r.a, b: r.b, ...(OWN.test(r.animal) ? { name: r.custom_name, img: r.drawing } : {}) });
  const cardsOf = async (id) => (await q('select * from cards where student_id = $1 order by created_at', [id])).map(toCard);
  const commentsOf = (id) => q('select c.id, s.name as "from", c.body as text from comments c join students s on s.id = c.sender_id where c.owner_id = $1 order by c.id', [id]);
  const setStatus = (id, status) => q('update students set status = $2 where id = $1', [id, status]);

  async function state(token) {
    const s = await me(token);
    const [cfg, sent, cards, comments] = await Promise.all([settings(s.class_id),
      q('select kind from cheers where owner_id = $1', [s.id]), cardsOf(s.id), commentsOf(s.id)]);
    const cheers = Object.fromEntries(CHEERS.map((c) => [c, 0]));
    for (const r of sent) cheers[r.kind]++;
    return { token, name: s.name, status: s.status, ...cfg, cards, comments, cheers };
  }
  async function visitable(token, owner) {
    const s = await me(token);
    if (s.status === 'writing') fail('내 동물원 문을 먼저 열어 주세요.');
    const [o] = await q("select id, name from students where class_id = $1 and name = $2 and status = 'open'", [s.class_id, String(owner)]);
    return { s, o: o || fail('지금은 들어갈 수 없는 동물원이에요.') };
  }
  async function teacherState(token) {
    const classId = teacher(token);
    const inClass = 'join students s on s.id = x.STUDENT where s.class_id = $1';
    const [[room], students, cards, comments, cheers, cfg] = await Promise.all([
      q('select school, grade, class_no from classes where id = $1', [classId]),
      q('select id, name, status from students where class_id = $1 order by id', [classId]),
      q(`select x.* from cards x ${inClass.replace('STUDENT', 'student_id')} order by x.created_at`, [classId]),
      q(`select x.id, x.owner_id, f.name as "from", x.body as text from comments x join students f on f.id = x.sender_id ${inClass.replace('STUDENT', 'owner_id')} order by x.id`, [classId]),
      q(`select x.owner_id, x.kind, count(*)::int as n from cheers x ${inClass.replace('STUDENT', 'owner_id')} group by x.owner_id, x.kind`, [classId]),
      settings(classId),
    ]);
    const list = students.map(({ id, name, status }) => ({ name, status,
      cards: cards.filter((r) => r.student_id === id).map(toCard),
      comments: comments.filter((r) => r.owner_id === id).map((r) => ({ id: r.id, from: r.from, text: r.text })),
      cheers: cheers.filter((r) => r.owner_id === id).map((r) => ({ kind: r.kind, n: r.n })) }));
    return { ...cfg, label: `${room.school} ${room.grade}학년 ${room.class_no}반`, students: list };
  }

  const api = {
    async studentLogin(school, grade, classNo, name, password) {
      const [row] = await q(`select s.id, s.password_hash, s.locked_until > now() as locked from students s join classes c on c.id = s.class_id
        where c.school = $1 and c.grade = $2 and c.class_no = $3 and s.name = $4 and s.created_at >= now() - interval '1 year'`,
        [...classKey(school, grade, classNo), clean(name, 20)]);
      if (row?.locked) fail('여러 번 틀렸어요. 5분 뒤에 하거나 선생님께 말씀드리세요.');
      if (!row || !matches(String(password).trim(), row.password_hash)) {
        await wait(700);
        // 5번 틀리면 5분 동안 잠금
        if (row) await q(`update students set locked_until = case when fails >= 4 then now() + interval '5 minutes' end,
          fails = case when fails >= 4 then 0 else fails + 1 end where id = $1`, [row.id]);
        fail('학급 정보, 이름, 비밀번호를 확인해 주세요.');
      }
      await q('update students set fails = 0, locked_until = null where id = $1', [row.id]);
      return state(issue({ role: 'student', id: row.id }));
    },
    studentState: state,
    async saveCard(token, animal, a, b, name, img) {
      const s = await me(token), first = clean(a, 60), why = clean(b, 100);
      if (!ANIMALS.includes(animal) && !OWN.test(animal)) fail('동물을 골라 주세요.');
      if (!first || !why) fail('두 칸을 모두 써 주세요.');
      let custom = null, drawing = null;
      if (OWN.test(animal)) {
        custom = clean(name, 12); drawing = String(img || '');
        if (!custom) fail('동물 이름을 지어 주세요.');
        if (!DRAWING.test(drawing) || drawing.length > 60000) fail('동물을 그려 주세요.');
      }
      await q(`insert into cards (student_id, animal, a, b, custom_name, drawing) values ($1,$2,$3,$4,$5,$6)
        on conflict (student_id, animal) do update set a = excluded.a, b = excluded.b, custom_name = excluded.custom_name, drawing = excluded.drawing`,
        [s.id, animal, first, why, custom, drawing]);
      if (s.status === 'open' && (await settings(s.class_id)).approve) await setStatus(s.id, 'waiting');
      return state(token);
    },
    async deleteCard(token, animal) {
      const s = await me(token);
      await q('delete from cards where student_id = $1 and animal = $2', [s.id, String(animal)]);
      if ((await cardsOf(s.id)).length < (await settings(s.class_id)).need) await setStatus(s.id, 'writing');
      return state(token);
    },
    async openZoo(token) {
      const s = await me(token), cfg = await settings(s.class_id);
      if ((await cardsOf(s.id)).length < cfg.need) fail('동물 친구를 더 만나 주세요.');
      if (s.status === 'writing') await setStatus(s.id, cfg.approve ? 'waiting' : 'open');
      return state(token);
    },
    async listZoos(token) {
      const s = await me(token);
      if (s.status === 'writing') fail('내 동물원 문을 먼저 열어 주세요.');
      const rows = await q("select s.name, c.* from students s join cards c on c.student_id = s.id where s.class_id = $1 and s.status = 'open' order by c.created_at", [s.class_id]);
      const zoos = new Map();
      for (const r of rows) {
        if (!zoos.has(r.name)) zoos.set(r.name, { name: r.name, cards: [] });
        zoos.get(r.name).cards.push(toCard(r));
      }
      return [...zoos.values()].sort((x, y) => x.name.localeCompare(y.name, 'ko'));
    },
    async visitZoo(token, owner) {
      const { s, o } = await visitable(token, owner);
      const [mine] = await q('select kind from cheers where owner_id = $1 and sender_id = $2', [o.id, s.id]);
      return { name: o.name, cards: await cardsOf(o.id), mine: mine ? mine.kind : '', comments: await commentsOf(o.id) };
    },
    async sendCheer(token, owner, kind) {
      const { s, o } = await visitable(token, owner);
      if (!CHEERS.includes(kind) || o.id === s.id) fail('보낼 수 없어요.');
      await q('insert into cheers (owner_id, sender_id, kind) values ($1,$2,$3) on conflict (owner_id, sender_id) do update set kind = excluded.kind', [o.id, s.id, kind]);
      return api.visitZoo(token, owner);
    },
    async addComment(token, owner, text) {
      const { s, o } = await visitable(token, owner), body = clean(text, 100);
      if (o.id === s.id) fail('보낼 수 없어요.');
      if (!body) fail('댓글을 써 주세요.');
      await q('insert into comments (owner_id, sender_id, body) values ($1,$2,$3)', [o.id, s.id, body]);
      return api.visitZoo(token, owner);
    },
    async deleteComment(token, owner, id) {
      const { s } = await visitable(token, owner);
      await q('delete from comments where id = $1 and sender_id = $2', [Number(id) || 0, s.id]);
      return api.visitZoo(token, owner);
    },

    async teacherLogin(school, grade, classNo, password) {
      if (!same(password, env.TEACHER_PASSWORD)) { await wait(1000); fail('비밀번호가 맞지 않아요.'); }
      const key = classKey(school, grade, classNo);
      await purge(q);
      await q('insert into classes (school, grade, class_no) values ($1,$2,$3) on conflict (school, grade, class_no) do nothing', key);
      const [room] = await q('select id from classes where school = $1 and grade = $2 and class_no = $3', key);
      return { token: issue({ role: 'teacher', classId: room.id }) };
    },
    teacherState,
    // 한 줄에 "이름, 비밀번호". 이미 있는 학생은 비밀번호를 비워 두면 그대로 둔다.
    async saveRoster(token, text) {
      const classId = teacher(token);
      const list = String(text).split('\n').filter((l) => l.trim()).map((line) => {
        const [name, ...rest] = line.split(/[,\t]/);
        return { name: clean(name, 20), password: rest.join(',').trim() };
      }).filter((s) => s.name);
      const names = list.map((s) => s.name);
      const dup = names.find((n, i) => names.indexOf(n) !== i);
      if (dup) fail('같은 이름이 있어요: ' + dup);
      if (names.length > 60) fail('명단은 60명까지 저장할 수 있어요.');
      const have = new Set((await q('select name from students where class_id = $1', [classId])).map((r) => r.name));
      for (const s of list) {
        if (!have.has(s.name) && !s.password) fail(s.name + ' 학생의 비밀번호를 써 주세요. 예: ' + s.name + ', 1234');
        if (s.password && (s.password.length < 4 || s.password.length > 30)) fail(s.name + ' 학생의 비밀번호는 4~30자로 해 주세요.');
      }
      await q('delete from students where class_id = $1 and not (name in (select jsonb_array_elements_text($2::jsonb)))', [classId, JSON.stringify(names)]);
      await Promise.all(list.map((s) => {
        if (!have.has(s.name)) return q('insert into students (class_id, name, password_hash) values ($1,$2,$3)', [classId, s.name, hash(s.password)]);
        if (s.password) return q('update students set password_hash = $3, fails = 0, locked_until = null where class_id = $1 and name = $2', [classId, s.name, hash(s.password)]);
      }));
      return teacherState(token);
    },
    async saveSettings(token, need, approve) {
      const classId = teacher(token);
      const n = Math.min(14, Math.max(1, Math.floor(Number(need)) || 1));
      await q('update classes set need = $2, approve = $3 where id = $1', [classId, n, !!approve]);
      return teacherState(token);
    },
    async setZoo(token, name, status) {
      const classId = teacher(token);
      if (!['writing', 'open'].includes(status)) fail('알 수 없는 상태예요.');
      await q('update students set status = $3 where class_id = $1 and name = $2', [classId, String(name), status]);
      return teacherState(token);
    },
    async openAll(token) {
      const classId = teacher(token);
      await q("update students set status = 'open' where class_id = $1 and status = 'waiting'", [classId]);
      return teacherState(token);
    },
    async removeComment(token, owner, id) {
      const classId = teacher(token);
      await q('delete from comments where id = $1 and owner_id in (select id from students where class_id = $2)', [Number(id) || 0, classId]);
      return teacherState(token);
    },
  };

  return async (req) => {
    if (req.method !== 'POST') return Response.json({ error: '잘못된 요청이에요.' }, { status: 405 });
    try {
      const { action, args } = await req.json();
      if (!Object.hasOwn(api, action) || !Array.isArray(args)) fail('잘못된 요청이에요.');
      return Response.json({ result: await api[action](...args) }, { headers: { 'cache-control': 'no-store' } });
    } catch (e) {
      if (e instanceof Oops) return Response.json({ error: e.message }, { status: 400 });
      console.error(e);
      return Response.json({ error: '서버에 문제가 생겼어요. 선생님께 알려 주세요.' }, { status: 500 });
    }
  };
}
