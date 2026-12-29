/** 年貨大街各款遊戲接進同一套「開場 start／交成績 save／讀排行」流程的對照表。新增一款就加一列。 */
import { BEAST_BOARD_KEY, beastDue, beastPool, beastRows, beastRunsKey, closeBeast, type BeastBoard } from './newyear-beast';
import { closeGrab, DISH_BOARD_KEY, DISH_LIMITS, dishRunsKey, GRAB_BOARD_KEY, grabRows, grabRunsKey, type GrabBoard } from './newyear-grab';
import { closeFair, FAIR_LIMITS, fairBoardKey, fairRows, fairRunsKey, type FairBoard } from './newyear-fair';
import { closeRain, RAIN_BOARD_KEY, rainRows, rainRunsKey, type RainBoard, type RainRun } from './newyear-rain';
import { closeTile, TILE_BOARD_KEY, tileRows, tileRunsKey, type TileBoard } from './newyear-tile';
import { closeSheep, SHEEP_BOARD_KEY, sheepRows, sheepRunsKey, type SheepBoard } from './newyear-sheep';

export type NewyearBoard = Record<string, { lastRun: string }>;
type Done = { ok: false; error: string } | { ok: true; run: RainRun; runs: RainRun[]; record: boolean; player: { lastRun: string } };
type Game = {
  gold: string; boardKey: string; runsKey: (holder: string) => string;
  close: (board: NewyearBoard, holder: string, runs: RainRun[] | undefined, payload: Record<string, unknown>, now: number) => Done;
  rows: (board: NewyearBoard, hidden: string[], now: number) => unknown[];
  extra?: (board: NewyearBoard, holder: string, now: number) => Record<string, unknown>;
};
/** 山頂老夜市四款規則相同，只有上限不同 */
const fair = (game: string): Game => ({ gold: game, boardKey: fairBoardKey(game), runsKey: fairRunsKey(game), close: (b, h, r, p, n) => closeFair((b as FairBoard)[h], r, p, n, FAIR_LIMITS[game]), rows: (b, hid, n) => fairRows(b as FairBoard, hid, n) });
export const NEWYEAR_GAMES: Record<string, Game> = {
  newyearPin: fair('pin'), newyearPoke: fair('poke'), newyearRing: fair('ring'), newyearScoop: fair('scoop'),
  newyearRain: { gold: 'rain', boardKey: RAIN_BOARD_KEY, runsKey: rainRunsKey, close: (b, h, r, p, n) => closeRain((b as RainBoard)[h], r, p, n), rows: (b, hid, n) => rainRows(b as RainBoard, hid, n) },
  newyearSheep: { gold: 'sheep', boardKey: SHEEP_BOARD_KEY, runsKey: sheepRunsKey, close: (b, h, r, p, n) => closeSheep((b as SheepBoard)[h], r, p, n), rows: (b, hid, n) => sheepRows(b as SheepBoard, hid, n) },
  newyearGrab: { gold: 'grab', boardKey: GRAB_BOARD_KEY, runsKey: grabRunsKey, close: (b, h, r, p, n) => closeGrab((b as GrabBoard)[h], r, p, n), rows: (b, hid, n) => grabRows(b as GrabBoard, hid, n) },
  newyearDish: { gold: 'dish', boardKey: DISH_BOARD_KEY, runsKey: dishRunsKey, close: (b, h, r, p, n) => closeGrab((b as GrabBoard)[h], r, p, n, DISH_LIMITS), rows: (b, hid, n) => grabRows(b as GrabBoard, hid, n) },
  newyearTile: { gold: 'tile', boardKey: TILE_BOARD_KEY, runsKey: tileRunsKey, close: (b, h, r, p, n) => closeTile((b as TileBoard)[h], r, p, n), rows: (b, hid, n) => tileRows(b as TileBoard, hid, n) },
  newyearBeast: {
    gold: 'beast', boardKey: BEAST_BOARD_KEY, runsKey: beastRunsKey, close: (b, h, r, p, n) => closeBeast((b as BeastBoard)[h], r, p, n), rows: (b, hid, n) => beastRows(b as BeastBoard, hid, n),
    extra: (b, h, n) => ({ beast: beastPool(b as BeastBoard, n), due: beastDue(b as BeastBoard, h, n) })
  }
};
