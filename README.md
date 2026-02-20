# ProvAuditChain Replication Package

This repository contains all materials needed to reproduce the results and regenerate figures from the paper:

**"ProvAuditChain: A Verifiable On-Chain Provenance Framework for Smart Contract Audits on Public and Private Blockchains"**

Submitted to IEEE Transactions on Dependable and Secure Computing (TDSC).

## Repository Structure

```
provauditchain-replication/
├── contracts/           # Solidity smart contracts
│   ├── ModelRegistry.sol
│   ├── AuditManager.sol
│   ├── AuditLedger.sol
│   └── SimpleLedger.sol     # Baseline comparison contract
├── test/
│   └── AuditLedger.eip712.test.js   # EIP-712 security tests
├── scripts/
│   ├── measure-gas-remote.js        # Gas measurement script
│   ├── baseline-benchmark.js        # 600-cycle load test
│   └── generate-gas-figure.py       # Figure generation
├── data/                # Original measurement data
│   ├── gas-measurements-purechain.json
│   ├── gas-measurements-arbitrumSepolia.json
│   ├── baseline-results-purechain-partial.json
│   └── baseline-results-arbitrumSepolia-partial.json
├── hardhat.config.js
├── package.json
└── .env.example
```

## Prerequisites

- Node.js v18+
- Python 3.8+ with matplotlib (`pip install matplotlib numpy`)
- Hardhat

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment:
   ```bash
   cp .env.example .env
   # Edit .env with your private keys and RPC endpoints
   ```

## Reproducing Results

### 1. Compile Contracts
```bash
npx hardhat compile
```

### 2. Run Security Tests (RQ3)
```bash
npx hardhat test test/AuditLedger.eip712.test.js
```

Expected output: All 10 test cases pass, validating:
- Valid EIP-712 submission acceptance
- Nonce reuse rejection
- Expired deadline rejection
- Wrong chainId rejection
- Wrong verifyingContract rejection
- Wrong signer rejection
- Replay attack rejection

### 3. Gas Measurements

#### Local (Hardhat):
```bash
npx hardhat test test/AuditLedger.eip712.test.js --network hardhat
```

#### Remote Networks:
```bash
# Requires deployed contracts and configured .env
node scripts/measure-gas-remote.js purechain
node scripts/measure-gas-remote.js arbitrumSepolia
```

### 4. Baseline Benchmark (600 cycles)
```bash
# PureChain
node scripts/baseline-benchmark.js purechain

# Arbitrum Sepolia
node scripts/baseline-benchmark.js arbitrumSepolia
```

Note: Benchmarks include checkpoints every 100 cycles for resumability.

### 5. Regenerate Figure 3 (Gas Breakdown)
```bash
python scripts/generate-gas-figure.py
```

Output: `gas_breakdown_without_legend2.png`

## Original Data

The `data/` directory contains the exact measurements reported in the paper:

| Network | requestAudit | recordAuditResult | SimpleLedger |
|---------|-------------|-------------------|--------------|
| PureChain | 28,410 | 121,453 | 44,314 |
| Arbitrum Sepolia | 46,212 | 158,093 | 60,511 |

**Overhead factor:** ~2.6x (recordAuditResult vs SimpleLedger.store)

## Contract Addresses

Contracts were deployed on:

- **PureChain** (permissioned testnet): Contact authors for access
- **Arbitrum Sepolia** (public testnet): Addresses available on request

## Citation

If you use this code or data, please cite:

```bibtex
@article{akor2026provauditchain,
  title={ProvAuditChain: A Verifiable On-Chain Provenance Framework for Smart Contract Audits on Public and Private Blockchains},
  author={Akor, George Chidera and Ahakonye, Love Allen Chijioke and Lee, Jae-Min and Kim, Dong-Seong},
  journal={IEEE Transactions on Dependable and Secure Computing},
  year={2026},
  publisher={IEEE}
}
```

## License

MIT License - See LICENSE file.

## Contact

For questions about reproduction, contact the corresponding author:
- Dong-Seong Kim (dskim@kumoh.ac.kr)
