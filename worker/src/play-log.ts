/**
 * 小遊戲遊玩紀錄：誰（登入同仁／訪客）在什麼時候玩了哪一款、玩了多久。
 * 存在 MinigameBoard 的獨立實例 'playlog'（SQLite），不進 JSON 快照、不進 Git。
 * 時長由前端 assets/play-log.js 累計（畫面看得到、而且 60 秒內有操作才算），伺服器用真實經過時間擋住灌水。
 */
export const PLAY_GAMES: Record<string, string> = {
  merge: '辦公室翻身記', heads: '頭頭是道', toss: '辦公室丟鼠大賽', fps: '椅戰到底', kart: '辦公椅甩尾王', duel: '辦公室對決',
  hoops: '廢紙投籃 3D', deadline: '截稿倒數 2', exp: '設計部遠征隊', soccer: '大顆足球賽', vent: '出氣擂台',
  // 年貨大街每一款分開記；newyear 是在大街上逛（2026-12-29 以前整條街都記在這一項）
  newyear: '年貨大街・逛大街', 'ny-rain': '年貨大街・整點紅包雨', 'ny-sheep': '年貨大街・羊羊疊疊樂', 'ny-beast': '年貨大街・年獸來襲', 'ny-grab': '年貨大街・搶紅包', 'ny-dish': '年貨大街・年夜飯搶菜', 'ny-tile': '年貨大街・麻將消消樂',
  'ny-pin': '年貨大街・綿羊彈珠台', 'ny-poke': '年貨大街・戳戳樂', 'ny-ring': '年貨大街・套圈圈', 'ny-scoop': '年貨大街・撈元寶', 'ny-rich': '年貨大街・年貨大亨', 'ny-herd': '年貨大街・走春牧羊'
};
/** 篩選用的合併項目 */
export const PLAY_GROUPS: Record<string, { title: string; games: string[] }> = { 'ny-all': { title: '年貨大街（全部）', games: Object.keys(PLAY_GAMES).filter(id => id === 'newyear' || id.startsWith('ny-')) } };
export const PLAY_LIMITS = { retentionDays: 365, perIpHour: 600, maxSecs: 12 * 3600, firstBeatSecs: 90, graceSecs: 15, onlineMs: 90_000, recent: 300 };
/** 受歡迎指數：人數 40%、總時長 40%、次數 20%，各自和最高的那款比（最高＝100） */
export const PLAY_SCORE = { players: 0.4, secs: 0.4, plays: 0.2 };
export const PLAY_RANGES = [1, 7, 30, 90, 365];

const DAY = 86_400_000, TZ = 8 * 3600_000;
const HEX32 = /^[0-9a-f]{32}$/;
type Sql = SqlStorage;
export type PlayBeat = { sid: string; game: string; device: string; secs: number; touch: boolean };

