const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AuditLedger EIP-712 Typed Data", function () {
  let registry, ledger, owner, other;
  const name = "ProvAuditChain";
  const version = "1";
  let chainId;
  const cid = "QmPK1s3pNYLi9ERiq3BDxKa4XosgWwFRQUydHUtz4YgpqB";
  let codeHash, cidHash, modelId;

  beforeEach(async function () {
    [owner, other] = await ethers.getSigners();
    ({ chainId } = await ethers.provider.getNetwork());

    const ModelRegistry = await ethers.getContractFactory("ModelRegistry");
    registry = await ModelRegistry.deploy();
    await registry.deployed();

    // Register model with owner as signer
    const tx = await registry.registerModel("TestModel", owner.address);
    const receipt = await tx.wait();
    modelId = receipt.events.filter(e => e.event === 'ModelRegistered')[0].args.modelId;

    const AuditLedger = await ethers.getContractFactory("AuditLedger");
    ledger = await AuditLedger.deploy(registry.address, name, version);
    await ledger.deployed();

    codeHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("dummy"));
    cidHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(cid));
  });

  async function signSubmit(signer, nonce, deadline) {
    const domain = {
      name,
      version,
      chainId,
      verifyingContract: ledger.address
    };
    const types = {
      Submit: [
        { name: "codeHash", type: "bytes32" },
        { name: "modelId", type: "uint256" },
        { name: "cidHash", type: "bytes32" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" }
      ]
    };
    const message = { codeHash, modelId, cidHash, nonce, deadline };
    return signer._signTypedData(domain, types, message);
  }

  it("accepts a valid typed submission", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;
    const sig = await signSubmit(owner, nonce, deadline);

    await expect(
      ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig)
    ).to.emit(ledger, "AuditResultRecorded").withArgs(codeHash, modelId, cid, owner.address);

    expect(await ledger.auditResults(codeHash)).to.equal(cid);
  });

  it("rejects a reused nonce", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;
    const sig = await signSubmit(owner, nonce, deadline);

    await ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig);
    await expect(
      ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig)
    ).to.be.revertedWith("bad nonce");
  });

  it("rejects an expired deadline", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp - 1;
    const sig = await signSubmit(owner, nonce, deadline);

    await expect(
      ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig)
    ).to.be.revertedWith("expired");
  });

  it("rejects a wrong chainId signature", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;
    // Sign with wrong chainId
    const wrongDomain = {
      name,
      version,
      chainId: chainId + 1,
      verifyingContract: ledger.address
    };
    const types = {
      Submit: [
        { name: "codeHash", type: "bytes32" },
        { name: "modelId", type: "uint256" },
        { name: "cidHash", type: "bytes32" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" }
      ]
    };
    const message = { codeHash, modelId, cidHash, nonce, deadline };
    const sig = await owner._signTypedData(wrongDomain, types, message);

    await expect(
      ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig)
    ).to.be.revertedWith("bad sig");
  });

  it("rejects a wrong verifyingContract signature", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;
    // Sign with wrong verifyingContract
    const wrongDomain = {
      name,
      version,
      chainId,
      verifyingContract: other.address
    };
    const types = {
      Submit: [
        { name: "codeHash", type: "bytes32" },
        { name: "modelId", type: "uint256" },
        { name: "cidHash", type: "bytes32" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" }
      ]
    };
    const message = { codeHash, modelId, cidHash, nonce, deadline };
    const sig = await owner._signTypedData(wrongDomain, types, message);

    await expect(
      ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig)
    ).to.be.revertedWith("bad sig");
  });

  it("rejects a signature from the wrong signer", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;
    const sig = await other._signTypedData(
      { name, version, chainId, verifyingContract: ledger.address },
      { Submit: [
        { name: "codeHash", type: "bytes32" },
        { name: "modelId", type: "uint256" },
        { name: "cidHash", type: "bytes32" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" }
      ]},
      { codeHash, modelId, cidHash, nonce, deadline }
    );

    await expect(
      ledger.recordAuditResult(codeHash, modelId, cid, nonce, deadline, sig)
    ).to.be.revertedWith("bad sig");
  });

  it("rejects replay with different codeHash", async function () {
    const current = await ledger.nonces(owner.address);
    const nonce = current.add(1);
    const block = await ethers.provider.getBlock('latest');
    const deadline = block.timestamp + 3600;
    const sig = await signSubmit(owner, nonce, deadline);
    const otherCodeHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("other"));

    await expect(
      ledger.recordAuditResult(otherCodeHash, modelId, cid, nonce, deadline, sig)
    ).to.be.revertedWith("bad sig");
  });
});
