import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { authenticate, AuthError, registerUser } from "../lib/auth-core";
import { createOAuthState, findOrCreateSsoUser, verifyOAuthState } from "../lib/oauth";
import { one, type Pool } from "../lib/sql";
import { freshDb } from "./db-helper";

let db: Pool;
beforeEach(async () => {
  await db?.end();
  db = await freshDb({ seedData: false });
});
afterAll(async () => {
  await db?.end();
});

describe("acceso con Google", () => {
  it("solo crea cuentas del dominio del Tec", async () => {
    await expect(findOrCreateSsoUser(db, { name: "Bob", email: "bob@gmail.com" })).rejects.toThrow(AuthError);
    expect((await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users"))!.n).toBe(0);
    const id = await findOrCreateSsoUser(db, { name: "Ana", email: "ana@colima.tecnm.mx" });
    expect(await findOrCreateSsoUser(db, { name: "Ana", email: "ANA@colima.tecnm.mx" })).toBe(id);
  });

  it("al activar un registro pendiente descarta su contraseña", async () => {
    const input = { name: "Ana", email: "ana@colima.tecnm.mx", password: "puesta-por-otro" };
    const { userId } = await registerUser(db, input);
    expect(await findOrCreateSsoUser(db, input)).toBe(userId);
    expect(await authenticate(db, input.email, input.password)).toBeNull();
  });

  it("no redirige fuera del sitio", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com"]) {
      expect(verifyOAuthState(createOAuthState(bad))?.returnTo).toBe("/");
    }
    expect(verifyOAuthState(createOAuthState("/pedidos"))?.returnTo).toBe("/pedidos");
  });
});
