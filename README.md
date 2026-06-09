# Assignment Token

ERC-20 token assignment deployed on BSC Testnet with a React + Vite frontend for wallet connection, balance display, and token transfers.

## Project Overview

This project includes:

- Solidity ERC-20 token contract using OpenZeppelin
- Hardhat 3 deployment and verification scripts
- TypeScript tests for token metadata, supply, and transfers
- React frontend with MetaMask connection and token transfer UI

## Token Details

- Token name: `Assignment Token`
- Symbol: `AST`
- Decimals: `18`
- Initial supply: `1,000,000 AST`
- Initial holder: deployer wallet
- Network: BSC Testnet
- Contract address: `0xC25Ac2205d4bDFbAA1654FbD3d29D9bF1Eb31738`
- Explorer link: https://testnet.bscscan.com/token/0xC25Ac2205d4bDFbAA1654FbD3d29D9bF1Eb31738
- Deployment transaction hash: `TODO: add deployment transaction hash`

## Tech Stack

- Solidity
- OpenZeppelin Contracts
- Hardhat 3
- ethers.js v6
- React
- Vite
- MetaMask
- BSC Testnet

## Folder Structure

```text
assignment-token/
  contracts/
    AssignmentToken.sol
  scripts/
    deploy.ts
    check-token.ts
  test/
    AssignmentToken.ts
  ui/
    index.html
    src/
      App.jsx
      main.jsx
      styles.css
  hardhat.config.ts
  vite.config.js
  package.json
```

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file:

```env
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545
BSC_TESTNET_PRIVATE_KEY=your_testnet_private_key
ASSIGNMENT_TOKEN_ADDRESS=0xC25Ac2205d4bDFbAA1654FbD3d29D9bF1Eb31738
```

Do not commit real private keys. Use a test wallet only.

## Smart Contract

The token contract is in `contracts/AssignmentToken.sol`.

It inherits OpenZeppelin `ERC20` and mints the full initial supply to the deployer:

```solidity
_mint(msg.sender, 1_000_000 * 10 ** decimals());
```

Important ERC-20 functions used by the project:

- `name()` returns `Assignment Token`
- `symbol()` returns `AST`
- `decimals()` returns `18`
- `totalSupply()` returns total minted token units
- `balanceOf(address)` returns a wallet token balance
- `transfer(address,uint256)` sends tokens from the connected wallet

## Commands

Compile contracts:

```bash
npm run compile
```

Run tests:

```bash
npm test
```

Typecheck scripts/tests:

```bash
npm run typecheck
```

Run React frontend:

```bash
npm run ui
```

Open:

```text
http://127.0.0.1:5173
```

Build frontend:

```bash
npm run ui:build
```

## Deployment

Deploy to BSC Testnet:

```bash
npx hardhat run scripts/deploy.ts --network bscTestnet
```

After deployment, update:

- `ASSIGNMENT_TOKEN_ADDRESS` in `.env`
- `TOKEN_ADDRESS` in `ui/src/App.jsx`
- contract address and explorer link in this README

Check deployed token data:

```bash
npx hardhat run scripts/check-token.ts --network bscTestnet
```

## Frontend Features

The React UI supports:

- Connect MetaMask
- Disconnect from the app UI
- Ask MetaMask permission on each connect attempt
- Validate and switch/add BSC Testnet
- Display connected wallet address
- Display AST token balance
- Refresh token balance
- Enter recipient wallet address
- Enter token amount
- Use 25%, 50%, 75%, and Max amount shortcuts
- Send token transfers
- Show pending, success, and failed transaction states
- Link successful transactions to BscScan
- Update balance after successful transfer

## Validation Handling

The UI handles:

- MetaMask not installed
- Wallet not connected
- Wrong network selected
- Invalid recipient address
- Empty or invalid token amount
- User rejects MetaMask request
- Transaction failure
- Successful transaction with updated balance

## Screenshots

Add assignment screenshots here before submission:

- Wallet connection screenshot
- Token balance screenshot
- Successful transfer screenshot

```text
screenshots/
  wallet-connected.png
  token-balance.png
  transfer-success.png
```

## Notes For Review

Token values are stored on-chain in the smallest unit. Because `AST` uses `18` decimals, `1 AST` is represented as:

```text
1 * 10^18
```

The frontend uses:

- `ethers.formatUnits(balance, decimals)` to display balances
- `ethers.parseUnits(amount, decimals)` before calling `transfer`
- `new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer)` to interact with the deployed ERC-20 contract

