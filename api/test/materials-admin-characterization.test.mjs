/**
 * Characterization of the materials admin routes (materials-admin.controller.ts, materials-admin.service.ts)
 * through the e2e server. The answers are recorded in golden/materials-admin-characterization.json; a replay must
 * give the same answers. Cases per route: success, unknown id, invalid body (where the service answers 400),
 * wrong role and no token. Cases whose only content is a missing validation are left out (see the rollout notes).
 */
import { test } from "vitest";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";
import { goldenFile } from "./support/golden.mjs";

const UNKNOWN = "00000000-0000-4000-8000-000000000000";
const PDF_BASE64 = "JVBERi0xLjQK"; // "%PDF-1.4\n"

test("materials admin routes: golden answers, replayed", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9420, tag: "matadm" });
  const { BASE, prisma } = api;
  const golden = goldenFile("materials-admin-characterization");
  try {
    await login(BASE, { id: 999200001, first_name: "MatAdmin", language_code: "uz" });
    await prisma.user.update({ where: { telegramId: "999200001" }, data: { role: "admin" } });
    const admin = await login(BASE, { id: 999200001, first_name: "MatAdmin", language_code: "uz" });
    const plain = await login(BASE, { id: 999200002, first_name: "MatPlain", language_code: "uz" });
    const A = admin.H;
    const U = plain.H;
    const none = {};

    /** Ids of the rows this test created; list answers keep only these (shared databases hold other files' rows). */
    const mine = new Set();
    const ownOnly = (data) => (Array.isArray(data) ? data.filter((x) => mine.has(x.id)) : data);

    const call = async (name, method, path, headers, body) => {
      const init = { method, headers: { ...headers } };
      if (body !== undefined) {
        init.headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }
      const res = await fetch(`${BASE}${path}`, init);
      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        json = text;
      }
      if (res.status < 300 && json?.data?.id) mine.add(json.data.id);
      const answer = { status: res.status, body: json };
      if (name.includes(".list") && res.status === 200)
        answer.body = { ...json, data: ownOnly(json.data) };
      golden.record(name, answer);
      return { status: res.status, body: json };
    };

    // ───────── modules ─────────
    const m1 = await call("modules.create.ok", "POST", "/admin/material-modules", A, {
      category: "kindergarten",
      order: 1,
      tier: "standart",
      translations: [
        { lang: "uz", name: "Char modul", description: "Tavsif" },
        { lang: "ru", name: "Modul ru" },
      ],
      topics: [
        { translations: [{ lang: "uz", name: "Mavzu bir" }] },
        { order: 5, translations: [{ lang: "uz", name: "Mavzu ikki" }] },
      ],
    });
    const moduleId = m1.body.data.id;
    const m2 = await call("modules.create.demo", "POST", "/admin/material-modules", A, {
      category: "school",
      order: 2,
      tier: "demo",
      translations: [{ lang: "uz", name: "Demo modul" }],
    });
    const demoModuleId = m2.body.data.id;
    await call("modules.list", "GET", "/admin/material-modules", A);
    await call("modules.list.wrongRole", "GET", "/admin/material-modules", U);
    await call("modules.list.noToken", "GET", "/admin/material-modules", none);
    await call("modules.patch.ok", "PATCH", `/admin/material-modules/${moduleId}`, A, {
      tier: "pro",
      order: 3,
      isActive: false,
      translations: [
        { lang: "uz", name: "  Yangi nom  ", description: " yangi " },
        { lang: "en", name: "" },
      ],
    });
    await call("modules.patch.unknown", "PATCH", `/admin/material-modules/${UNKNOWN}`, A, {
      order: 9,
    });
    await call("modules.patch.wrongRole", "PATCH", `/admin/material-modules/${moduleId}`, U, {
      order: 9,
    });
    const topics = await call(
      "modules.topics.add.ok",
      "POST",
      `/admin/material-modules/${moduleId}/topics`,
      A,
      {
        order: 7,
        translations: [{ lang: "uz", name: "Qo'shilgan mavzu" }],
      },
    );
    await call(
      "modules.topics.add.unknown",
      "POST",
      `/admin/material-modules/${UNKNOWN}/topics`,
      A,
      {
        translations: [{ lang: "uz", name: "x" }],
      },
    );

    // ───────── files ─────────
    const topicId = topics.body.data.id;
    const up = await call("files.upload.ok", "POST", `/admin/materials/${topicId}/upload`, A, {
      type: "pdf",
      order: 1,
      mime: "application/pdf",
      base64: PDF_BASE64,
      translations: [{ lang: "uz", name: "Konspekt" }],
    });
    const fileId = up.body.data.id;
    await call("files.upload.badType", "POST", `/admin/materials/${topicId}/upload`, A, {
      type: "docx",
      base64: PDF_BASE64,
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("files.upload.noContent", "POST", `/admin/materials/${topicId}/upload`, A, {
      type: "pdf",
      base64: "",
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("files.upload.emptyBytes", "POST", `/admin/materials/${topicId}/upload`, A, {
      type: "pdf",
      base64: "=",
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("files.upload.unknownTopic", "POST", `/admin/materials/${UNKNOWN}/upload`, A, {
      type: "pdf",
      base64: PDF_BASE64,
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("files.upload.wrongRole", "POST", `/admin/materials/${topicId}/upload`, U, {
      type: "pdf",
      base64: PDF_BASE64,
      translations: [{ lang: "uz", name: "x" }],
    });
    const tg = await call(
      "files.register.ok",
      "POST",
      `/admin/materials/${topicId}/register-telegram`,
      A,
      {
        type: "video",
        fileId: "AgACAgIAAxkBAAIB-characterization",
        gate: "tier",
        mime: "video/mp4",
        translations: [{ lang: "uz", name: "Video" }],
      },
    );
    const tgFileId = tg.body.data.id;
    await call(
      "files.register.defaultGate",
      "POST",
      `/admin/materials/${topicId}/register-telegram`,
      A,
      {
        type: "audio",
        fileId: "CQACAgIAAxkBAAIC-characterization",
        translations: [{ lang: "uz", name: "Audio" }],
      },
    );
    await call(
      "files.register.badType",
      "POST",
      `/admin/materials/${topicId}/register-telegram`,
      A,
      {
        type: "docx",
        fileId: "x",
        translations: [{ lang: "uz", name: "x" }],
      },
    );
    await call(
      "files.register.noFileId",
      "POST",
      `/admin/materials/${topicId}/register-telegram`,
      A,
      {
        type: "image",
        fileId: "   ",
        translations: [{ lang: "uz", name: "x" }],
      },
    );
    await call(
      "files.register.unknownTopic",
      "POST",
      `/admin/materials/${UNKNOWN}/register-telegram`,
      A,
      {
        type: "image",
        fileId: "AgAC",
        translations: [{ lang: "uz", name: "x" }],
      },
    );
    await call("files.delete.ok", "DELETE", `/admin/material-files/${fileId}`, A);
    await call("files.delete.unknown", "DELETE", `/admin/material-files/${UNKNOWN}`, A);
    await call("files.delete.telegram", "DELETE", `/admin/material-files/${tgFileId}`, A);
    await call("files.delete.wrongRole", "DELETE", `/admin/material-files/${fileId}`, U);

    // ───────── topics and modules (deletion cascades) ─────────
    const extra = await call(
      "topics.add.forDelete",
      "POST",
      `/admin/material-modules/${demoModuleId}/topics`,
      A,
      {
        translations: [{ lang: "uz", name: "O'chiriladigan" }],
      },
    );
    const extraTopicId = extra.body.data.id;
    await call("topics.delete.ok", "DELETE", `/admin/material-topics/${extraTopicId}`, A);
    await call("topics.delete.unknown", "DELETE", `/admin/material-topics/${UNKNOWN}`, A);
    await call("topics.delete.wrongRole", "DELETE", `/admin/material-topics/${topicId}`, U);
    await call("modules.delete.ok", "DELETE", `/admin/material-modules/${demoModuleId}`, A);
    await call("modules.delete.unknown", "DELETE", `/admin/material-modules/${UNKNOWN}`, A);
    await call("modules.delete.wrongRole", "DELETE", `/admin/material-modules/${moduleId}`, U);
    await call("modules.list.afterDelete", "GET", "/admin/material-modules", A);

    golden.finish();
  } finally {
    await api.stop();
  }
});
