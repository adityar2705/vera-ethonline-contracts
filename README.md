# 🏛️ VERA Protocol - Smart Contracts

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Solidity Version](https://img.shields.io/badge/solidity-^0.8.28-lightgrey.svg)](https://docs.soliditylang.org/)
[![Built with Hardhat](https://img.shields.io/badge/Built%20with-Hardhat-FFDB1C.svg)](https://hardhat.org/)

The official smart contract repository for **VERA**, the on-chain engine for funding the cities of tomorrow. Developed by **Urbane Digital Assets**.

---

### **Architecture Overview**

The VERA protocol's on-chain architecture is designed for security, scalability, and clarity. It is built on two core smart contracts:

1.  **`ProjectFactory.sol`**: A singleton factory contract that serves as the single, admin-controlled entry point for launching new projects. This ensures that every bond on the VERA platform is legitimate and correctly configured.
2.  **`RevenueBond.sol`**: An ERC20-compliant token contract that represents a single, tokenized municipal revenue bond. Each instance is a self-contained investment vehicle, managing its own funding, whitelist, and revenue distribution.

This factory pattern ensures a clean separation of concerns and allows the protocol to scale to thousands of unique projects.

### **Core On-Chain Features**

-   **Robust Testing:** 100% test coverage for all core functions, ensuring reliability and security.
-   **Professional Documentation:** Full NatSpec documentation for all contracts and functions, enabling easy auditing and integration.
-   **Security Best Practices:** Implements OpenZeppelin's `ReentrancyGuard` and a permissioned, admin-gated whitelist system.
-   **Event-Driven Architecture:** Emits detailed events for all critical state changes, enabling real-time frontend updates and off-chain monitoring.

### **Tech Stack**

-   **Language:** Solidity `^0.8.28`
-   **Framework:** Hardhat
-   **Libraries:** OpenZeppelin Contracts
-   **Testing:** Ethers.js, Chai, Hardhat Toolbox

### **Local Development & Testing**

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/adityar2705/vera-ethonline-contracts.git
    ```

2.  **Install dependencies:**
    ```bash
    cd vera-ethonline-contracts
    npm install
    ```

3.  **Set up environment variables:**
    Create a `.env` file and add your `PRIVATE_KEY` and `SEPOLIA_RPC_URL`.
    ```
    PRIVATE_KEY=...
    SEPOLIA_RPC_URL=...
    ```

4.  **Run tests:**
    ```bash
    npx hardhat test
    ```

5.  **Deploy to testnet:**
    ```bash
    npx hardhat run scripts/deploy.js --network sepolia
    ```

---
*A project by Aditya Ranjan for ETHOnline 2025.*
