import assert from 'node:assert';
import {mintQuote, compareMintVsMarket} from './mintcheck.mjs';

// 1 ETH, rate 1.178288154107529568, fee 0.05% (live values observed 22 Dec 2026)
const q = mintQuote({amountEth:1, rate:1.178288154107529568, fee:0.0005,
  enabled:true, min:0.01, maxDep:6023503});
assert.equal(q.canMint, true);
assert.ok(Math.abs(q.rethReceived - 0.9995/1.178288154107529568) < 1e-12);

// below minimum / disabled / above capacity
assert.equal(mintQuote({amountEth:0.001,rate:1.17,fee:0.0005,enabled:true,min:0.01,maxDep:10}).canMint,false);
assert.equal(mintQuote({amountEth:1,rate:1.17,fee:0.0005,enabled:false,min:0.01,maxDep:10}).canMint,false);
assert.equal(mintQuote({amountEth:11,rate:1.17,fee:0.0005,enabled:true,min:0.01,maxDep:10}).canMint,false);

// market comparison: ETH $1469.73, rETH $1707.86 (DefiLlama, 22 Dec 2026)
const c = compareMintVsMarket(q.rethReceived, 1, 1469.7273293, 1707.8557991205657);
assert.ok(Math.abs(c.marketReth - 1469.7273293/1707.8557991205657) < 1e-12);
assert.ok(c.diffPct < 0); // market was cheaper than mint at those prices

console.log('all tests passed');
