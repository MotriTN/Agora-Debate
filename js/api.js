/*
 * How it works: the site's single data layer. Pages call api.listDebates(),
 * api.postArgument()… without knowing where data comes from.
 * - Online mode (config.js filled in): fetch() calls to Supabase's REST API
 *   (PostgREST). Reads = GET on views (debate_feed, argument_feed…), writes =
 *   POST to /rpc/<function>. Every write sends the device's anonymous identity
 *   (id + secret); the database checks everything (see supabase/schema.sql).
 * - Demo mode (config.js empty): the same interface simulated in localStorage,
 *   seeded from data/motions.json, with the same rules (lengths, insults filter,
 *   reports, moderator role with the code HIWAR-MOD-2026).
 */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { getIdentity, updateIdentity } from './identity.js';
import { load, save } from './storage.js';

export const MODE = SUPABASE_URL && SUPABASE_ANON_KEY ? 'online' : 'demo';
export const THEMES = {
  education: 'Education', society: 'Society', economy: 'Economy', environment: 'Environment',
  culture: 'Culture', technology: 'Technology', sport: 'Sport', health: 'Health',
};
export const GENERATIONS = { genz: 'Gen Z (under 26)', millennial: 'Millennials (26–41)', genx: 'Gen X (42–57)', senior: '58 and over' };
export const GOVERNORATES = ['Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan', 'Kasserine', 'Kébili',
  'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine',
  'Tozeur', 'Tunis', 'Zaghouan', 'Abroad'];

export class ApiError extends Error {}

const clean = (q) => q.replace(/[(),*%]/g, ' ').trim();

