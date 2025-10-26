require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  
  //add the Optimism Sepolia networks section
  networks: {
    sepolia: {
      url: "https://eth-sepolia.g.alchemy.com/v2/jqZGG7zBwMzOumoYRs0YaFBb41uTJZPO",
      accounts: [process.env.PRIVATE_KEY],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
};
