import { randomBytes, webcrypto } from "node:crypto";

async function createPbkdf2Hash(password: string): Promise<string> {
  const iterations = 100000;
  const salt = randomBytes(16);
  const saltHex = salt.toString("hex");
  const encoder = new TextEncoder();

  const keyMaterial = await webcrypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await webcrypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  const hashHex = Buffer.from(bits).toString("hex");
  return `pbkdf2_sha256$${iterations}$${saltHex}$${hashHex}`;
}

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("Usage: npm run hash-password -- <your-password>");
    process.exit(1);
  }
  const formatted = await createPbkdf2Hash(arg);
  console.log(formatted);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