/* =========================================================== online (Supabase REST) */
const online = {
  async request(path, { method = 'GET', body, signal } = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      signal,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new ApiError(data?.message ?? `Network error (${res.status})`);
    return data;
  },
  rpc(name, args) {
    return this.request(`rpc/${name}`, { method: 'POST', body: args });
  },
  async auth() {
    const me = getIdentity();
    if (!me.registered) {
      const profile = await this.rpc('register_profile', { p_id: me.id, p_secret: me.secret, p_pseudo: me.pseudo, p_hue: me.hue });
      updateIdentity({ registered: true, pseudo: profile.pseudo });
    }
    return getIdentity();
  },
  async write(name, args) {
    const me = await this.auth();
    const [idKey, secretKey] = Object.keys(args).slice(0, 2);
    return this.rpc(name, { ...args, [idKey]: me.id, [secretKey]: me.secret });
  },

  listDebates({ sort = 'hot', theme = '', q = '', limit = 30 } = {}) {
    const order = { hot: 'pinned.desc,hot.desc', new: 'created_at.desc', divided: 'divided.desc', active: 'last_activity.desc' }[sort];
    const params = new URLSearchParams({ select: '*', order, limit: String(limit) });
    if (theme) params.set('theme', `eq.${theme}`);
    if (clean(q)) params.set('or', `(title.ilike.*${clean(q)}*,context.ilike.*${clean(q)}*)`);
    return this.request(`debate_feed?${params}`);
  },
  async getDebate(id) {
    const rows = await this.request(`debate_feed?id=eq.${encodeURIComponent(id)}`);
    return rows[0] ?? null;
  },
  listArguments(debateId) {
    return this.request(`argument_feed?debate_id=eq.${encodeURIComponent(debateId)}&order=created_at.asc`);
  },
  async countSince(debateId, iso) {
    const rows = await this.request(`argument_feed?select=id&debate_id=eq.${encodeURIComponent(debateId)}&created_at=gt.${encodeURIComponent(iso)}`);
    return rows.length;
  },
  activity(limit = 12) {
    return this.request(`activity_feed?limit=${limit}`);
  },
  history(debateId) {
    return this.rpc('stance_history', { p_debate: debateId });
  },
  breakdown(debateId) {
    return this.rpc('debate_breakdown', { p_debate: debateId });
  },
  async getProfile(id) {
    const rows = await this.request(`profile_public?id=eq.${encodeURIComponent(id)}`);
    return rows[0] ?? null;
  },
  leaderboard(limit = 10) {
    return this.request(`profile_public?order=deltas_received.desc,votes_received.desc&limit=${limit}`);
  },
  profileArguments(id) {
    return this.request(`argument_feed?author=eq.${encodeURIComponent(id)}&order=created_at.desc&limit=30`);
  },
  observatory() {
    return this.rpc('observatory', {});
  },
  modLog() {
    return this.request('mod_log_public?limit=40');
  },
  async myState(debateId) {
    const me = getIdentity();
    if (!me.registered) return { side: null, votes: [], deltas: [] };
    return this.rpc('my_state', { p_voter: me.id, p_secret: me.secret, p_debate: debateId });
  },
  async me() {
    const me = getIdentity();
    if (!me.registered) return { id: me.id, pseudo: me.pseudo, hue: me.hue, bio: '', role: 'member', banned: false, arguments: 0, debates: 0, votes_received: 0, deltas_received: 0 };
    return (await this.getProfile(me.id)) ?? { id: me.id, pseudo: me.pseudo, hue: me.hue, role: 'member' };
  },

  createDebate(d) {
    return this.write('create_debate', { p_author: 0, p_secret: 0, p_title: d.title, p_context: d.context, p_theme: d.theme, p_side: d.side, p_body: d.body, p_source: d.source || null, p_sensitive: Boolean(d.sensitive) });
  },
  postArgument(a) {
    return this.write('post_argument', { p_author: 0, p_secret: 0, p_debate: a.debateId, p_side: a.side, p_body: a.body, p_source: a.source || null, p_parent: a.parentId ?? null });
  },
  toggleVote(argumentId) {
    return this.write('toggle_vote', { p_voter: 0, p_secret: 0, p_argument: argumentId });
  },
  setStance(debateId, side) {
    return this.write('set_stance', { p_voter: 0, p_secret: 0, p_debate: debateId, p_side: side });
  },
  giveDelta(argumentId) {
    return this.write('give_delta', { p_voter: 0, p_secret: 0, p_argument: argumentId });
  },
  report(type, id, reason) {
    return this.write('report_content', { p_reporter: 0, p_secret: 0, p_type: type, p_id: String(id), p_reason: reason });
  },
  deleteOwn(type, id) {
    return this.write('delete_own', { p_author: 0, p_secret: 0, p_type: type, p_id: String(id) });
  },
  async updateProfile({ pseudo, bio, generation, region }) {
    const profile = await this.write('update_profile', { p_id: 0, p_secret: 0, p_pseudo: pseudo, p_bio: bio, p_generation: generation || null, p_region: region || null });
    updateIdentity({ pseudo: profile.pseudo });
    return profile;
  },
  async becomeModerator(code) {
    return this.write('become_moderator', { p_id: 0, p_secret: 0, p_code: code });
  },
  modQueue() {
    return this.write('mod_queue', { p_id: 0, p_secret: 0 });
  },
  modAction(action, type, target, note = '') {
    return this.write('mod_action', { p_id: 0, p_secret: 0, p_action: action, p_type: type, p_target: String(target), p_note: note });
  },
};

/* =========================================================== demo (localStorage) */
const DEMO_KEY = 'demo-db-v3';
const DEMO_CODE = 'HIWAR-MOD-2026';
const BAD_WORDS = /\b(idiot|moron|stupid|retard(ed)?|fuck(ing)?|bitch|bastard|asshole|cunt|connard|salope|pute|zebi|nayek|9a7ba|kahba|miboun|ya7chi|hmar|bhim)\b/i;
const HOUR = 3600e3;