export function createPlayTable(sql: Sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS plays (sid TEXT PRIMARY KEY, game TEXT NOT NULL, account TEXT NOT NULL, device TEXT NOT NULL, touch INTEGER NOT NULL,
    started_at INTEGER NOT NULL, last_at INTEGER NOT NULL, secs INTEGER NOT NULL, ip_hash TEXT NOT NULL)`);
  sql.exec('CREATE INDEX IF NOT EXISTS idx_plays_started ON plays(started_at)');
}

export function cleanBeat(raw: Record<string, unknown>): PlayBeat | null {
  const sid = String(raw.sid ?? ''), device = String(raw.device ?? ''), game = String(raw.game ?? ''), secs = Math.floor(Number(raw.secs));
  if (!HEX32.test(sid) || !HEX32.test(device) || !Object.hasOwn(PLAY_GAMES, game) || !Number.isFinite(secs) || secs < 1) return null;
  return { sid, device, game, secs: Math.min(secs, PLAY_LIMITS.maxSecs), touch: raw.touch === true };
}

/** 記一次心跳。account 是伺服器驗證過的登入名（訪客為空字串）。同一段重送只會取較大的時長。 */
export function recordBeat(sql: Sql, beat: PlayBeat, account: string, ipHash: string, now: number): { status: number; error?: string } {
  const old = sql.exec<{ game: string; account: string; started_at: number; secs: number }>('SELECT game, account, started_at, secs FROM plays WHERE sid = ?', beat.sid).toArray()[0];
  if (old) {
    if (old.game !== beat.game) return { status: 409, error: 'session' };
    const secs = Math.max(old.secs, Math.min(beat.secs, Math.floor((now - old.started_at) / 1000) + PLAY_LIMITS.graceSecs));
    // 登入同仁不留裝置碼，同一台裝置的訪客紀錄就不會被連回本人
    const who = old.account || account;
    sql.exec("UPDATE plays SET secs = ?, last_at = ?, account = ?, device = CASE WHEN ? != '' THEN '' ELSE device END WHERE sid = ?", secs, now, who, who, beat.sid);
    return { status: 200 };
  }
  const recent = sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM plays WHERE started_at > ? AND ip_hash = ?', now - 3600_000, ipHash).one().n;
  if (recent >= PLAY_LIMITS.perIpHour) return { status: 429, error: 'rate' };
  const secs = Math.min(beat.secs, PLAY_LIMITS.firstBeatSecs);
  sql.exec('INSERT INTO plays (sid, game, account, device, touch, started_at, last_at, secs, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    beat.sid, beat.game, account, account ? '' : beat.device, beat.touch ? 1 : 0, now - secs * 1000, now, secs, ipHash);
  return { status: 200 };
}

export function purgePlays(sql: Sql, now: number) {
  sql.exec('DELETE FROM plays WHERE started_at < ?', now - PLAY_LIMITS.retentionDays * DAY);
}

const WHO = "CASE WHEN account != '' THEN 'a:' || account ELSE 'g:' || device END";
const dayStart = (t: number) => Math.floor((t + TZ) / DAY) * DAY - TZ;
const dayText = (t: number) => new Date(t + TZ).toISOString().slice(0, 10);

/** 後台統計。range＝最近幾天（含今天，台北時間）；game／who 可再篩選。 */
export function playStats(sql: Sql, req: { days?: unknown; game?: unknown; who?: unknown }, now: number) {
  const days = PLAY_RANGES.includes(Number(req.days)) ? Number(req.days) : 30;
  const game = Object.hasOwn(PLAY_GAMES, String(req.game)) || Object.hasOwn(PLAY_GROUPS, String(req.game)) ? String(req.game) : '';
  const only = PLAY_GROUPS[game]?.games || [game];
  const who = req.who === 'staff' || req.who === 'guest' ? req.who : '';
  const from = dayStart(now) - (days - 1) * DAY;
  const base = (since: number, until: number, withGame = true): [string, unknown[]] => {
    const cond = ['started_at >= ?', 'started_at < ?'], args: unknown[] = [since, until];
    if (withGame && game) { cond.push(`game IN (${only.map(() => '?').join(', ')})`); args.push(...only); }
    if (who) cond.push(who === 'staff' ? "account != ''" : "account = ''");
    return [cond.join(' AND '), args];
  };
  const rows = (q: string, args: unknown[]) => sql.exec<Record<string, any>>(q, ...args as any[]).toArray();
  const SUM = `COUNT(*) AS plays, COALESCE(SUM(secs), 0) AS secs, COUNT(DISTINCT ${WHO}) AS players,
    COUNT(DISTINCT CASE WHEN account != '' THEN account END) AS staff, COUNT(DISTINCT CASE WHEN account = '' THEN device END) AS guests`;
  const [now1, now1Args] = base(from, now + DAY), [prev, prevArgs] = base(from - days * DAY, from), [all, allArgs] = base(from, now + DAY, false);
  const label = (key: string) => key.startsWith('a:') ? { name: key.slice(2), guest: false } : { name: '訪客 #' + key.slice(-4), guest: true };

  // 各遊戲比較不套用「遊戲」篩選，才能一直看到全部排名
  const again = new Map(rows(`SELECT game, COUNT(*) AS n FROM (SELECT game, ${WHO} AS who FROM plays WHERE ${all}
    GROUP BY game, who HAVING COUNT(DISTINCT CAST((started_at + ${TZ}) / ${DAY} AS INTEGER)) > 1) GROUP BY game`, allArgs).map(r => [r.game, r.n]));
  const raw = rows(`SELECT game, ${SUM}, MAX(last_at) AS last FROM plays WHERE ${all} GROUP BY game`, allArgs);
  const top = (k: string) => Math.max(1, ...raw.map(r => r[k]));
  const tp = top('players'), ts = top('secs'), tn = top('plays');
  const games = Object.keys(PLAY_GAMES).map(id => {
    const r = raw.find(x => x.game === id) || { plays: 0, secs: 0, players: 0, staff: 0, guests: 0, last: 0 };
    return {
      id, title: PLAY_GAMES[id], plays: r.plays, secs: r.secs, players: r.players, staff: r.staff, guests: r.guests, last: r.last, returning: again.get(id) || 0,
      score: Math.round(100 * (PLAY_SCORE.players * r.players / tp + PLAY_SCORE.secs * r.secs / ts + PLAY_SCORE.plays * r.plays / tn))
    };
  }).sort((a, b) => b.score - a.score || b.secs - a.secs);

  // 每人 × 每款，前端再彙總成每人一列、點開看各遊戲
  const people = new Map<string, { name: string; guest: boolean; plays: number; secs: number; last: number; games: Array<{ id: string; plays: number; secs: number }> }>();
  for (const r of rows(`SELECT ${WHO} AS who, game, COUNT(*) AS plays, SUM(secs) AS secs, MAX(last_at) AS last FROM plays WHERE ${now1} GROUP BY who, game ORDER BY secs DESC`, now1Args)) {
    const p = people.get(r.who) || { ...label(r.who), plays: 0, secs: 0, last: 0, games: [] };
    p.plays += r.plays; p.secs += r.secs; p.last = Math.max(p.last, r.last); p.games.push({ id: r.game, plays: r.plays, secs: r.secs });
    people.set(r.who, p);
  }
  const byDay = new Map(rows(`SELECT CAST((started_at + ${TZ}) / ${DAY} AS INTEGER) AS d, COUNT(*) AS plays, SUM(secs) AS secs, COUNT(DISTINCT ${WHO}) AS players
    FROM plays WHERE ${now1} GROUP BY d`, now1Args).map(r => [r.d * DAY - TZ, r]));
  const daily = Array.from({ length: days }, (_, i) => { const t = from + i * DAY, r = byDay.get(t); return { day: dayText(t), plays: r?.plays || 0, secs: r?.secs || 0, players: r?.players || 0 }; });
  const hours = Array.from({ length: 24 }, () => ({ plays: 0, secs: 0 }));
  for (const r of rows(`SELECT CAST(((started_at + ${TZ}) % ${DAY}) / 3600000 AS INTEGER) AS h, COUNT(*) AS plays, SUM(secs) AS secs FROM plays WHERE ${now1} GROUP BY h`, now1Args)) hours[r.h] = { plays: r.plays, secs: r.secs };
  const recent = rows(`SELECT ${WHO} AS who, game, touch, started_at, last_at, secs FROM plays WHERE ${now1} ORDER BY started_at DESC LIMIT ${PLAY_LIMITS.recent}`, now1Args)
    .map(r => ({ ...label(r.who), game: r.game, touch: !!r.touch, at: r.started_at, secs: r.secs, online: now - r.last_at < PLAY_LIMITS.onlineMs }));
  return {
    ok: true, days, game, who, from: dayText(from), titles: PLAY_GAMES, groups: Object.fromEntries(Object.entries(PLAY_GROUPS).map(([id, g]) => [id, g.title])), weights: PLAY_SCORE,
    since: sql.exec<{ t: number | null }>('SELECT MIN(started_at) AS t FROM plays').one().t || 0,
    total: rows(`SELECT ${SUM} FROM plays WHERE ${now1}`, now1Args)[0], previous: rows(`SELECT ${SUM} FROM plays WHERE ${prev}`, prevArgs)[0],
    games, people: [...people.values()].sort((a, b) => b.secs - a.secs).slice(0, 500), daily, hours, recent
  };
}
