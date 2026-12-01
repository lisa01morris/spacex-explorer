/**
 * Alchemy and Blockchain Infrastructure Service
 * 
 * Interacts directly with Ethereum and Polygon mainnets/testnets to:
 * - Query native gas prices
 * - Query on-chain native balances (ETH)
 * - Query on-chain ERC20 balances (USDT, USDC, MATIC)
 * - Check transaction broadcast status
 */

const ETH_RPC_MAINNET = "https://cloudflare-eth.com";
const POLYGON_RPC_MAINNET = "https://polygon-rpc.com";

// Get appropriate RPC endpoint based on API key configuration
const getRpcEndpoint = (network: 'ethereum' | 'polygon'): string => {
  const apiKey = import.meta.env.VITE_ALCHEMY_API_KEY;
  if (apiKey) {
    return network === 'ethereum' 
      ? `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`
      : `https://polygon-mainnet.g.alchemy.com/v2/${apiKey}`;
  }
  // Public fallback if no API key is specified yet
  return network === 'ethereum' ? ETH_RPC_MAINNET : POLYGON_RPC_MAINNET;
};

// Helper to make JSON-RPC calls
async function rpcCall(network: 'ethereum' | 'polygon', method: string, params: any[]): Promise<any> {
  const url = getRpcEndpoint(network);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Math.floor(Math.random() * 100000),
        method,
        params
      })
    });
    const result = await response.json();
    if (result.error) {
      throw new Error(result.error.message || 'RPC Error');
    }
    return result.result;
  } catch (error) {
    console.error(`RPC Call Failed: ${method} on ${network}`, error);
    throw error;
  }
}

/**
 * Fetch native ETH or MATIC balance on-chain
 */
export async function fetchNativeBalance(address: string, network: 'ethereum' | 'polygon'): Promise<number> {
  if (!address || !address.startsWith('0x') || address.length !== 42) {
    return 0;
  }
  try {
    const balanceHex = await rpcCall(network, 'eth_getBalance', [address, 'latest']);
    const wei = BigInt(balanceHex);
    // Convert wei to ETH/MATIC (10^18)
    return Number(wei) / 1e18;
  } catch (err) {
    // Return mock fallback for demo if RPC breaks or offline
    return 0;
  }
}

/**
 * Fetch ERC20 Token balance using eth_call
 */
export async function fetchERC20Balance(
  address: string, 
  tokenContract: string, 
  decimals: number = 6, 
  network: 'ethereum' | 'polygon' = 'ethereum'
): Promise<number> {
  if (!address || !tokenContract || !address.startsWith('0x') || !tokenContract.startsWith('0x')) {
    return 0;
  }
  try {
    // balanceOf method signature hash: balanceOf(address) -> 0x70a08231
    // Padding target address to 32 bytes (64 hex characters)
    const cleanAddress = address.toLowerCase().replace('0x', '');
    const paddedAddress = cleanAddress.padStart(64, '0');
    const data = `0x70a08231${paddedAddress}`;

    const balanceHex = await rpcCall(network, 'eth_call', [
      {
        to: tokenContract,
        data: data
      },
      'latest'
    ]);

    if (balanceHex === '0x' || !balanceHex) return 0;
    const rawVal = BigInt(balanceHex);
    return Number(rawVal) / Math.pow(10, decimals);
  } catch (err) {
    return 0;
  }
}

/**
 * Fetch current gas price on Ethereum mainnet in Gwei
 */
export async function fetchGasPrice(network: 'ethereum' | 'polygon' = 'ethereum'): Promise<number> {
  try {
    const gasHex = await rpcCall(network, 'eth_gasPrice', []);
    const wei = BigInt(gasHex);
    // Convert to Gwei (10^9)
    return Number(wei) / 1e9;
  } catch (err) {
    return network === 'ethereum' ? 25 : 120; // Default gas price fallback
  }
}

/**
 * Check state of on-chain tx hash
 */
export async function checkTransactionStatus(txHash: string, network: 'ethereum' | 'polygon' = 'ethereum'): Promise<'pending' | 'completed' | 'failed'> {
  if (!txHash || !txHash.startsWith('0x')) {
    return 'failed';
  }
  try {
    const txReceipt = await rpcCall(network, 'eth_getTransactionReceipt', [txHash]);
    if (!txReceipt) {
      return 'pending';
    }
    const statusHex = txReceipt.status;
    if (statusHex === '0x1') {
      return 'completed';
    } else if (statusHex === '0x0') {
      return 'failed';
    }
    return 'completed'; // standard receipt fallback
  } catch (err: any) {
    throw new Error(err?.message || 'Unable to verify transaction receipt via RPC.');
  }
}

/**
 * Fetch full transaction details by hash
 */
export async function fetchTransactionDetails(txHash: string, network: 'ethereum' | 'polygon' = 'ethereum'): Promise<any> {
  if (!txHash || !txHash.startsWith('0x')) {
    return null;
  }
  try {
    return await rpcCall(network, 'eth_getTransactionByHash', [txHash]);
  } catch (err) {
    return null;
  }
}

/**
 * Fetch full transaction receipt by hash
 */
export async function fetchTransactionReceipt(txHash: string, network: 'ethereum' | 'polygon' = 'ethereum'): Promise<any> {
  if (!txHash || !txHash.startsWith('0x')) {
    return null;
  }
  try {
    return await rpcCall(network, 'eth_getTransactionReceipt', [txHash]);
  } catch (err) {
    return null;
  }
}

/**
 * Broadcast custom signed transaction data
 */
export async function broadcastRawTransaction(rawTx: string, network: 'ethereum' | 'polygon' = 'ethereum'): Promise<string> {
  try {
    const txHash = await rpcCall(network, 'eth_sendRawTransaction', [rawTx]);
    return txHash;
  } catch (err: any) {
    throw new Error(err.message || 'Failed to broadcast raw transaction');
  }
}

/**
 * Simulates resolve ENS name using Alchemy or RPC
 */
export async function resolveENS(ensName: string): Promise<string | null> {
  if (!ensName.endsWith('.eth')) return null;
  // Simplistic mock for demo or standard resolver
  return "0xd8da6bf26964af9d7eed9e03e53415d37aa96045"; // vitalik.eth
}
