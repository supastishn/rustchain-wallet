import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { getKeyFromPassword, encrypt, decrypt } from "dha-encryption";
import browser from "webextension-polyfill";

/**
 * Encryption key used to protect wallet data in browser storage.
 * Falls back to a default if the environment variable is not set.
 * In production, VITE_APP_ENCRYPTION_KEY should always be configured.
 */
const ENCRYPTION_KEY = import.meta.env.VITE_APP_ENCRYPTION_KEY || "encryption_key";

/**
 * Merges Tailwind CSS classes with conflict resolution.
 * clsx handles conditional class joining, twMerge resolves
 * Tailwind conflicts (e.g., "px-2 px-4" becomes "px-4").
 */
const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs))
}

/**
 * Truncates a wallet address for display, showing the first and last
 * N characters with "..." in between. RTC addresses are long hex strings,
 * so this keeps the UI clean while preserving enough chars for verification.
 */
const formatWalletAddress = (address: string, startLength: number = 10, endLength: number = 10): string => {
  return `${address.slice(0, startLength)}....${address.slice(-endLength)}`;
};

/**
 * Converts an ArrayBuffer (raw binary from encryption) to a hex string
 * for safe storage in browser.storage.local, which only accepts strings.
 * Each byte becomes a 2-char hex representation (e.g., 0x0A -> "0a").
 */
const arrayBufferToHex = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes).map(byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Reverses arrayBufferToHex: parses a hex string back into an ArrayBuffer
 * so it can be fed to the decryption function. Splits the hex string into
 * 2-char pairs and converts each pair back to a byte.
 */
const hexToArrayBuffer = (hex: string): ArrayBuffer => {
  const bytes = new Uint8Array(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
  return bytes.buffer;
}

/**
 * Encrypts a value and stores it in browser.storage.local.
 *
 * Why encrypt? Wallet data (mnemonic, private key) must never be stored
 * in plaintext. Even browser.storage.local is accessible to the extension,
 * so encryption adds a layer of protection if the storage is dumped.
 *
 * Flow: value -> AES encrypt with derived key -> hex encode -> store
 */
const saveToBrowserStorage = async (key: string, value: string | null): Promise<void> => {
  try {
    // Derive an AES key from the master password using PBKDF2
    const keyObject = await getKeyFromPassword(ENCRYPTION_KEY);
    const encryptedValue = value ? await encrypt(value, keyObject) : null;
    // Convert binary ciphertext to hex for JSON-safe storage
    const hexValue = encryptedValue ? arrayBufferToHex(encryptedValue) : null;

    browser.storage.local.set({ [key]: hexValue }).then(() => {
      console.log(`${key} saved to browser storage`);
    }).catch((error: unknown) => {
      console.error(`Error saving ${key} to browser storage:`, error);
    });
  } catch (error) {
    console.error(`Error saving ${key} to browser storage:`, error);
  }
};

/**
 * Decrypts a hex-encoded ciphertext back to the original plaintext string.
 * Reverses the saveToBrowserStorage flow: hex -> ArrayBuffer -> AES decrypt.
 */
const decryptValue = async (value: string | undefined): Promise<string | null> => {
  const keyObject = await getKeyFromPassword(ENCRYPTION_KEY);
  const arrayBuffer = value ? hexToArrayBuffer(value) : null;
  const decryptedValue = arrayBuffer ? await decrypt(arrayBuffer, keyObject) : null;
  return decryptedValue;
};

/**
 * Loads and decrypts a value from browser.storage.local.
 * Uses a callback pattern because this is called from useEffect in the
 * WalletProvider, where the setState functions are passed directly.
 *
 * Flow: read hex from storage -> convert to ArrayBuffer -> AES decrypt -> callback
 */
const loadFromChromeStorage = (key: string, callback: (value: string | null) => void): void => {
  try {
    browser.storage.local.get(key).then((result: Record<string, unknown>) => {
      console.log("***** result", result);
      decryptValue(result[key] as string | undefined).then((decryptedValue) => {
        callback(decryptedValue);
      }).catch((error: unknown) => {
        console.error(`Error decrypting ${key} from browser storage:`, error);
      });
    }).catch((error: unknown) => {
      console.error(`Error loading ${key} from browser storage:`, error);
    });
  } catch (error) {
    console.error(`Error loading ${key} from browser storage:`, error);
  }
};

/**
 * Wipes all wallet data from browser storage. Called when the user
 * resets their wallet. This is irreversible: if the mnemonic is not
 * backed up, the wallet and its funds are permanently lost.
 */
const clearBrowserStorage = async (): Promise<void> => {
  try {
    await browser.storage.local.clear();
    console.log("All browser storage cleared successfully");
  } catch (error) {
    console.error("Error clearing browser storage:", error);
  }
};

export {
  cn, formatWalletAddress, saveToBrowserStorage, loadFromChromeStorage, clearBrowserStorage
}
