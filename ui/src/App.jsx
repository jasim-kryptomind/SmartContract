import { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";

const TOKEN_ADDRESS = "0xC25Ac2205d4bDFbAA1654FbD3d29D9bF1Eb31738";
const BSC_TESTNET = {
  chainId: "0x61",
  chainName: "BSC Testnet",
  nativeCurrency: {
    name: "BNB",
    symbol: "tBNB",
    decimals: 18,
  },
  rpcUrls: ["https://data-seed-prebsc-1-s1.bnbchain.org:8545"],
  blockExplorerUrls: ["https://testnet.bscscan.com"],
};

const TOKEN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address account) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
];

const initialToken = {
  contract: null,
  name: "Assignment Token",
  symbol: "AST",
  decimals: 18,
  balance: null,
};

const initialTx = {
  state: "idle",
  title: "Ready",
  message: "Connect your wallet to start sending AST.",
  hash: "",
};

export default function App() {
  const [account, setAccount] = useState("");
  const [signer, setSigner] = useState(null);
  const [token, setToken] = useState(initialToken);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [txStatus, setTxStatus] = useState(initialTx);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const isConnected = Boolean(account);
  const explorerUrl = `${BSC_TESTNET.blockExplorerUrls[0]}/token/${TOKEN_ADDRESS}`;

  const formattedBalance = useMemo(() => {
    if (token.balance === null) return "0";
    return formatTokenAmount(token.balance, token.decimals);
  }, [token.balance, token.decimals]);

  const canSend = isConnected && !isSending && token.contract;

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = () => {
      disconnectWallet("Wallet changed. Connect again to refresh the app.");
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  async function connectWallet() {
    if (isConnected) {
      disconnectWallet("Wallet disconnected in this app.");
      return;
    }

    try {
      assertMetaMask();
      setIsConnecting(true);
      setTxStatus({
        state: "pending",
        title: "Wallet request",
        message: "Approve the MetaMask connection request.",
        hash: "",
      });

      await requestWalletAccess();
      await switchToBscTestnet();

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const connectedSigner = await browserProvider.getSigner();
      const connectedAccount = await connectedSigner.getAddress();

      setSigner(connectedSigner);
      setAccount(connectedAccount);

      await loadToken(connectedSigner, connectedAccount);
      setTxStatus({
        state: "success",
        title: "Wallet connected",
        message: "AST balance loaded successfully.",
        hash: "",
      });
    } catch (error) {
      showError(error);
    } finally {
      setIsConnecting(false);
    }
  }

  async function requestWalletAccess() {
    try {
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
    } catch (error) {
      if (error.code === 4001) {
        throw new Error("MetaMask connection request was rejected.");
      }

      await window.ethereum.request({ method: "eth_requestAccounts" });
    }
  }

  function disconnectWallet(message) {
    setSigner(null);
    setAccount("");
    setToken(initialToken);
    setRecipient("");
    setAmount("");
    setTxStatus({
      state: "idle",
      title: "Disconnected",
      message,
      hash: "",
    });
  }

  async function loadToken(activeSigner, activeAccount) {
    const contract = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, activeSigner);
    const [name, symbol, decimals] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
    ]);

    const numericDecimals = Number(decimals);
    const balance = await contract.balanceOf(activeAccount);

    setToken({
      contract,
      name,
      symbol,
      decimals: numericDecimals,
      balance,
    });
  }

  async function refreshBalance() {
    if (!token.contract || !account) return;

    try {
      setIsRefreshing(true);
      const balance = await token.contract.balanceOf(account);
      setToken((current) => ({ ...current, balance }));
    } catch (error) {
      showError(error);
    } finally {
      setIsRefreshing(false);
    }
  }

  function fillPercent(percent) {
    if (token.balance === null) return;

    const value = (token.balance * BigInt(percent)) / 100n;
    setAmount(ethers.formatUnits(value, token.decimals));
  }

  async function transferTokens(event) {
    event.preventDefault();

    try {
      if (!signer || !token.contract) {
        throw new Error("Connect MetaMask first.");
      }

      if (!ethers.isAddress(recipient.trim())) {
        throw new Error("Enter a valid recipient address.");
      }

      if (!isValidAmount(amount)) {
        throw new Error("Enter an amount greater than zero.");
      }

      setIsSending(true);
      setTxStatus({
        state: "pending",
        title: "Pending",
        message: "Confirm the transfer in MetaMask.",
        hash: "",
      });

      const parsedAmount = ethers.parseUnits(amount.trim(), token.decimals);
      const tx = await token.contract.transfer(recipient.trim(), parsedAmount);

      setTxStatus({
        state: "pending",
        title: "Pending",
        message: "Transaction submitted. Waiting for confirmation.",
        hash: tx.hash,
      });

      await tx.wait();

      setAmount("");
      await refreshBalance();
      setTxStatus({
        state: "success",
        title: "Success",
        message: "Tokens transferred successfully.",
        hash: tx.hash,
      });
    } catch (error) {
      showError(error);
    } finally {
      setIsSending(false);
    }
  }

  async function switchToBscTestnet() {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BSC_TESTNET.chainId }],
      });
    } catch (error) {
      if (error.code !== 4902) {
        throw error;
      }

      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [BSC_TESTNET],
      });
    }
  }

  function showError(error) {
    const reason =
      error?.code === 4001
        ? "User rejected the MetaMask request."
        : error?.shortMessage ?? error?.reason ?? error?.message ?? String(error);

    setTxStatus({
      state: "failed",
      title: "Failed",
      message: reason,
      hash: "",
    });
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">AST</div>
          <div>
            <h1>Token Transfer</h1>
            <p>
              ERC-20 Token on <span>BSC Testnet</span>
            </p>
          </div>
        </div>

        <div className="top-actions">
          <button className="network-pill" type="button">
            <span className="live-dot" />
            BSC Testnet
            <span className="chevron">⌄</span>
          </button>
          <button
            className="wallet-pill"
            type="button"
            onClick={connectWallet}
            disabled={isConnecting}
          >
            <span className="avatar">{isConnected ? "AT" : "?"}</span>
            {isConnecting
              ? "Connecting..."
              : isConnected
                ? shortenAddress(account)
                : "Connect Wallet"}
            <span className="chevron">⌄</span>
          </button>
        </div>
      </header>

      <section className="layout">
        <aside className="left-panel">
          <WalletCard isConnected={isConnected} account={account} />

          <section className="balance-card">
            <button
              className="refresh-button"
              type="button"
              onClick={refreshBalance}
              disabled={!isConnected || isRefreshing}
              aria-label="Refresh balance"
            >
              {isRefreshing ? "…" : "↻"}
            </button>
            <div className="token-row">
              <div className="token-icon">
                T<span>◆</span>
              </div>
              <div>
                <p className="muted-title">Token Balance</p>
                <strong>
                  {formattedBalance} <span>{token.symbol}</span>
                </strong>
                <small>Assignment Token</small>
              </div>
            </div>
          </section>

          <section className="network-card">
            <div className="cube-icon">◇</div>
            <div>
              <strong>You are on BSC Testnet</strong>
              <p>You can send and receive tokens on BSC Testnet network.</p>
            </div>
          </section>
        </aside>

        <section className="right-panel">
          <form className="send-card" onSubmit={transferTokens}>
            <div className="card-heading">
              <div className="send-icon">➤</div>
              <div>
                <h2>Send Tokens</h2>
                <p>Transfer your tokens to another wallet address.</p>
              </div>
            </div>

            <label htmlFor="recipientAddress">Recipient Address</label>
            <div className="address-input">
              <input
                id="recipientAddress"
                name="recipientAddress"
                placeholder="0x12A7...E45f"
                autoComplete="off"
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
              />
              <span className={ethers.isAddress(recipient.trim()) ? "valid" : ""}>
                ✓
              </span>
            </div>

            <label htmlFor="transferAmount">Amount</label>
            <div className="amount-input">
              <input
                id="transferAmount"
                name="transferAmount"
                placeholder="100"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <div className="token-select">
                <span>T</span>
                {token.symbol}
                <b>⌄</b>
              </div>
            </div>

            <div className="quick-actions">
              {[25, 50, 75].map((percent) => (
                <button
                  key={percent}
                  type="button"
                  onClick={() => fillPercent(percent)}
                  disabled={token.balance === null}
                >
                  {percent}%
                </button>
              ))}
              <button
                type="button"
                onClick={() => fillPercent(100)}
                disabled={token.balance === null}
              >
                Max
              </button>
            </div>

            <p className="available">
              Available Balance:{" "}
              <strong>
                {formattedBalance} {token.symbol}
              </strong>
            </p>

            <button className="send-button" type="submit" disabled={!canSend}>
              <span>➤</span>
              {isSending ? "Sending Tokens..." : "Send Tokens"}
            </button>
          </form>

          <TransactionStatus status={txStatus} />
        </section>
      </section>

      <p className="safety-note">
        Always make sure you are on the BSC Testnet and double-check the
        recipient address before sending.
      </p>
    </main>
  );
}

