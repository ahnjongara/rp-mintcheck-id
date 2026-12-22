#!/usr/bin/env node
// rp-mintcheck-id CLI — read-only. No keys, no signing, no wallet connection.
const RPCS = ['https://eth.drpc.org','https://cloudflare-eth.com','https://ethereum-rpc.publicnode.com'];
const RS = '0x1d8f8f00cfa6758d7be78336684788fb0ee0fa46';
const KEYS = {
  rocketDepositPool:'65dd923ddfc8d8ae6088f80077201d2403cbd565f0ba25e09841e2799ec90bb2',
  rocketTokenRETH:'e3744443225bff7cc22028be036b80de58057d65a3fdca0a3df329f525e31ccc',
  rocketDAOProtocolSettingsDeposit:'876d8a498b5341a6b5897a8239bfb0347e2b8d81fe9401d355c1e4b0ecebedaa'};
const SEL = {getAddress:'0x21f8a721',getBalance:'0x12065fe0',getMaximumDepositAmount:'0x1eddb626',
  getExchangeRate:'0xe6aa216c',getDepositEnabled:'0x6ada7847',getMinimumDeposit:'0x035cf142',
  getMaximumDepositPoolSize:'0xfd6ce89e',getDepositFee:'0x0de705b5'};

export function mintQuote({amountEth, rate, fee, enabled, min, maxDep}) {
  const canMint = Boolean(enabled) && amountEth >= min && amountEth <= maxDep;
  return { canMint, rethReceived: amountEth * (1 - fee) / rate };
}
export function compareMintVsMarket(mintReth, amountEth, ethPriceUsd, rethPriceUsd) {
  const marketReth = amountEth * ethPriceUsd / rethPriceUsd;
  return { marketReth, diffReth: mintReth - marketReth, diffPct: (mintReth / marketReth - 1) * 100 };
}

async function call(to, data) {
  for (const rpc of RPCS) {
    try {
      const r = await fetch(rpc, {method:'POST', headers:{'content-type':'application/json'},
        body: JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to,data},'latest']})});
      const j = await r.json();
      if (j.result && j.result !== '0x') return {rpc, result:j.result};
    } catch {}
  }
  throw new Error('All public RPCs failed');
}
const num = wei => Number(BigInt(wei)) / 1e18;

export async function fetchState() {
  const addr = async k => '0x' + (await call(RS, SEL.getAddress + k)).result.slice(-40);
  const [dp, re, set] = await Promise.all([
    addr(KEYS.rocketDepositPool), addr(KEYS.rocketTokenRETH), addr(KEYS.rocketDAOProtocolSettingsDeposit)]);
  const v = await Promise.all([
    call(dp, SEL.getBalance), call(dp, SEL.getMaximumDepositAmount), call(re, SEL.getExchangeRate),
    call(set, SEL.getDepositEnabled), call(set, SEL.getMinimumDeposit),
    call(set, SEL.getMaximumDepositPoolSize), call(set, SEL.getDepositFee)]);
  const px = await (await fetch(
    'https://coins.llama.fi/prices/current/coingecko:ethereum,ethereum:' + re)).json();
  return {
    fetchedAt: new Date().toISOString(), rpc: v[0].rpc,
    contracts: {rocketStorage: RS, rocketDepositPool: dp, rocketTokenRETH: re,
                rocketDAOProtocolSettingsDeposit: set},
    depositPoolBalanceEth: num(v[0].result), maximumDepositEth: num(v[1].result),
    exchangeRateEthPerReth: num(v[2].result), depositEnabled: BigInt(v[3].result) === 1n,
    minimumDepositEth: num(v[4].result), maximumPoolSizeEth: num(v[5].result),
    depositFee: num(v[6].result),
    ethPriceUsd: px.coins['coingecko:ethereum']?.price ?? null,
    rethMarketPriceUsd: px.coins['ethereum:' + re]?.price ?? null,
    priceSource: 'coins.llama.fi',
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const amountEth = parseFloat(process.argv[2] ?? '1');
  const s = await fetchState();
  const q = mintQuote({amountEth, rate:s.exchangeRateEthPerReth, fee:s.depositFee,
    enabled:s.depositEnabled, min:s.minimumDepositEth, maxDep:s.maximumDepositEth});
  const cmp = (s.ethPriceUsd && s.rethMarketPriceUsd)
    ? compareMintVsMarket(q.rethReceived, amountEth, s.ethPriceUsd, s.rethMarketPriceUsd) : null;
  console.log(JSON.stringify({...s, amountEth, ...q, marketComparison: cmp,
    note:'Secondary-market comparison excludes slippage, swap gas and DEX fees.'}, null, 2));
}