async function demoDb() {
  let db = load(DEMO_KEY);
  if (db) return db;
  const { motions } = await (await fetch('data/motions.json')).json();
  const now = Date.now();
  const people = {};
  let nextArg = 1;
  db = { profiles: {}, debates: [], arguments: [], stances: {}, votes: {}, deltas: {}, reports: {}, events: [], log: [] };
  motions.forEach((m, d) => {
    const created = now - (d * 19 + 6) * HOUR;
    db.debates.push({
      id: m.id, title: m.title, context: m.context, theme: m.theme, status: m.status, summary: m.summary,
      sources: m.sources, seed_pro: m.votes.pro, seed_con: m.votes.con, seed_breakdown: m.breakdown ?? {}, sensitive: false, created_at: new Date(created).toISOString(),
      author: null, pinned: false, hidden: false, reports: 0,
    });
    for (const side of ['pro', 'con']) {
      m[side].forEach((a, k) => {
        if (!people[a.author]) {
          const id = `seed-${a.author}`;
          people[a.author] = id;
          db.profiles[id] = { id, pseudo: a.author, hue: (Object.keys(people).length * 47) % 360, bio: '', role: 'member', banned: false, created_at: new Date(created).toISOString() };
        }
        db.arguments.push({
          id: nextArg++, debate_id: m.id, parent_id: null, side, body: a.text, source_url: null, author: people[a.author],
          seed_votes: a.votes, hidden: false, reports: 0,
          created_at: new Date(created + (k * 40 + (side === 'con' ? 7 : 0)) * 60e3).toISOString(),
        });
      });
    }
  });
  db.nextArg = nextArg;
  save(DEMO_KEY, db);
  return db;
}

const persist = (db) => save(DEMO_KEY, db);
const fail = (message) => {
  throw new ApiError(message);
};
const slugify = (t) =>
  t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function meProfile(db) {
  const me = getIdentity();
  if (!db.profiles[me.id]) {
    db.profiles[me.id] = { id: me.id, pseudo: me.pseudo, hue: me.hue, bio: '', role: 'member', banned: false, created_at: new Date().toISOString() };
  }
  db.profiles[me.id].pseudo = me.pseudo;
  return db.profiles[me.id];
}

function guardWrite(db, text = '') {
  const me = meProfile(db);
  if (me.banned) fail('This device has been blocked by moderators: read-only.');
  if (BAD_WORDS.test(text)) fail('Your text contains an insult. Attack the idea, not the person.');
  return me;
}

function argView(db, a) {
  const p = db.profiles[a.author] ?? {};
  const debate = db.debates.find((d) => d.id === a.debate_id);
  return {
    ...a, author_pseudo: p.pseudo, author_hue: p.hue, author_role: p.role,
    votes: a.seed_votes + Object.values(db.votes).filter((v) => v[a.id]).length,
    deltas: Object.values(db.deltas).filter((v) => v[a.id]).length,
    replies: db.arguments.filter((r) => r.parent_id === a.id && !r.hidden).length,
    debate_title: debate?.title,
  };
}

function debateView(db, d) {
  const stances = Object.values(db.stances[d.id] ?? {});
  const pro = d.seed_pro + stances.filter((s) => s === 'pro').length;
  const con = d.seed_con + stances.filter((s) => s === 'con').length;
  const args = db.arguments.filter((a) => a.debate_id === d.id && !a.hidden);
  const recent = args.filter((a) => Date.now() - Date.parse(a.created_at) < 48 * HOUR).length;
  const events = db.events.filter((e) => e.debate_id === d.id && Date.now() - e.at < 48 * HOUR).length;
  const ageHours = (Date.now() - Date.parse(d.created_at)) / HOUR;
  const p = db.profiles[d.author] ?? {};
  return {
    ...d, author_pseudo: p.pseudo, author_hue: p.hue, author_role: p.role, pro, con,
    arguments: args.filter((a) => !a.parent_id).length, replies: args.filter((a) => a.parent_id).length,
    last_activity: args.reduce((m, a) => (a.created_at > m ? a.created_at : m), d.created_at),
    hot: (recent * 3 + events + 1) / Math.pow(ageHours + 2, 0.6),
    divided: pro + con ? 1 - Math.abs(pro - con) / (pro + con) : 0,
  };
}

function log(db, action, type, target, note = '') {
  db.log.unshift({ id: Date.now(), action, target_type: type, target_id: String(target), note, created_at: new Date().toISOString(), moderator: getIdentity().id });
  db.log = db.log.slice(0, 100);
}

