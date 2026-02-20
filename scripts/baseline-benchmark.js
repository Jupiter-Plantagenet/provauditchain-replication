/**
 * baseline-benchmark.js
 *
 * Benchmarks SimpleLedger.store() at 20 tx/min for 30 min (600 cycles),
 * mirroring the methodology of load-test.js for ProvAuditChain's requestAudit.
 *
 * Usage:
 *   npx hardhat run scripts/baseline-benchmark.js --network purechain
 *   npx hardhat run scripts/baseline-benchmark.js --network arbitrumSepolia
 *   npx hardhat run scripts/baseline-benchmark.js --network hardhat
 *
 * Environment:
 *   BASELINE_CYCLES       — number of cycles (default 600)
 *   BASELINE_INTERVAL_MS  — interval between cycles in ms (default 3000 = 20 tx/min)
 */
require('dotenv').config();
const hre = require('hardhat');
const fs = require('fs');

async function main() {
  const cycles = parseInt(process.env.BASELINE_CYCLES) || 600;
  const intervalMs = parseInt(process.env.BASELINE_INTERVAL_MS) || 3000;
  const [caller] = await hre.ethers.getSigners();

  console.log(`Deploying SimpleLedger on ${hre.network.name}...`);
  const SimpleLedger = await hre.ethers.getContractFactory('SimpleLedger');
  const ledger = await SimpleLedger.deploy();
  await ledger.deployed();
  console.log('SimpleLedger deployed at', ledger.address);

  console.log(`Starting baseline benchmark: ${cycles} cycles, interval ${intervalMs}ms`);
  const results = [];

  for (let i = 0; i < cycles; i++) {
    const codeHash = hre.ethers.utils.keccak256(
      hre.ethers.utils.toUtf8Bytes(`baseline${i}`)
    );
    const cidHash = hre.ethers.utils.keccak256(
      hre.ethers.utils.toUtf8Bytes(`cid${i}`)
    );

    const start = Date.now();
    const tx = await ledger.store(codeHash, cidHash);
    const receipt = await tx.wait();
    const elapsed = Date.now() - start;

    results.push({
      cycle: i + 1,
      gasUsed: receipt.gasUsed.toString(),
      timeMs: elapsed
    });

    if ((i + 1) % 50 === 0 || i === 0) {
      console.log(`Cycle ${i + 1}/${cycles} — gas: ${receipt.gasUsed.toString()}, time: ${elapsed} ms`);
    }

    // Save partial results every 100 cycles for resumability
    if ((i + 1) % 100 === 0) {
      const partialPath = `baseline-results-${hre.network.name}-partial.json`;
      fs.writeFileSync(partialPath, JSON.stringify(results, null, 2));
      console.log(`  [checkpoint] Saved ${results.length} results to ${partialPath}`);
    }

    if (i < cycles - 1) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }

  const outPath = `baseline-results-${hre.network.name}.json`;
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`Baseline benchmark complete. Results saved to ${outPath}`);

  // Compute summary statistics
  const gasValues = results.map(r => parseInt(r.gasUsed));
  const timeValues = results.map(r => r.timeMs);
  gasValues.sort((a, b) => a - b);
  timeValues.sort((a, b) => a - b);

  const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  const percentile = (arr, p) => arr[Math.floor(arr.length * p / 100)];

  console.log('\n--- Summary ---');
  console.log(`Gas:     mean=${mean(gasValues).toFixed(0)}, p50=${percentile(gasValues, 50)}, p95=${percentile(gasValues, 95)}`);
  console.log(`Latency: mean=${mean(timeValues).toFixed(1)}ms, p50=${percentile(timeValues, 50)}ms, p95=${percentile(timeValues, 95)}ms`);
  console.log(`Throughput: ${(60000 / mean(timeValues)).toFixed(2)} ops/min`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
