// 真實走路的計步與定位：正常走、慢走、放口袋、站著、搖手機、搭車、收起手機
import { Counter, Compass, awayWalk } from './herd-walk.js';
let bad = 0; const ok = (v, n) => { if (!v) { bad++; console.error('✗ ' + n); } };
/** hz 步頻、amp 晃動大小（m/s²）、sec 幾秒；回傳數到幾步 */
const run = (hz, amp, sec, noise = .3, f = 60, c = new Counter(), t0 = 0) => { let s = 7; const r = () => ((s = s * 16807 % 2147483647) / 2147483647 - .5) * 2; for (let i = 0; i < sec * f; i++) { const t = i / f, w = Math.sin(t * hz * 2 * Math.PI) * amp + Math.sin(t * hz * 4 * Math.PI + 1) * amp * .35; c.feed(r() * noise, 3 + r() * noise, 9.3 + w + r() * noise, t0 + t * 1000); } return c; };
for (const [hz, amp, n] of [[1.8, 2.2, '正常走'], [1.4, 1.5, '慢走'], [2.2, 4, '快走'], [1.8, 6, '放口袋']]) for (const f of [60, 30]) { const c = run(hz, amp, 60, .3, f), e = c.steps / (hz * 60); ok(e > .93 && e < 1.05, `${n} ${f}Hz 步數 ${c.steps}/${hz * 60}`); }
ok(run(1.8, 0, 60).steps === 0, '站著不算'); ok(run(5, 9, 30).steps < 5, `搖手機不算 ${run(5, 9, 30).steps}`); ok(run(3, 30, 30).steps < 5, '用力甩不算');
{ const c = run(1.8, 2.2, 10); ok(c.walking(10000), '走路中'); run(1.8, 0, 1.2, .3, 60, c, 10000); ok(!c.walking(11200), '停下一秒內就停'); ok(Math.abs(c.speed - 1.26) < .15, `速度 ${c.speed.toFixed(2)}`); }
const at = (n, e, t, x = {}) => ({ lat: 25.04 + n / 111195, lon: 121.55 + e / (111195 * Math.cos(25.04 * Math.PI / 180)), acc: 10, speed: 0, heading: null, t, ...x });
{ const c = new Compass(); let m = 0; for (let i = 0; i <= 60; i++) m += c.fix(at(0, i * 1.3, i * 1000)); ok(Math.abs(m - 78) < 12 && Math.abs(c.dir - Math.PI / 2) < .05 && !c.riding(60000), `往東走 ${m.toFixed(0)}`); }
{ const c = new Compass(); let m = 0; for (let i = 0; i <= 120; i++) m += c.fix(at(Math.sin(i * 1.7) * 3, Math.cos(i * 2.3) * 3, i * 1000)); ok(m < 1, `站著定位飄動不算 ${m}`); }
{ const c = new Compass(); let m = 0; for (let i = 0; i <= 30; i++) m += c.fix(at(i * 11, 0, i * 1000, { speed: 11 })); ok(m === 0 && c.riding(30000) && !c.riding(43000), '搭車不算'); }
ok(Math.abs(awayWalk(at(0, 0, 0), at(300, 0, 300000)) - 300) < 2, '收起手機走 300 公尺'); ok(!awayWalk(at(0, 0, 0), at(5000, 0, 600000)), '收起手機搭車不算'); ok(!awayWalk(at(0, 0, 0), at(20, 0, 600000)), '飄一點不算');
console.log(bad ? `herd-walk ${bad} 項失敗` : 'herd-walk ok'); process.exit(bad ? 1 : 0);
