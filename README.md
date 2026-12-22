# rp-mintcheck-id

**Bisa mint rETH sekarang? Dapat berapa? Mint atau beli di pasar sekunder, mana lebih baik?**
*Can I mint rETH right now? How much do I get? Mint or buy on the secondary market — which is better?*

A small read-only tool + bilingual (Bahasa Indonesia / English) static page that answers the
mint decision from live Rocket Pool contract data. **No wallet connection, no keys, no signing,
no custody.** Prototype built for Rocket Pool GMC Round 44.

## What it reads (live, labelled with source + fetch time)

- Contract addresses resolved on-chain via `RocketStorage.getAddress()`
  (`0x1d8f8f00cfa6758d7be78336684788fb0ee0fa46`) — nothing hardcoded except RocketStorage itself.
- `rocketDepositPool.getBalance()`, `getMaximumDepositAmount()`
- `rocketTokenRETH.getExchangeRate()`
- `rocketDAOProtocolSettingsDeposit.getDepositEnabled()`, `getMinimumDeposit()`,
  `getMaximumDepositPoolSize()`, `getDepositFee()`
- ETH / rETH secondary-market prices from DefiLlama (`coins.llama.fi`), shown as a comparison
  only — slippage, swap gas and DEX fees are **not** included, and the page says so.

Public RPCs are tried in order (eth.drpc.org, cloudflare-eth.com, ethereum-rpc.publicnode.com);
the RPC that answered is displayed.

## Run

```sh
node mintcheck.mjs 1      # JSON quote for 1 ETH
node test.mjs             # unit tests (fixture values from live reads, 22 Dec 2026)
# page: open index.html in any browser, or serve statically
python3 -m http.server 8000
```

## Example live output (22 Dec 2026, ~19:30 WIB)

Deposit enabled, minimum 0.01 ETH, deposit fee 0.05%, exchange rate ≈1.1783 ETH/rETH,
deposit pool ≈16.34 ETH against a 6,000,000 ETH maximum pool size — minting was wide open,
and at DefiLlama prices that evening the secondary market was slightly cheaper than minting
for 1 ETH before slippage/fees. Numbers move every block; run it for current values.

## Limits / honesty

- Read-only decision aid, not financial advice, not a transaction builder.
- Market comparison uses an aggregate price feed, not a specific DEX quote.
- If all public RPCs fail, the page says so instead of showing stale numbers.

## Licence

MIT.
