// 山頂老夜市四個攤位給 main.js 用的對照表：名稱、說明、上方資訊列、結算。遊戲畫面在 pin/poke/ring/scoop.js。
import { startPin, loadPin } from './pin.js?v=22';
import { startPoke, loadPoke } from './poke.js?v=22';
import { startRing, loadRing } from './ring.js?v=22';
import { startScoop, loadScoop } from './scoop.js?v=22';
import { pinWord } from './pin-logic.js?v=22';
import { pokeWord } from './poke-logic.js?v=22';
import { ringWord } from './ring-logic.js?v=22';
import { scoopWord } from './scoop-logic.js?v=22';
const im = (k, n) => `<img src="art/${k}/${n}.webp?v=1" alt="">`, li = (pics, text) => `<li><span>${pics}</span><div>${text}</div></li>`, arrow = d => `<svg viewBox="0 0 48 34"><path d="${d}"/></svg>`, sec = g => String(Math.ceil(g.t));
/* how 說明、clock 上方數字、hearts 要不要顯示剩幾個、stats 結算三格、send 交雲端的附加數字、rest 暫停時的一句話 */
export const BOOTH = {
  pin: {
    name: '綿羊彈珠台', load: loadPin, start: startPin, ar: '760/377', wait: '羊群就位中…', go: '開彈', again: '再來一局', tip: '點亮恭喜發財，三隻羊一起上', word: pinWord,
    how: li(im('pin', 'plunger'), '<b>往下拉再放開</b>，把羊彈出去<br>力道剛好會直接進福袋') + li(im('pin', 'bat'), '點<b>左邊、右邊</b>打擋板<br>電腦按 <b>A</b>、<b>D</b>，空白鍵拉弓') + li(im('pin', 'gong') + im('pin', 'crack'), '連續撞<b>銅鑼、大鼓、鞭炮</b>分數越疊越高') + li('<i class="ltr">恭</i><i class="ltr">喜</i>', '點亮<b>恭喜發財</b>：三隻羊同時跑<br>分數 <b>×2</b>') + li(im('pin', 'gold') + im('pin', 'bomb'), '<b>金羊</b>分數 ×3，<b>爆炸羊</b>撞 7 下會爆'),
    clock: g => String(Math.max(0, g.left)), stats: g => [[g.stat.hits, '撞了幾下'], [g.stat.sets, '恭喜發財'], [g.stat.holes, '進洞次數']], send: g => ({ combo: g.best, count: g.stat.sets }), rest: g => `還有 ${g.left} 隻羊`, sub: r => `恭喜發財 ${r.count} 次`,
  },
  poke: {
    name: '戳戳樂', load: loadPoke, start: startPoke, ar: '760/477', wait: '老闆擺獎品中…', go: '開戳', again: '再戳一次', tip: '兩個一樣、連得起來就消掉', word: pokeWord,
    how: li(im('poke', 'p1') + im('poke', 'p3'), '點一下<b>戳破色紙</b>，看裡面是什麼') + li(im('poke', 'duck') + im('poke', 'duck'), '點<b>兩個一樣的</b>就消掉，清光過關') + li(arrow('M6 28V8h36v20'), '中間要<b>連得過去</b>：走空格或外圍<br>最多<b>轉兩個彎</b>') + li(im('poke', 'p2') + im('poke', 'ingot'), '每 5 關一次<b>加分關</b>：翻牌配對<br>剩幾秒，後面 5 關<b>每關多幾秒</b>') + li(im('poke', 'sheep') + im('poke', 'cracker'), '<b>羊羊</b>多 3 秒，<b>鞭炮</b>炸開全部色紙'),
    clock: g => g.mode === 'offer' || g.mode === 'gain' ? '–' : sec(g), stats: g => [[g.level, '打到第幾關'], [g.stat.sets, '消了幾對'], [g.best, '最長連消']], send: g => ({ combo: g.best, count: g.stat.sets }), rest: g => `第 ${g.level} 關，剩 ${sec(g)} 秒`, sub: r => `最多消 ${r.count} 對`,
  },
  ring: {
    name: '套圈圈', load: loadRing, start: startRing, ar: '760/488', wait: '老闆擺獎品中…', go: '開丟', again: '再丟一輪', tip: '越後面越值錢，最後一排有大元寶', word: ringWord,
    how: li(arrow('M36 19a12 9 0 1 1-4-8M33 3v9h-9'), '按住<b>畫圈</b>蓄旋轉，再<b>往上甩</b><br>順時針右彎，逆時針左彎') + li(arrow('M10 30C12 14 22 8 38 8M30 2l9 6-8 7'), '轉越多越彎，最多 <b>×1.6</b> 分<br>甩越長丟越遠') + li(im('ring', 'ingot') + im('ring', 'cat'), '獎品會走，越後面越值錢<br>電腦按 <b>Q</b>、<b>E</b> 旋轉，空白鍵丟') + li(im('ring', 'pine'), '套到<b>鳳梨</b>旺來，多送 2 個圈<br>連中 4 個也送一個') + li(im('ring', 'bomb'), '<b>炸彈別套</b>，會扣 200 分'),
    clock: g => String(g.rings), stats: g => [[g.stat.hits, '套中幾個'], [g.best, '最長連中'], [g.stat.spin, '旋轉命中']], send: g => ({ combo: g.best, count: g.stat.hits }), rest: g => `還有 ${g.rings} 個圈`, sub: r => `最多套中 ${r.count} 個`,
  },
  scoop: {
    name: '撈元寶', load: loadScoop, start: startScoop, ar: '760/519', wait: '放魚下水中…', go: '開撈', again: '再撈一次', tip: '紙網泡太久會破，見好就收', word: scoopWord, nets: true,
    how: li(im('scoop', 'net1'), '<b>按住</b>把網放下水，<b>放開</b>撈起來') + li(im('scoop', 'net2'), '紙泡在水裡會<b>慢慢爛</b>，移動越快越傷<br>共 3 支網、60 秒') + li(im('scoop', 'ingot') + im('scoop', 'red'), '一網撈<b>越多個</b>倍數越高，太重會破') + li(im('scoop', 'crab') + im('scoop', 'lotus'), '<b>螃蟹</b>會夾破紙，<b>蓮花</b>幫你補紙'),
    clock: sec, stats: g => [[g.stat.got, '撈到幾個'], [g.stat.most, '一網最多'], [g.stat.koi, '錦鯉幾條']], send: g => ({ combo: g.stat.most, count: g.stat.got }), rest: g => `剩 ${sec(g)} 秒、${g.nets} 支網`, sub: r => `最多撈 ${r.count} 個`,
  },
};