function WalletCard({ isConnected, account }) {
  return (
    <section className={`wallet-card ${isConnected ? "connected" : ""}`}>
      <div className="check-circle">{isConnected ? "✓" : "!"}</div>
      <div>
        <strong>{isConnected ? "Wallet Connected" : "Wallet Not Connected"}</strong>
        <h2>{isConnected ? shortenAddress(account) : "Connect wallet"}</h2>
        <div className="chain-row">
          <span className="chain-icon">◇</span>
          BSC Testnet
          <em>{isConnected ? "Connected" : "Waiting"}</em>
        </div>
      </div>
    </section>
  );
}

function TransactionStatus({ status }) {
  const explorerLink = status.hash
    ? `${BSC_TESTNET.blockExplorerUrls[0]}/tx/${status.hash}`
    : "";

  return (
    <section className="tx-card">
      <h2>Transaction Status</h2>
      <div className={`tx-status ${status.state}`}>
        <div className="tx-icon">
          {status.state === "pending" ? "…" : status.state === "failed" ? "!" : "✓"}
        </div>
        <div className="tx-copy">
          <strong>{status.title}</strong>
          <p>{status.message}</p>
          {explorerLink ? (
            <a href={explorerLink} target="_blank" rel="noreferrer">
              View on BscScan ↗
            </a>
          ) : null}
        </div>
        {status.hash ? (
          <div className="tx-meta">
            <span>Tx Hash: {shortenAddress(status.hash)}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function assertMetaMask() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not available in this browser.");
  }
}

function isValidAmount(value) {
  if (!value.trim()) return false;
  if (!/^\d+(\.\d+)?$/.test(value.trim())) return false;

  return Number(value) > 0;
}

function shortenAddress(address) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatTokenAmount(value, decimals) {
  const formatted = ethers.formatUnits(value, decimals);
  const [whole, fraction = ""] = formatted.split(".");

  if (!fraction) return whole;

  const trimmedFraction = fraction.slice(0, 4).replace(/0+$/, "");
  return trimmedFraction ? `${whole}.${trimmedFraction}` : whole;
}
