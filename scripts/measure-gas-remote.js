/**
 * measure-gas-remote.js
 *
 * Deploys contracts and measures recordAuditResult gas on a remote network
 * without relying on the gas reporter plugin.
 *
 * Usage:
 *   npx hardhat run scripts/measure-gas-remote.js --network arbitrumSepolia
 *   npx hardhat run scripts/measure-gas-remote.js --network purechain
 */
require('dotenv').config();
const hre = require('hardhat');
const fs = require('fs');

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;
  console.log(`Network: ${network}`);
  console.log(`Deployer: ${deployer.address}`);

  // Deploy ModelRegistry
  console.log('Deploying ModelRegistry...');
  const ModelRegistry = await hre.ethers.getContractFactory('ModelRegistry');
  const registry = await ModelRegistry.deploy();
  await registry.deployed();
  console.log('  ModelRegistry:', registry.address);

  // Register model
  const regTx = await registry.registerModel('GasTestModel', deployer.address);
  const regReceipt = await regTx.wait();
  const modelId = regReceipt.events.filter(e => e.event === 'ModelRegistered')[0].args.modelId;
  console.log('  Model registered, modelId:', modelId.toString());

  // Deploy AuditManager
  console.log('Deploying AuditManager...');
  const AuditManager = await hre.ethers.getContractFactory('AuditManager');
  const manager = await AuditManager.deploy(registry.address);
  await manager.deployed();
  console.log('  AuditManager:', manager.address);

  // Deploy AuditLedger
  console.log('Deploying AuditLedger...');
  const AuditLedger = await hre.ethers.getContractFactory('AuditLedger');
  const ledger = await AuditLedger.deploy(registry.address, 'ProvAuditChain', '1');
  await ledger.deployed();
  console.log('  AuditLedger:', ledger.address);

  // Deploy SimpleLedger
  console.log('Deploying SimpleLedger...');
  const SimpleLedger = await hre.ethers.getContractFactory('SimpleLedger');
  const simple = await SimpleLedger.deploy();
  await simple.deployed();
  console.log('  SimpleLedger:', simple.address);

  const { chainId } = await hre.ethers.provider.getNetwork();
  const cid = 'QmPK1s3pNYLi9ERiq3BDxKa4XosgWwFRQUydHUtz4YgpqB';
  const cidHash = hre.ethers.utils.keccak256(hre.ethers.utils.toUtf8Bytes(cid));
  const results = {};

  // --- Measure requestAudit gas ---
  console.log('\n--- requestAudit ---');
  const reqGasValues = [];
  for (let i = 0; i < 5; i++) {
    const codeHash = hre.ethers.utils.keccak256(
      hre.ethers.utils.toUtf8Bytes(`gastest_req_${i}`)
    );
    const tx = await manager.requestAudit(codeHash, modelId);
    const receipt = await tx.wait();
    reqGasValues.push(receipt.gasUsed.toNumber());
    console.log(`  Run ${i+1}: ${receipt.gasUsed.toString()} gas`);
  }
  results.requestAudit = {
    values: reqGasValues,
    mean: reqGasValues.reduce((a, b) => a + b, 0) / reqGasValues.length
  };

  // --- Measure recordAuditResult gas ---
  console.log('\n--- recordAuditResult ---');
  const recGasValues = [];
  for (let i = 0; i < 5; i++) {
    const codeHash = hre.ethers.utils.keccak256(
      hre.ethers.utils.toUtf8Bytes(`gastest_rec_${i}`)
    );
    const currentNonce = await ledger.nonces(deployer.address);
    const nonce = currentNonce.add(1);
    const block = await hre.ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;

    const domain = {
      name: 'ProvAuditChain',
      version: '1',
      chainId,
      verifyingContract: ledger.address
    };
    const types = {
      Submit: [
        { name: 'codeHash', type: 'bytes32' },
        { name: 'modelId', type: 'uint256' },
        { name: 'cidHash', type: 'bytes32' },
        { name: 'nonce', type: 'uint256' },
        { name: 'deadline', type: 'uint256' }
      ]
    };
    const message = { codeHash, modelId, cidHash, nonce, deadline };
    const sig = await deployer._signTypedData(domain, types, message);

    const tx = await ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig);
    const receipt = await tx.wait();
    recGasValues.push(receipt.gasUsed.toNumber());
    console.log(`  Run ${i+1}: ${receipt.gasUsed.toString()} gas`);
  }
  results.recordAuditResult = {
    values: recGasValues,
    mean: recGasValues.reduce((a, b) => a + b, 0) / recGasValues.length
  };

  // --- Measure SimpleLedger.store gas ---
  console.log('\n--- SimpleLedger.store ---');
  const simpleGasValues = [];
  for (let i = 0; i < 5; i++) {
    const codeHash = hre.ethers.utils.keccak256(
      hre.ethers.utils.toUtf8Bytes(`gastest_simple_${i}`)
    );
    const tx = await simple.store(codeHash, cidHash);
    const receipt = await tx.wait();
    simpleGasValues.push(receipt.gasUsed.toNumber());
    console.log(`  Run ${i+1}: ${receipt.gasUsed.toString()} gas`);
  }
  results.simpleLedger = {
    values: simpleGasValues,
    mean: simpleGasValues.reduce((a, b) => a + b, 0) / simpleGasValues.length
  };

  // Summary
  console.log(`\n=== Gas Summary (${network}) ===`);
  console.log(`requestAudit:      mean=${results.requestAudit.mean.toFixed(0)}`);
  console.log(`recordAuditResult: mean=${results.recordAuditResult.mean.toFixed(0)}`);
  console.log(`SimpleLedger.store: mean=${results.simpleLedger.mean.toFixed(0)}`);

  const outPath = `gas-measurements-${network}.json`;
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`\nResults saved to ${outPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
