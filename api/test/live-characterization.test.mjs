/**
 * Characterization of the live and duel routes (live.controller.ts, live-admin.controller.ts, live.service.ts,
 * live-admin.service.ts, duel.service.ts) through the e2e server. Each case records the real answer in
 * golden/live-characterization.json. Cases per route: success, unknown id, empty list, wrong role, no token.
 * The live scheduler ticks in the server process; the cases do not depend on its timing (no scheduledTime).
 */
import { test } from "vitest";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";
import { goldenFile } from "./support/golden.mjs";
import { characterize } from "./support/characterize.mjs";

/** Duel questions and options come in a random order per duel: the golden keeps the set, not the order. */
/** The duel draws its questions from the shared question pool: the golden keeps their number, not their text. */
const noQuestions = (body) => {
  const duel = body?.data?.duel;
  if (!duel) return body;
  return { ...body, data: { ...body.data, duel: { ...duel, questions: duel.questions.length } } };
};

const noOrder = (body) =>
  JSON.parse(JSON.stringify(body, (k, v) => (k === "order" ? undefined : v)));

test("live and duel routes: golden answers, replayed", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9800, tag: "liv" });
  const { BASE, prisma } = api;
  const golden = goldenFile("live-characterization");
  const { mine, call, UNKNOWN_ID } = characterize(golden, BASE);
  try {
    await login(BASE, { id: 999500001, first_name: "LivAdmin", language_code: "uz" });
    await prisma.user.update({ where: { telegramId: "999500001" }, data: { role: "admin" } });
    const admin = await login(BASE, { id: 999500001, first_name: "LivAdmin", language_code: "uz" });
    const alice = await login(BASE, { id: 999500002, first_name: "LivAlice", language_code: "uz" });
    const bob = await login(BASE, { id: 999500003, first_name: "LivBob", language_code: "uz" });
    for (const tg of ["999500001", "999500002", "999500003"]) {
      mine.add((await prisma.user.findUnique({ where: { telegramId: tg } })).id);
    }
    const A = admin.H;
    const L = alice.H;
    const B = bob.H;
    const none = {};

    // a test with two questions for the live test and the duels
    const q = (content) => ({
      translations: [{ lang: "uz", content }],
      options: [
        { isCorrect: true, translations: [{ lang: "uz", text: "Right" }] },
        { isCorrect: false, translations: [{ lang: "uz", text: "Wrong" }] },
      ],
    });
    const source = await call("admin.tests.create.forLive", "POST", "/admin/tests", A, {
      translations: [{ lang: "uz", title: "Characterization live source" }],
      timeLimit: 600,
      tier: "free",
      questions: [q("Live one"), q("Live two")],
    });
    const sourceTestId = source.body.data.id;
    await call("admin.tests.activate.forLive", "PATCH", `/admin/tests/${sourceTestId}`, A, {
      isActive: true,
    });
    const questionIds = (
      await prisma.question.findMany({ where: { testId: sourceTestId }, orderBy: { order: "asc" } })
    ).map((x) => x.id);

    // ───────── live tests (admin) ─────────
    const made = await call("admin.live.create.ok", "POST", "/admin/live-tests", A, {
      translations: [{ lang: "uz", name: "Characterization live", description: "Live" }],
      questionIds,
      timeLimitMinutes: 10,
      perQuestionSeconds: 30,
      basePoints: 100,
      tier: "free",
      isPremium: false,
    });
    const liveId = made.body.data.id;
    await call("admin.live.create.wrongRole", "POST", "/admin/live-tests", L, {
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("admin.live.create.noToken", "POST", "/admin/live-tests", none, {
      translations: [{ lang: "uz", name: "x" }],
    });
    await call("admin.live.list", "GET", "/admin/live-tests", A, undefined, {
      list: true,
      sort: true,
    });
    await call("admin.live.list.wrongRole", "GET", "/admin/live-tests", L);
    await call("admin.live.patch.ok", "PATCH", `/admin/live-tests/${liveId}`, A, {
      basePoints: 150,
      isActive: true,
    });
    await call("admin.live.patch.unknown", "PATCH", `/admin/live-tests/${UNKNOWN_ID}`, A, {
      basePoints: 1,
    });
    await call("admin.live.patch.wrongRole", "PATCH", `/admin/live-tests/${liveId}`, L, {
      basePoints: 1,
    });

    // ───────── live tests (student) ─────────
    await call("live.list", "GET", "/live-tests?lang=uz", L, undefined, { list: true, sort: true });
    await call("live.list.noToken", "GET", "/live-tests", none);
    await call("live.get.ok", "GET", `/live-tests/${liveId}?lang=uz`, L);
    await call("live.get.unknown", "GET", `/live-tests/${UNKNOWN_ID}`, L);
    await call("live.get.noToken", "GET", `/live-tests/${liveId}`, none);
    await call("live.join.ok", "POST", `/live-tests/${liveId}/join`, L);
    await call("live.join.again", "POST", `/live-tests/${liveId}/join`, L);
    await call("live.join.unknown", "POST", `/live-tests/${UNKNOWN_ID}/join`, L);
    await call("live.join.noToken", "POST", `/live-tests/${liveId}/join`, none);
    await call("live.leaderboard.test", "GET", `/live-tests/${liveId}/leaderboard`, L);
    await call("live.leaderboard.test.unknown", "GET", `/live-tests/${UNKNOWN_ID}/leaderboard`, L);
    const session = await prisma.liveSession.findFirst({ where: { liveTestId: liveId } });
    await call("live.leaderboard.session", "GET", `/live-sessions/${session.id}/leaderboard`, L);
    await call(
      "live.leaderboard.session.unknown",
      "GET",
      `/live-sessions/${UNKNOWN_ID}/leaderboard`,
      L,
    );

    // ───────── duels ─────────
    await call("duels.queue.status.idle", "GET", "/duels/queue/status?lang=uz", L);
    await call("duels.queue.join.alice", "POST", "/duels/queue", L, { lang: "uz" });
    await call("duels.queue.status.waiting", "GET", "/duels/queue/status?lang=uz", L);
    await call("duels.queue.leave", "DELETE", "/duels/queue", L);
    await call("duels.queue.join.again", "POST", "/duels/queue", L, { lang: "uz" });
    await call(
      "duels.queue.join.bob",
      "POST",
      "/duels/queue",
      B,
      { lang: "uz" },
      { normalize: noQuestions, sort: true },
    );
    const duelRow = await prisma.duel.findFirst({ orderBy: { startedAt: "desc" } });
    const duelId = duelRow?.id ?? UNKNOWN_ID;
    mine.add(duelId);
    await call("duels.list.alice", "GET", "/duels", L, undefined, { list: true, sort: true });
    await call("duels.list.noToken", "GET", "/duels", none);
    await call("duels.answer.alice", "POST", `/duels/${duelId}/answer`, L, {
      questionId: questionIds[0],
      optionId: (
        await prisma.option.findFirst({ where: { questionId: questionIds[0], isCorrect: true } })
      ).id,
    });
    await call("duels.answer.unknown", "POST", `/duels/${UNKNOWN_ID}/answer`, L, {
      questionId: questionIds[0],
      optionId: UNKNOWN_ID,
    });
    await call("duels.answer.noToken", "POST", `/duels/${duelId}/answer`, none, {
      questionId: questionIds[0],
      optionId: UNKNOWN_ID,
    });
    await call("duels.finish.alice", "POST", `/duels/${duelId}/finish`, L, undefined, {
      normalize: noOrder,
      sort: true,
    });
    await call("duels.result.unknown", "GET", `/duels/${UNKNOWN_ID}/result`, L);
    await call("duels.result.noToken", "GET", `/duels/${duelId}/result`, none);
    await call("duels.start.noToken", "POST", "/duels", none, { lang: "uz" });
  } finally {
    golden.finish();
    await api.stop();
  }
});
