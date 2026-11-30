import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { Identity, Role } from "./types";

export function secretKey() {
  const value = process.env.ENCRYPTION_KEY || "0123456789abcdef0123456789abcdef";
  return crypto.createHash("sha256").update(value).digest();
}

export function encryptSecret(value: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(value: string) {
  const [ivHex, tagHex, encryptedHex] = value.split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", secretKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedHex, "hex")), decipher.final()]).toString("utf8");
}

export function signToken(identity: Identity) {
  return jwt.sign(identity, process.env.JWT_SECRET || "development-secret-change-before-production", {
    expiresIn: "15m",
  });
}

export function verifyToken(token: string): Identity {
  return jwt.verify(token, process.env.JWT_SECRET || "development-secret-change-before-production") as Identity;
}

export function canAccess(identity: Identity, tenantId: string, roleRequired?: Role[]) {
  if (identity.tenantId !== tenantId) return false;
  return !roleRequired || roleRequired.includes(identity.role);
}
