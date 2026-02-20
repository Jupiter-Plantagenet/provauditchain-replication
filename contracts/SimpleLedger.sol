// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title SimpleLedger
/// @notice Minimal baseline contract for overhead comparison.
///         Stores a codeHash-to-cidHash mapping with no signature
///         verification, no model registry, no nonce, and no deadline.
contract SimpleLedger {
    mapping(bytes32 => bytes32) public records;

    event RecordStored(bytes32 indexed codeHash, bytes32 cidHash);

    function store(bytes32 codeHash, bytes32 cidHash) external {
        records[codeHash] = cidHash;
        emit RecordStored(codeHash, cidHash);
    }
}
