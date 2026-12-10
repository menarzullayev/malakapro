/**
 * Characterization of the admin routes (admin.controller.ts, admin.service.ts) through the e2e server. Each case
 * records the real answer (status and body) in golden/admin-characterization.json; a replay must give the same
 * answers. Cases per route: success, unknown id, invalid body, empty list, wrong role and no token. Role changes
 * are not covered here (they are a permission question, see the rollout notes).
 */
import { test } from "vitest";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";
import { goldenFile } from "./support/golden.mjs";

const UNKNOWN = "00000000-0000-4000-8000-000000000000";
const SORTED = new Set(["tests.list", "users.list.all", "users.list.search", "users.list.role"]);

test("admin routes: golden answers, replayed", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9400, tag: "adm" });
  const { BASE, prisma } = api;
  const golden = goldenFile("admin-characterization");
  try {
    // Roles are read from the database at login: make one admin, one plain user and one target user.
    await login(BASE, { id: 999100001, first_name: "CharAdmin", language_code: "uz" });
    await prisma.user.update({ where: { telegramId: "999100001" }, data: { role: "admin" } });
    const admin = await login(BASE, {
      id: 999100001,
      first_name: "CharAdmin",
      language_code: "uz",
    });
    const plain = await login(BASE, {
      id: 999100002,
      first_name: "CharPlain",
      language_code: "uz",
    });
    await login(BASE, { id: 999100003, first_name: "CharTarget", language_code: "uz" });
    const target = await prisma.user.findUnique({ where: { telegramId: "999100003" } });

    const A = admin.H;
    const U = plain.H;
    const none = {};

    /** One answer: `expect` is recorded under `name`; `sort` for lists ordered by creation time. */
    /** Ids of the rows this test created; list answers keep only these (shared databases hold other files' rows). */
    const mine = new Set();
    const ownOnly = (data) => {
      if (Array.isArray(data)) return data.filter((x) => mine.has(x.id));
      if (data && Array.isArray(data.rows))
        return { ...data, rows: data.rows.filter((x) => mine.has(x.id)) };
      return data;
    };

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
      golden.record(name, answer, { sort: SORTED.has(name) });
      return { status: res.status, body: json };
    };

    const lang = (text, l = "uz") => [{ lang: l, title: text }];
    const q = (content) => ({
      translations: [{ lang: "uz", content }],
      options: [
        { isCorrect: true, translations: [{ lang: "uz", text: "A" }] },
        { isCorrect: false, translations: [{ lang: "uz", text: "B" }] },
      ],
    });

    for (const tg of ["999100001", "999100002", "999100003"]) {
      mine.add((await prisma.user.findUnique({ where: { telegramId: tg } })).id);
    }

    // ───────── tests ─────────
    const created = await call("tests.create.ok", "POST", "/admin/tests", A, {
      translations: lang("Characterization test"),
      timeLimit: 300,
      tier: "free",
      passScore: 60,
      questions: [q("First question"), q("Second question")],
    });
    const testId = created.body.data.id;
    await call("tests.create.wrongRole", "POST", "/admin/tests", U, {
      translations: lang("x"),
      questions: [],
    });
    await call("tests.create.noToken", "POST", "/admin/tests", none, {
      translations: lang("x"),
      questions: [],
    });
    await call("tests.list", "GET", "/admin/tests", A);
    await call("tests.list.wrongRole", "GET", "/admin/tests", U);
    await call("tests.get.ok", "GET", `/admin/tests/${testId}?lang=uz`, A);
    await call("tests.get.ruFallsBackToUz", "GET", `/admin/tests/${testId}?lang=ru`, A);
    await call("tests.get.unknown", "GET", `/admin/tests/${UNKNOWN}`, A);
    await call("tests.patch.ok", "PATCH", `/admin/tests/${testId}`, A, {
      timeLimit: 90,
      passScore: 70,
      tier: "pro",
      kind: "exam",
      isDemo: true,
      isActive: true,
    });
    await call("tests.patch.unknown", "PATCH", `/admin/tests/${UNKNOWN}`, A, { timeLimit: 1 });
    await call("tests.patch.wrongRole", "PATCH", `/admin/tests/${testId}`, U, { timeLimit: 1 });

    // questions and options of the test
    const added = await call("questions.add.ok", "POST", `/admin/tests/${testId}/questions`, A, {
      ...q("Third question"),
      type: "single_choice",
      points: 2,
      order: 5,
      topicId: null,
    });
    const questionId = added.body.data.id;
    await call("questions.add.unknownTest", "POST", `/admin/tests/${UNKNOWN}/questions`, A, q("x"));
    await call("questions.patch.ok", "PATCH", `/admin/questions/${questionId}`, A, {
      points: 3,
      translations: [{ lang: "ru", content: "Tretiy vopros" }],
    });
    await call("questions.patch.unknown", "PATCH", `/admin/questions/${UNKNOWN}`, A, { points: 3 });
    const option = await call(
      "options.add.ok",
      "POST",
      `/admin/questions/${questionId}/options`,
      A,
      {
        isCorrect: false,
        translations: [{ lang: "uz", text: "C" }],
      },
    );
    const optionId = option.body.data.id;
    await call("options.add.unknown", "POST", `/admin/questions/${UNKNOWN}/options`, A, {
      isCorrect: false,
      translations: [{ lang: "uz", text: "C" }],
    });
    await call("options.patch.ok", "PATCH", `/admin/options/${optionId}`, A, {
      isCorrect: true,
      translations: [{ lang: "ru", text: "C ru" }],
    });
    await call("options.patch.unknown", "PATCH", `/admin/options/${UNKNOWN}`, A, {
      isCorrect: true,
    });
    await call("options.delete.ok", "DELETE", `/admin/options/${optionId}`, A);
    await call("options.delete.unknown", "DELETE", `/admin/options/${UNKNOWN}`, A);
    await call("questions.delete.ok", "DELETE", `/admin/questions/${questionId}`, A);
    await call("questions.delete.unknown", "DELETE", `/admin/questions/${UNKNOWN}`, A);
    await call("tests.delete.ok", "DELETE", `/admin/tests/${testId}`, A);
    await call("tests.get.afterDelete", "GET", `/admin/tests/${testId}`, A);
    await call("tests.delete.unknown", "DELETE", `/admin/tests/${UNKNOWN}`, A);
    await call("tests.delete.wrongRole", "DELETE", `/admin/tests/${testId}`, U);

    // ───────── simulators ─────────
    const sim = await call("simulators.create.ok", "POST", "/admin/simulators", A, {
      order: 2,
      tier: "free",
      passPercent: 65,
      color: "#336699",
      stats: [{ key: "trust", label: "Trust", initial: 50 }],
      ranks: [{ min: 0, name: "Novice" }],
      translations: [{ lang: "uz", name: "Characterization simulator" }],
      situations: [
        {
          translations: [{ lang: "uz", content: "A situation" }],
          choices: [
            { statEffects: { trust: 5 }, translations: [{ lang: "uz", text: "Yes" }] },
            { statEffects: { trust: -5 }, translations: [{ lang: "uz", text: "No" }] },
          ],
        },
      ],
    });
    const simId = sim.body.data.id;
    await call("simulators.list", "GET", "/admin/simulators", A);
    await call("simulators.patch.ok", "PATCH", `/admin/simulators/${simId}`, A, {
      passPercent: 70,
      stats: [{ key: "trust", label: "Trust", initial: 40 }],
      ranks: [],
      isActive: true,
    });
    await call("simulators.patch.unknown", "PATCH", `/admin/simulators/${UNKNOWN}`, A, {
      passPercent: 1,
    });
    await call("simulators.detail.ok", "GET", `/admin/simulators/${simId}/detail?lang=uz`, A);
    await call("simulators.detail.unknown", "GET", `/admin/simulators/${UNKNOWN}/detail`, A);
    await call("situations.add.ok", "POST", `/admin/simulators/${simId}/situations`, A, {
      translations: [{ lang: "uz", content: "Second situation" }],
      choices: [
        { translations: [{ lang: "uz", text: "Go" }] },
        { translations: [{ lang: "uz", text: "Stay" }] },
      ],
    });
    await call("situations.add.tooFewChoices", "POST", `/admin/simulators/${simId}/situations`, A, {
      translations: [{ lang: "uz", content: "Short" }],
      choices: [{ translations: [{ lang: "uz", text: "Only" }] }],
    });
    await call(
      "situations.add.unknownSimulator",
      "POST",
      `/admin/simulators/${UNKNOWN}/situations`,
      A,
      {
        translations: [{ lang: "uz", content: "x" }],
        choices: [
          { translations: [{ lang: "uz", text: "a" }] },
          { translations: [{ lang: "uz", text: "b" }] },
        ],
      },
    );
    const situations = await call(
      "simulators.detail.afterAdd",
      "GET",
      `/admin/simulators/${simId}/detail`,
      A,
    );
    const situationId = situations.body.data.situations[0].id;
    await call("situations.delete.ok", "DELETE", `/admin/situations/${situationId}`, A);
    await call("situations.delete.unknown", "DELETE", `/admin/situations/${UNKNOWN}`, A);
    await call("simulators.delete.ok", "DELETE", `/admin/simulators/${simId}`, A);
    await call("simulators.delete.unknown", "DELETE", `/admin/simulators/${UNKNOWN}`, A);
    await call("simulators.list.wrongRole", "GET", "/admin/simulators", U);

    // ───────── courses and lessons ─────────
    const course = await call("courses.create.ok", "POST", "/admin/courses", A, {
      category: "methods",
      order: 3,
      tier: "free",
      isPremium: false,
      isDemo: true,
      translations: [{ lang: "uz", title: "Characterization course", description: "d" }],
      lessons: [
        { translations: [{ lang: "uz", title: "Lesson one", body: "Body one" }] },
        { tier: "pro", translations: [{ lang: "uz", title: "Lesson two", body: "Body two" }] },
      ],
    });
    const courseId = course.body.data.id;
    await call("courses.list", "GET", "/admin/courses", A);
    await call("courses.patch.ok", "PATCH", `/admin/courses/${courseId}`, A, {
      tier: "pro",
      isPremium: true,
      category: "psychology",
    });
    await call("courses.patch.unknown", "PATCH", `/admin/courses/${UNKNOWN}`, A, { tier: "pro" });
    const lesson = await call("lessons.add.ok", "POST", `/admin/courses/${courseId}/lessons`, A, {
      order: 9,
      tier: "free",
      translations: [{ lang: "uz", title: "Lesson three", body: "Body three", stepsJson: "[]" }],
    });
    const lessonId = lesson.body.data.id;
    await call("lessons.add.unknownCourse", "POST", `/admin/courses/${UNKNOWN}/lessons`, A, {
      translations: [{ lang: "uz", title: "x", body: "y" }],
    });
    await call("lessons.patch.ok", "PATCH", `/admin/lessons/${lessonId}`, A, {
      order: 10,
      isActive: true,
      translations: [{ lang: "uz", title: "Lesson three edited", body: "Edited", stepsJson: null }],
    });
    await call("lessons.patch.unknown", "PATCH", `/admin/lessons/${UNKNOWN}`, A, { order: 1 });
    await call("lessons.delete.ok", "DELETE", `/admin/lessons/${lessonId}`, A);
    await call("lessons.delete.unknown", "DELETE", `/admin/lessons/${UNKNOWN}`, A);
    await call("courses.delete.ok", "DELETE", `/admin/courses/${courseId}`, A);
    await call("courses.delete.unknown", "DELETE", `/admin/courses/${UNKNOWN}`, A);
    await call("courses.list.wrongRole", "GET", "/admin/courses", U);

    // ───────── test collections ─────────
    const seedTests = await call("tests.list.forCollection", "GET", "/admin/tests", A);
    const someTestIds = (seedTests.body.data ?? []).slice(0, 2).map((x) => x.id);
    const coll = await call("collections.create.ok", "POST", "/admin/test-collections", A, {
      order: 4,
      translations: [{ lang: "uz", title: "Characterization collection", description: "d" }],
      testIds: someTestIds,
    });
    const collId = coll.body.data.id;
    await call("collections.create.empty", "POST", "/admin/test-collections", A, {
      translations: [{ lang: "uz", title: "Empty collection" }],
    });
    await call("collections.list", "GET", "/admin/test-collections", A);
    await call("collections.patch.ok", "PATCH", `/admin/test-collections/${collId}`, A, {
      isActive: false,
      testIds: someTestIds.slice(0, 1),
    });
    await call("collections.patch.unknown", "PATCH", `/admin/test-collections/${UNKNOWN}`, A, {
      order: 1,
    });
    await call("collections.delete.ok", "DELETE", `/admin/test-collections/${collId}`, A);
    await call("collections.delete.unknown", "DELETE", `/admin/test-collections/${UNKNOWN}`, A);
    await call("collections.list.wrongRole", "GET", "/admin/test-collections", U);

    // ───────── users (role changes are not covered) ─────────
    await call("users.list.all", "GET", "/admin/users?search=Char", A);
    await call("users.list.search", "GET", "/admin/users?search=CharTarget", A);
    await call("users.list.role", "GET", "/admin/users?search=Char&role=user&pageSize=2&page=1", A);
    await call("users.list.emptyPage", "GET", "/admin/users?search=CharNobody&page=999", A);
    await call("users.list.wrongRole", "GET", "/admin/users", U);
    await call("users.patch.premium", "PATCH", `/admin/users/${target.id}`, A, { isPremium: true });
    await call("users.patch.blocked", "PATCH", `/admin/users/${target.id}`, A, { isBlocked: true });
    await call("users.patch.unblocked", "PATCH", `/admin/users/${target.id}`, A, {
      isBlocked: false,
    });
    await call("users.patch.unknown", "PATCH", `/admin/users/${UNKNOWN}`, A, { isPremium: true });
    await call("users.patch.wrongRole", "PATCH", `/admin/users/${target.id}`, U, {
      isPremium: false,
    });

    // ───────── announcements ─────────
    const ann = await call("announcements.create.ok", "POST", "/admin/announcements", A, {
      order: 1,
      isActive: true,
      startsAt: "2026-01-01T00:00:00.000Z",
      endsAt: null,
      translations: [{ lang: "uz", title: "Notice", body: "Text" }],
    });
    const annId = ann.body.data.id;
    await call("announcements.list", "GET", "/admin/announcements", A);
    await call("announcements.patch.ok", "PATCH", `/admin/announcements/${annId}`, A, {
      isActive: false,
      endsAt: "2027-01-01T00:00:00.000Z",
      startsAt: null,
      translations: [{ lang: "ru", title: "Obyavlenie", body: null }],
    });
    await call("announcements.patch.unknown", "PATCH", `/admin/announcements/${UNKNOWN}`, A, {
      order: 2,
    });
    await call("announcements.delete.ok", "DELETE", `/admin/announcements/${annId}`, A);
    await call("announcements.delete.unknown", "DELETE", `/admin/announcements/${UNKNOWN}`, A);
    await call("announcements.list.wrongRole", "GET", "/admin/announcements", U);

    // ───────── modules and topics ─────────
    await call("modules.list", "GET", "/admin/modules", A);
    await call("topics.list", "GET", "/admin/topics", A);
    await call("topics.list.emptyModule", "GET", `/admin/topics?moduleId=${UNKNOWN}`, A);
    const modules = await call("modules.list.forTopic", "GET", "/admin/modules", A);
    const moduleId = modules.body.data[0]?.id ?? UNKNOWN;
    const topic = await call("topics.create.ok", "POST", "/admin/topics", A, {
      moduleId,
      order: 2,
      translations: [{ lang: "uz", name: "Characterization topic" }],
    });
    const topicId = topic.body.data.id;
    await call("topics.create.unknownModule", "POST", "/admin/topics", A, {
      moduleId: UNKNOWN,
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("topics.patch.ok", "PATCH", `/admin/topics/${topicId}`, A, {
      order: 3,
      isActive: true,
      translations: [{ lang: "ru", name: "Tema" }],
    });
    await call("topics.patch.unknown", "PATCH", `/admin/topics/${UNKNOWN}`, A, { order: 1 });
    await call("topics.delete.ok", "DELETE", `/admin/topics/${topicId}`, A);
    await call("topics.delete.unknown", "DELETE", `/admin/topics/${UNKNOWN}`, A);
    await call("topics.list.wrongRole", "GET", "/admin/topics", U);

    golden.finish();
  } finally {
    await api.stop();
  }
});