const demo = {
  async listDebates({ sort = 'hot', theme = '', q = '', limit = 30 } = {}) {
    const db = await demoDb();
    const needle = q.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
    const norm = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const key = { hot: (d) => (d.pinned ? 1e9 : 0) + d.hot, new: (d) => Date.parse(d.created_at), divided: (d) => d.divided, active: (d) => Date.parse(d.last_activity) }[sort];
    return db.debates
      .filter((d) => !d.hidden && (!theme || d.theme === theme) && (!needle || norm(d.title + ' ' + d.context).includes(needle)))
      .map((d) => debateView(db, d))
      .sort((a, b) => key(b) - key(a))
      .slice(0, limit);
  },
  async getDebate(id) {
    const db = await demoDb();
    const d = db.debates.find((x) => x.id === id && !x.hidden);
    return d ? debateView(db, d) : null;
  },
  async listArguments(debateId) {
    const db = await demoDb();
    return db.arguments.filter((a) => a.debate_id === debateId && !a.hidden).map((a) => argView(db, a));
  },
  async countSince() {
    return 0;
  },
  async activity(limit = 12) {
    const db = await demoDb();
    return db.arguments
      .filter((a) => !a.hidden)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit)
      .map((a) => ({ ...argView(db, a), excerpt: a.body.slice(0, 180) }));
  },
  async history(debateId) {
    const db = await demoDb();
    const d = db.debates.find((x) => x.id === debateId);
    const days = [];
    for (let i = 13; i >= 0; i -= 1) {
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - i);
      const ev = db.events.filter((e) => e.debate_id === debateId && e.at <= end.getTime());
      days.push({
        day: end.toISOString().slice(0, 10),
        pro: d.seed_pro + ev.reduce((s, e) => s + e.dp, 0),
        con: d.seed_con + ev.reduce((s, e) => s + e.dc, 0),
      });
    }
    return days;
  },
  async breakdown(debateId) {
    const db = await demoDb();
    const d = db.debates.find((x) => x.id === debateId);
    const g = Object.fromEntries(Object.entries(d?.seed_breakdown ?? {}).map(([k, [p, c]]) => [k, { generation: k, pro: p, con: c }]));
    const regions = {};
    for (const [voter, side] of Object.entries(db.stances[debateId] ?? {})) {
      const p = db.profiles[voter];
      if (p?.generation) (g[p.generation] ??= { generation: p.generation, pro: 0, con: 0 })[side] += 1;
      if (p?.region) (regions[p.region] ??= { region: p.region, pro: 0, con: 0 })[side] += 1;
    }
    const order = ['genz', 'millennial', 'genx', 'senior'];
    return { generations: order.filter((k) => g[k]).map((k) => g[k]), regions: Object.values(regions) };
  },
  async getProfile(id) {
    const db = await demoDb();
    const p = db.profiles[id];
    if (!p) return null;
    const mine = db.arguments.filter((a) => a.author === id && !a.hidden).map((a) => argView(db, a));
    return {
      ...p, arguments: mine.length, debates: db.debates.filter((d) => d.author === id && !d.hidden).length,
      votes_received: mine.reduce((s, a) => s + a.votes, 0), deltas_received: mine.reduce((s, a) => s + a.deltas, 0),
    };
  },
  async leaderboard(limit = 10) {
    const db = await demoDb();
    const all = await Promise.all(Object.keys(db.profiles).map((id) => this.getProfile(id)));
    return all.sort((a, b) => b.deltas_received - a.deltas_received || b.votes_received - a.votes_received).slice(0, limit);
  },
  async profileArguments(id) {
    const db = await demoDb();
    return db.arguments.filter((a) => a.author === id && !a.hidden).map((a) => argView(db, a)).reverse();
  },
  async observatory() {
    const db = await demoDb();
    const feed = db.debates.filter((d) => !d.hidden).map((d) => debateView(db, d));
    const args = db.arguments.filter((a) => !a.hidden).map((a) => argView(db, a));
    const themes = {};
    for (const d of feed) {
      themes[d.theme] ??= { theme: d.theme, debates: 0, pro: 0, con: 0, contributions: 0 };
      Object.assign(themes[d.theme], {
        debates: themes[d.theme].debates + 1, pro: themes[d.theme].pro + d.pro, con: themes[d.theme].con + d.con,
        contributions: themes[d.theme].contributions + d.arguments + d.replies,
      });
    }
    const shifts = feed.map((d) => {
      const n = args.filter((a) => a.debate_id === d.id).reduce((s, a) => s + a.deltas, 0);
      return { id: d.id, title: d.title, mind_changes: n, rate: Math.round((n / Math.max(d.pro + d.con, 1)) * 1e4) / 100, divided: d.divided };
    });
    return {
      totals: {
        debates: feed.length, arguments: args.filter((a) => !a.parent_id).length, rebuttals: args.filter((a) => a.parent_id).length,
        participants: Object.keys(db.profiles).length, opinions: feed.reduce((s, d) => s + d.pro + d.con, 0),
        mind_changes: args.reduce((s, a) => s + a.deltas, 0), with_source: args.filter((a) => a.source_url).length,
      },
      themes: Object.values(themes),
      convincing: [...args].sort((a, b) => b.deltas - a.deltas || b.votes - a.votes).slice(0, 8).map((a) => ({ ...a, excerpt: a.body.slice(0, 220) })),
      shifts: shifts.sort((a, b) => b.mind_changes - a.mind_changes || b.divided - a.divided).slice(0, 8),
      divided: [...feed].sort((a, b) => b.divided - a.divided).slice(0, 5),
      generation_gap: feed.filter((d) => d.seed_breakdown?.genz).map((d) => {
        const b = d.seed_breakdown;
        const genz = Math.round((100 * b.genz[0]) / (b.genz[0] + b.genz[1]));
        const older = Math.round((100 * (b.genx[0] + b.senior[0])) / (b.genx[0] + b.genx[1] + b.senior[0] + b.senior[1]));
        return { id: d.id, title: d.title, genz_pro: genz, older_pro: older, gap: Math.abs(genz - older) };
      }).sort((a, b) => b.gap - a.gap).slice(0, 6),
      generated_at: new Date().toISOString(),
    };
  },
  async modLog() {
    const db = await demoDb();
    return db.log.map((l) => {
      const d = db.debates.find((x) => x.id === l.target_id) ?? db.debates.find((x) => x.id === db.arguments.find((a) => String(a.id) === l.target_id)?.debate_id);
      const m = db.profiles[l.moderator] ?? {};
      return { ...l, moderator_pseudo: m.pseudo, moderator_hue: m.hue, debate_title: d?.title, debate_id: d?.id };
    });
  },
  async myState(debateId) {
    const db = await demoDb();
    const me = getIdentity().id;
    const ids = new Set(db.arguments.filter((a) => a.debate_id === debateId).map((a) => a.id));
    return {
      side: db.stances[debateId]?.[me] ?? null,
      votes: Object.keys(db.votes[me] ?? {}).map(Number).filter((id) => ids.has(id)),
      deltas: Object.keys(db.deltas[me] ?? {}).map(Number).filter((id) => ids.has(id)),
    };
  },
  async me() {
    const db = await demoDb();
    meProfile(db);
    persist(db);
    return this.getProfile(getIdentity().id);
  },

  async createDebate({ title, context, theme, side, body, source, sensitive }) {
    const db = await demoDb();
    const me = guardWrite(db, `${title} ${context} ${body}`);
    if (!title.trim().endsWith('?')) fail('A motion is phrased as a question (end it with "?").');
    if (db.debates.filter((d) => d.author === me.id && Date.now() - Date.parse(d.created_at) < HOUR).length >= 3) {
      fail('Slow down! Too many posts in a short time, try again in a few minutes.');
    }
    let id = slugify(title);
    if (db.debates.some((d) => d.id === id)) id = `${id.slice(0, 52)}-${Math.random().toString(36).slice(2, 8)}`;
    db.debates.push({ id, title: title.trim(), context: context.trim(), theme, status: 'open', summary: '', sources: [], seed_pro: 0, seed_con: 0, seed_breakdown: {}, sensitive: Boolean(sensitive), created_at: new Date().toISOString(), author: me.id, pinned: false, hidden: false, reports: 0 });
    if (body?.trim()) {
      db.arguments.push({ id: db.nextArg++, debate_id: id, parent_id: null, side, body: body.trim(), source_url: source || null, author: me.id, seed_votes: 0, hidden: false, reports: 0, created_at: new Date().toISOString() });
      (db.stances[id] ??= {})[me.id] = side;
      db.events.push({ debate_id: id, dp: side === 'pro' ? 1 : 0, dc: side === 'con' ? 1 : 0, at: Date.now() });
    }
    persist(db);
    return id;
  },
  async postArgument({ debateId, side, body, source, parentId }) {
    const db = await demoDb();
    const me = guardWrite(db, body);
    const debate = db.debates.find((d) => d.id === debateId);
    if (!debate || debate.status === 'closed') fail('This debate is closed.');
    if (!parentId && body.trim().length < 80) fail('An argument must be at least 80 characters.');
    if (body.trim().length < 20) fail('A rebuttal must be at least 20 characters.');
    const recent = db.arguments.filter((a) => a.author === me.id && Date.now() - Date.parse(a.created_at) < 10 * 60e3).length;
    if (recent >= 8) fail('Slow down! Too many posts in a short time, try again in a few minutes.');
    const parent = parentId ? db.arguments.find((a) => a.id === parentId) : null;
    const arg = {
      id: db.nextArg++, debate_id: debateId, parent_id: parent?.id ?? null, side: parent ? (parent.side === 'pro' ? 'con' : 'pro') : side,
      body: body.trim(), source_url: source || null, author: me.id, seed_votes: 0, hidden: false, reports: 0, created_at: new Date().toISOString(),
    };
    db.arguments.push(arg);
    persist(db);
    return argView(db, arg);
  },
  async toggleVote(argumentId) {
    const db = await demoDb();
    const me = guardWrite(db);
    const arg = db.arguments.find((a) => a.id === argumentId);
    if (arg.author === me.id) fail('You cannot vote for your own argument.');
    const mine = (db.votes[me.id] ??= {});
    const voted = !mine[argumentId];
    if (voted) mine[argumentId] = true;
    else delete mine[argumentId];
    persist(db);
    return { voted, votes: argView(db, arg).votes };
  },
  async setStance(debateId, side) {
    const db = await demoDb();
    const me = guardWrite(db);
    const debate = db.debates.find((d) => d.id === debateId);
    if (debate.status === 'closed') fail('This debate is closed: votes are frozen.');
    const map = (db.stances[debateId] ??= {});
    const old = map[me.id] ?? null;
    if (old !== side) {
      if (side) map[me.id] = side;
      else delete map[me.id];
      db.events.push({ debate_id: debateId, dp: (side === 'pro') - (old === 'pro'), dc: (side === 'con') - (old === 'con'), at: Date.now() });
    }
    persist(db);
    const view = debateView(db, debate);
    return { side, pro: view.pro, con: view.con };
  },
  async giveDelta(argumentId) {
    const db = await demoDb();
    const me = guardWrite(db);
    const arg = db.arguments.find((a) => a.id === argumentId);
    if (arg.author === me.id) fail('You cannot convince yourself.');
    (db.deltas[me.id] ??= {})[argumentId] = true;
    persist(db);
    await this.setStance(arg.debate_id, arg.side);
    const fresh = await demoDb();
    return { deltas: argView(fresh, fresh.arguments.find((a) => a.id === argumentId)).deltas, side: arg.side };
  },
  async report(type, id, reason) {
    const db = await demoDb();
    const me = guardWrite(db);
    const key = `${type}:${id}`;
    (db.reports[key] ??= {})[me.id] = reason;
    // Demo: one device stands for the community, so one report counts as the third.
    const n = Math.max(3, Object.keys(db.reports[key]).length);
    const target = type === 'argument' ? db.arguments.find((a) => String(a.id) === String(id)) : db.debates.find((d) => d.id === id);
    target.reports = n;
    target.hidden = n >= 3;
    persist(db);
    return { reports: n, hidden: target.hidden };
  },
  async deleteOwn(type, id) {
    const db = await demoDb();
    const me = getIdentity().id;
    const target = type === 'argument' ? db.arguments.find((a) => String(a.id) === String(id)) : db.debates.find((d) => d.id === id);
    if (target?.author !== me) return false;
    target.hidden = true;
    persist(db);
    return true;
  },
  async updateProfile({ pseudo, bio, generation, region }) {
    const db = await demoDb();
    const me = guardWrite(db, `${pseudo} ${bio}`);
    if (Object.values(db.profiles).some((p) => p.id !== me.id && p.pseudo.toLowerCase() === pseudo.trim().toLowerCase())) fail('This username is already taken.');
    updateIdentity({ pseudo: pseudo.trim() });
    Object.assign(me, { pseudo: pseudo.trim(), bio: bio.trim(), generation: generation || null, region: region || null });
    persist(db);
    return this.getProfile(me.id);
  },
  async becomeModerator(code) {
    const db = await demoDb();
    const me = guardWrite(db);
    if (code.trim().toUpperCase() !== DEMO_CODE) fail('Invalid moderator code.');
    me.role = 'moderator';
    log(db, 'new_moderator', 'profile', me.id);
    persist(db);
    return this.getProfile(me.id);
  },
  async modQueue() {
    const db = await demoDb();
    if (meProfile(db).role !== 'moderator') fail('Moderators only.');
    const reasons = (key) => Object.values(db.reports[key] ?? {});
    const items = [
      ...db.arguments.filter((a) => a.reports > 0).map((a) => {
        const p = db.profiles[a.author] ?? {};
        return { target_type: 'argument', target_id: String(a.id), content: a.body, side: a.side, hidden: a.hidden, reports: a.reports, created_at: a.created_at, debate_id: a.debate_id, debate_title: db.debates.find((d) => d.id === a.debate_id)?.title, author_pseudo: p.pseudo, author_id: p.id, author_banned: p.banned, reasons: reasons(`argument:${a.id}`) };
      }),
      ...db.debates.filter((d) => d.reports > 0).map((d) => {
        const p = db.profiles[d.author] ?? {};
        return { target_type: 'debate', target_id: d.id, content: d.title, side: null, hidden: d.hidden, reports: d.reports, created_at: d.created_at, debate_id: d.id, debate_title: d.title, author_pseudo: p.pseudo, author_id: p.id, author_banned: p.banned, reasons: reasons(`debate:${d.id}`) };
      }),
    ];
    return items.sort((a, b) => b.reports - a.reports);
  },
  async modAction(action, type, target, note = '') {
    const db = await demoDb();
    if (meProfile(db).role !== 'moderator') fail('Moderators only.');
    const find = () => (type === 'argument' ? db.arguments.find((a) => String(a.id) === String(target)) : db.debates.find((d) => d.id === target));
    if (['hide', 'restore', 'dismiss'].includes(action)) {
      const t = find();
      t.hidden = action === 'hide';
      if (action !== 'hide') {
        t.reports = 0;
        delete db.reports[`${type}:${target}`];
      }
    } else if (['close', 'reopen'].includes(action)) find().status = action === 'close' ? 'closed' : 'open';
    else if (['pin', 'unpin'].includes(action)) find().pinned = action === 'pin';
    else if (action === 'summary') find().summary = note.trim();
    else if (['ban', 'unban'].includes(action)) {
      if (target === getIdentity().id) fail('You cannot block yourself.');
      const p = db.profiles[target];
      if (p && p.role !== 'moderator') p.banned = action === 'ban';
    } else fail('Unknown action.');
    log(db, action, type, target, action === 'summary' ? '' : note);
    persist(db);
    return true;
  },
};

export const api = MODE === 'online' ? online : demo;

/** Reset the local demo database (used by the "Reset demo" button). */
export function resetDemo() {
  save(DEMO_KEY, null);
}
