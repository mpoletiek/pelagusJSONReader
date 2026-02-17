#!/usr/bin/env node
/**
 * Decrypt and read encrypted Ethereum keystore (v3) JSON files.
 * Supports standard Web3 Secret Storage Definition format (aes-128-ctr + scrypt).
 */

import { readFileSync } from "fs";
import { createInterface } from "readline";
import { Wallet } from "ethers";
import { fileURLToPath } from "url";
import { dirname, join, resolve } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const DEFAULT_FILE = join(__dirname, "encrypted.json");

const HELP = `
Usage: pelagus-json-reader [options] [path]

  path                    Path to encrypted keystore JSON
  -f, --file <path>       Path to encrypted keystore JSON
  -o, --output <format>   Output format: json (default), address, private-key
  -h, --help              Show this help

Examples:
  pelagus-json-reader                          # Uses default file, prompts for password
  pelagus-json-reader ./my-keystore.json       # Decrypt specific file
  pelagus-json-reader -o address ./keystore   # Print only the address
  pelagus-json-reader -o private-key ./keystore # Print only the private key
`;

function parseArgs() {
  const args = process.argv.slice(2);
  let filePath = null;
  let outputFormat = "json";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-h" || args[i] === "--help") {
      console.log(HELP.trim());
      process.exit(0);
    }
    if (args[i] === "-f" || args[i] === "--file") {
      filePath = args[++i] ?? null;
      if (!filePath) {
        console.error("--file requires a path");
        process.exit(1);
      }
      continue;
    }
    if (args[i] === "-o" || args[i] === "--output") {
      const val = args[++i] ?? null;
      if (!val || !["json", "address", "private-key"].includes(val)) {
        console.error("--output must be: json, address, or private-key");
        process.exit(1);
      }
      outputFormat = val;
      continue;
    }
    if (!args[i].startsWith("-")) {
      filePath = args[i];
    }
  }

  return { filePath: filePath ? resolve(filePath) : DEFAULT_FILE, outputFormat };
}

/**
 * Normalize keystore JSON for ethers compatibility.
 * Some wallets (e.g. Pelagus) use "Crypto" instead of "crypto".
 */
function normalizeKeystore(obj) {
  const normalized = { ...obj };
  if (normalized.Crypto && !normalized.crypto) {
    normalized.crypto = normalized.Crypto;
    delete normalized.Crypto;
  }
  return normalized;
}

function promptPassword() {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stderr });
    rl.question("Password: ", (password) => {
      rl.close();
      resolve(password);
    });
  });
}

async function main() {
  const { filePath, outputFormat } = parseArgs();
  let password = process.env.KEYS_PASSWORD;

  let json;
  try {
    json = readFileSync(filePath, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") {
      console.error(`File not found: ${filePath}`);
    } else {
      console.error(`Cannot read file: ${filePath}`);
    }
    process.exit(1);
  }

  let keystore;
  try {
    keystore = normalizeKeystore(JSON.parse(json));
  } catch (err) {
    console.error("Invalid JSON in keystore file.");
    process.exit(1);
  }

  if (!password) {
    password = await promptPassword();
  }

  if (!password) {
    console.error("Password is required. Run with --help for options.");
    process.exit(1);
  }

  try {
    const wallet = await Wallet.fromEncryptedJson(JSON.stringify(keystore), password);

    if (outputFormat === "address") {
      console.log(wallet.address);
    } else if (outputFormat === "private-key") {
      console.log(wallet.privateKey);
    } else {
      console.log(JSON.stringify({
        address: wallet.address,
        privateKey: wallet.privateKey,
      }, null, 2));
    }
  } catch (err) {
    if (err.message?.includes("incorrect password") || err.message?.includes("invalid password")) {
      console.error("Invalid password. Double-check and try again.");
    } else {
      console.error("Decryption failed:", err.message);
    }
    process.exit(1);
  }
}

main();
