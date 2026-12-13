export const WINDOW = 4;
export function createChain() {
  return { count: 0, best: 0, until: 0, bonuses: 0 };
}

export function advanceChain(chain, now) {
  chain.count = now < chain.until ? chain.count + 1 : 1;
  chain.until = now + WINDOW;
  chain.best = Math.max(chain.best, chain.count);
  if (chain.count % 5) return false;
  chain.bonuses++;
  return true;
}
