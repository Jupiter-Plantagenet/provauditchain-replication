// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
interface IModelRegistry {
    function isActive(uint256 modelId) external view returns (bool);
    function getModel(uint256 modelId) external view returns (string memory, address, bool);
}


/**
 * @title AuditLedger
 * @dev Records audit results with signature verification.
 */
contract AuditLedger is EIP712 {
    using ECDSA for bytes32;

    IModelRegistry public registry;
    mapping(bytes32 => string) public auditResults;

    // Freshness: strictly increasing per-signer nonce.
    mapping(address => uint256) public nonces;

    // EIP-712 typehash for Submit
    bytes32 private constant _SUBMIT_TYPEHASH =
        keccak256("Submit(bytes32 codeHash,uint256 modelId,bytes32 cidHash,uint256 nonce,uint256 deadline)");

    /**
     * @dev Hashes the Submit struct using EIP-712
     */
    function _hashSubmit(
        bytes32 codeHash,
        uint256 modelId,
        bytes32 cidHash,
        uint256 nonce,
        uint256 deadline
    ) internal view returns (bytes32) {
        bytes32 structHash = keccak256(abi.encode(
            _SUBMIT_TYPEHASH,
            codeHash,
            modelId,
            cidHash,
            nonce,
            deadline
        ));
        return _hashTypedDataV4(structHash);
    }

    event AuditResultRecorded(
        bytes32 indexed codeHash,
        uint256 indexed modelId,
        string cid,
        address indexed signer
    );

    /**
     * @param registry_ Address of the ModelRegistry contract
     * @param name_     EIP-712 domain name
     * @param version_  EIP-712 domain version
     */
    constructor(address registry_, string memory name_, string memory version_) EIP712(name_, version_) {
        registry = IModelRegistry(registry_);
    }

    /**
     * @dev Records the audit result for a code hash using EIP-712.
     * @param codeHash Keccak256 hash of the code that was audited
     * @param modelId Identifier of the model used
     * @param cid IPFS CID of the audit report
     * @param nonce Strictly-increasing per-signer nonce
     * @param deadline Expiry timestamp
     * @param signature EIP-712 signature over the payload
     */
    function recordAuditResult(
        bytes32 codeHash,
        uint256 modelId,
        string calldata cid,
        uint256 nonce,
        uint256 deadline,
        bytes calldata signature
    ) external {
        require(registry.isActive(modelId), "inactive model");
        (, address expectedSigner, ) = registry.getModel(modelId);
        require(deadline >= block.timestamp, "expired");
        require(nonce == nonces[expectedSigner] + 1, "bad nonce");

        bytes32 digest = _hashSubmit(
            codeHash,
            modelId,
            keccak256(bytes(cid)),
            nonce,
            deadline
        );
        address recovered = ECDSA.recover(digest, signature);
        require(recovered != address(0) && recovered == expectedSigner, "bad sig");

        nonces[expectedSigner] = nonce;
        auditResults[codeHash] = cid;

        emit AuditResultRecorded(codeHash, modelId, cid, expectedSigner);
    }

    /**
     * @dev Retrieves the CID of the audit report for a code hash.
     * @param codeHash Keccak256 hash of the code
     */
    function getAuditResult(bytes32 codeHash) external view returns (string memory) {
        return auditResults[codeHash];
    }
}
