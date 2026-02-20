// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";

contract ModelRegistry is Ownable {
    struct Model {
        string name;
        address signer;
        bool active;
    }

    mapping(uint256 => Model) private models;
    uint256 private nextModelId = 1;

    event ModelRegistered(uint256 indexed modelId, string name, address indexed signer);
    event ModelStatusChanged(uint256 indexed modelId, bool active);

    /**
     * @dev Registers a new AI model with a name and signer address. Only owner.
     * @return modelId The unique identifier for the registered model.
     */
    function registerModel(string calldata name, address signer) external onlyOwner returns (uint256) {
        uint256 modelId = nextModelId;
        models[modelId] = Model(name, signer, true);
        nextModelId++;
        emit ModelRegistered(modelId, name, signer);
        return modelId;
    }

    /**
     * @dev Deactivates a model, preventing further audits. Only owner.
     */
    function deactivateModel(uint256 modelId) external onlyOwner {
        Model storage model = models[modelId];
        require(model.signer != address(0), "Model does not exist");
        require(model.active, "Model already deactivated");
        model.active = false;
        emit ModelStatusChanged(modelId, false);
    }

    /**
     * @dev Reactivates a model. Only owner.
     */
    function reactivateModel(uint256 modelId) external onlyOwner {
        Model storage model = models[modelId];
        require(model.signer != address(0), "Model does not exist");
        require(!model.active, "Model already active");
        model.active = true;
        emit ModelStatusChanged(modelId, true);
    }

    /**
     * @dev Returns model details: name, signer address, and active status.
     */
    function getModel(uint256 modelId) external view returns (string memory, address, bool) {
        Model storage model = models[modelId];
        require(model.signer != address(0), "Model does not exist");
        return (model.name, model.signer, model.active);
    }

    /**
     * @dev Checks if a model is active.
     */
    function isActive(uint256 modelId) external view returns (bool) {
        Model storage model = models[modelId];
        return (model.signer != address(0) && model.active);
    }
}
