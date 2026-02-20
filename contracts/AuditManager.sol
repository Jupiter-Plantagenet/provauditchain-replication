// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ModelRegistry.sol";

/**
 * @title AuditManager
 * @dev Manages audit requests by validating models and emitting an event.
 */
contract AuditManager {
    ModelRegistry public registry;

    /// @dev Emitted when an audit is requested.
    event AuditRequested(bytes32 indexed codeHash, uint256 indexed modelId);

    /**
     * @param registryAddress Address of the ModelRegistry contract
     */
    constructor(address registryAddress) {
        registry = ModelRegistry(registryAddress);
    }

    /**
     * @dev Request an audit for a given code hash and model.
     *      Verifies that the model is registered and active.
     * @param codeHash Keccak256 hash of the code to audit
     * @param modelId Identifier of the model to use for auditing
     */
    function requestAudit(bytes32 codeHash, uint256 modelId) external {
        require(registry.isActive(modelId), "Model not active or does not exist");
        emit AuditRequested(codeHash, modelId);
    }
}
