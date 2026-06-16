import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { credentialsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  UnlockVaultBody,
  CreateCredentialBody,
  UpdateCredentialBody,
  UpdateCredentialParams,
  GetCredentialParams,
  DeleteCredentialParams,
  RevealCredentialParams,
  RevealCredentialBody,
} from "@workspace/api-zod";
import { encryptPassword, decryptPassword, verifyMasterPassword } from "../lib/crypto.js";
import { addActivityLog } from "./activity.js";

export const vaultRouter = Router();

// POST /api/unlock — validate master password exists (zero-knowledge: no stored master)
vaultRouter.post("/unlock", async (req: Request, res: Response) => {
  const parsed = UnlockVaultBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  // Check if any credential exists to verify against
  const credentials = await db.select().from(credentialsTable).limit(1);
  if (credentials.length === 0) {
    // No credentials yet — any password is "valid" (first setup)
    res.json({ success: true, sessionToken: "session-" + Date.now() });
    return;
  }

  const cred = credentials[0];
  const valid = await verifyMasterPassword(
    cred.encryptedPassword,
    cred.iv,
    cred.salt,
    parsed.data.masterPassword,
  );

  if (!valid) {
    res.status(401).json({ error: "Invalid master password" });
    return;
  }

  res.json({ success: true, sessionToken: "session-" + Date.now() });
});

// GET /api/credentials
vaultRouter.get("/credentials", async (_req: Request, res: Response) => {
  const rows = await db.select({
    id: credentialsTable.id,
    siteName: credentialsTable.siteName,
    siteUrl: credentialsTable.siteUrl,
    username: credentialsTable.username,
    riskTier: credentialsTable.riskTier,
    notes: credentialsTable.notes,
    lastAccessedAt: credentialsTable.lastAccessedAt,
    createdAt: credentialsTable.createdAt,
    updatedAt: credentialsTable.updatedAt,
  }).from(credentialsTable).orderBy(credentialsTable.createdAt);

  res.json(rows.map(r => ({
    ...r,
    lastAccessedAt: r.lastAccessedAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  })));
});

// POST /api/credentials
vaultRouter.post("/credentials", async (req: Request, res: Response) => {
  const parsed = CreateCredentialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { siteName, siteUrl, username, password, notes, masterPassword } = parsed.data;
  const mp = masterPassword ?? "default-master-key";

  const { ciphertext, iv, salt } = await encryptPassword(password, mp);

  const [row] = await db.insert(credentialsTable).values({
    siteName,
    siteUrl,
    username,
    encryptedPassword: ciphertext,
    iv,
    salt,
    riskTier: "Medium",
    notes: notes ?? null,
  }).returning();

  await addActivityLog("credential_added", `Added credential for ${siteName} (${username})`);

  res.status(201).json({
    id: row.id,
    siteName: row.siteName,
    siteUrl: row.siteUrl,
    username: row.username,
    riskTier: row.riskTier,
    notes: row.notes,
    lastAccessedAt: null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// GET /api/credentials/:id
vaultRouter.get("/credentials/:id", async (req: Request, res: Response) => {
  const parsed = GetCredentialParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [row] = await db.select().from(credentialsTable).where(eq(credentialsTable.id, parsed.data.id));
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json({
    id: row.id,
    siteName: row.siteName,
    siteUrl: row.siteUrl,
    username: row.username,
    riskTier: row.riskTier,
    notes: row.notes,
    lastAccessedAt: row.lastAccessedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// PATCH /api/credentials/:id
vaultRouter.patch("/credentials/:id", async (req: Request, res: Response) => {
  const paramsParsed = UpdateCredentialParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateCredentialBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { siteName, siteUrl, username, password, notes, masterPassword } = bodyParsed.data;
  const mp = masterPassword ?? "default-master-key";

  const updates: Partial<typeof credentialsTable.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (siteName !== undefined) updates.siteName = siteName;
  if (siteUrl !== undefined) updates.siteUrl = siteUrl;
  if (username !== undefined) updates.username = username;
  if (notes !== undefined) updates.notes = notes;
  if (password !== undefined) {
    const { ciphertext, iv, salt } = await encryptPassword(password, mp);
    updates.encryptedPassword = ciphertext;
    updates.iv = iv;
    updates.salt = salt;
  }

  const [row] = await db.update(credentialsTable)
    .set(updates)
    .where(eq(credentialsTable.id, paramsParsed.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json({
    id: row.id,
    siteName: row.siteName,
    siteUrl: row.siteUrl,
    username: row.username,
    riskTier: row.riskTier,
    notes: row.notes,
    lastAccessedAt: row.lastAccessedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// DELETE /api/credentials/:id
vaultRouter.delete("/credentials/:id", async (req: Request, res: Response) => {
  const parsed = DeleteCredentialParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  await db.delete(credentialsTable).where(eq(credentialsTable.id, parsed.data.id));
  res.status(204).send();
});

// POST /api/credentials/:id/reveal
vaultRouter.post("/credentials/:id/reveal", async (req: Request, res: Response) => {
  const paramsParsed = RevealCredentialParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = RevealCredentialBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [row] = await db.select().from(credentialsTable).where(eq(credentialsTable.id, paramsParsed.data.id));
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  try {
    const plaintext = await decryptPassword(
      row.encryptedPassword,
      row.iv,
      row.salt,
      bodyParsed.data.masterPassword,
    );

    // Update lastAccessedAt
    await db.update(credentialsTable)
      .set({ lastAccessedAt: new Date() })
      .where(eq(credentialsTable.id, row.id));

    res.json({ password: plaintext, credentialId: row.id });
  } catch {
    res.status(401).json({ error: "Invalid master password" });
  }
});
