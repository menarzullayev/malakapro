/**
 * Access routes accept access tokens only. A refresh token is signed with the same secret, so without a check it
 * would open the routes too: every access route refuses it (401), the refresh route still takes it.
 * Covered: a user route, a materials file (the Bearer branch of FileAccessGuard), the live socket handshake.
 */
import { test } from "vitest";
import assert from "node:assert";
import { io } from "socket.io-client";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";

function socketResult(origin, token) {
  return new Promise((resolve) => {
    const socket = io(origin, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });
    const done = (result) => {
      socket.close();
      resolve(result);
    };
    socket.on("auth_error", () => done("auth_error"));
    socket.on("connect_error", () => done("connect_error"));
    socket.on("connect", () => setTimeout(() => done("connected"), 1000));
    setTimeout(() => done("timeout"), 8000);
  });
}

test("access routes accept access tokens only", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9440, tag: "acc" });
  const { BASE } = api;
  const origin = BASE.replace(/\/api\/v1$/, "");
  try {
    const u = await login(BASE, { id: 999300001, first_name: "Tokens", language_code: "uz" });
    const refreshH = { Authorization: `Bearer ${u.refresh}` };

    // user route
    assert.equal(
      (await fetch(`${BASE}/user/profile`, { headers: u.H })).status,
      200,
      "access token works",
    );
    assert.equal(
      (await fetch(`${BASE}/user/profile`, { headers: refreshH })).status,
      401,
      "refresh token refused",
    );

    // file route: a materials file with a signed URL, read with a Bearer header
    const mods = (await (await fetch(`${BASE}/material-modules?lang=uz`, { headers: u.H })).json())
      .data;
    const freeMod = mods.find((m) => m.hasAccess);
    assert.ok(freeMod, "a free material module exists in the seed");
    const md = (
      await (await fetch(`${BASE}/material-modules/${freeMod.id}?lang=uz`, { headers: u.H })).json()
    ).data;
    const tp = (
      await (
        await fetch(`${BASE}/material-topics/${md.topics[0].id}?lang=uz`, { headers: u.H })
      ).json()
    ).data;
    const file = tp.files.find((f) => f.available);
    assert.ok(file && file.downloadUrl, "an available file exists in the seed");
    const fileUrl = origin + file.downloadUrl;
    assert.equal(
      (await fetch(fileUrl, { headers: u.H })).status,
      200,
      "access token reads the file",
    );
    assert.equal(
      (await fetch(fileUrl, { headers: refreshH })).status,
      401,
      "refresh token refused on the file",
    );

    // socket handshake
    assert.equal(await socketResult(origin, u.access), "connected", "access token connects");
    assert.equal(
      await socketResult(origin, u.refresh),
      "auth_error",
      "refresh token refused on the socket",
    );

    // the refresh route still works, and its new access token is an access token
    const refreshed = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: u.refresh }),
    });
    assert.equal(refreshed.status, 201, "refresh route takes a refresh token");
    const tokens = (await refreshed.json()).data;
    assert.equal(
      (
        await fetch(`${BASE}/user/profile`, {
          headers: { Authorization: `Bearer ${tokens.accessToken}` },
        })
      ).status,
      200,
      "the new access token works",
    );
  } finally {
    await api.stop();
  }
});
