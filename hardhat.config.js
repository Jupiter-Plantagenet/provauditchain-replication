require('dotenv').config();
require("@nomiclabs/hardhat-ethers");
require("@nomicfoundation/hardhat-chai-matchers");
require("hardhat-gas-reporter");

module.exports = {


  
  solidity: "0.8.20",
  networks: {
    hardhat: {},
    local: {
      url: "http://127.0.0.1:8545"
    },
    purechain: {
      url: process.env.PURECHAIN_RPC_URL || "",
      chainId: Number(process.env.PURECHAIN_CHAIN_ID),
      gas: 6000000,

      gasPrice: 0,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    },
    arbitrumSepolia: {
      url: process.env.ARBITRUM_SEPOLIA_RPC_URL || "",
      chainId: Number(process.env.ARBITRUM_SEPOLIA_CHAIN_ID),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],

    }
  },
  gasReporter: {
    enabled: true
  }
};
