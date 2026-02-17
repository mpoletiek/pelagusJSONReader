# Pelagus JSON Reader

Decrypt and read encrypted Ethereum keystore (v3) JSON files. Supports the standard Web3 Secret Storage Definition format (AES-128-CTR + scrypt).

## Quick Start

**Easiest:** Place your encrypted keystore in this folder as `encrypted.json`, then:

```bash
npm install
npm run read
```

Enter your password when prompted. You'll see your address and private key.

**With your own file:**

```bash
npm run read ./path/to/your-keystore.json
```

## Installation Options

| Method | Command |
|--------|---------|
| Run from project | `npm run read` or `npm run decrypt` |
| Global install | `npm install -g .` then `pelagus-json-reader` or `read-keystore` |
| Direct | `node read-keystore.js [path]` |

## Usage

```bash
# Default file, prompt for password
pelagus-json-reader

# Specific file
pelagus-json-reader ./my-keystore.json
pelagus-json-reader -f /path/to/account.json

# Output only what you need
pelagus-json-reader -o address ./keystore.json      # Just the address
pelagus-json-reader -o private-key ./keystore.json  # Just the private key

# Password from environment (for scripts)
KEYS_PASSWORD=yourpassword pelagus-json-reader ./keystore.json

# Help
pelagus-json-reader --help
```

## Output

**Default (JSON):**
```json
{
  "address": "0x...",
  "privateKey": "0x..."
}
```

**With `-o address`:** Prints only the address (one line).

**With `-o private-key`:** Prints only the private key (one line).

## Requirements

- Node.js 18+
- Keystore in v3 format (aes-128-ctr, scrypt)
