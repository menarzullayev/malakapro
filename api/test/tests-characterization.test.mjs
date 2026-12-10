/**
 * Characterization of the test routes (tests.controller.ts, practice.controller.ts, tests.service.ts,
 * practice.service.ts) through the e2e server. Each case records the real answer in
 * golden/tests-characterization.json. Cases per route: success, unknown id, empty list, wrong role, no token and
 * the attempt lifecycle (start, resume, answer, finish, result, review, share).
 * The server shuffles questions and options with a random seed per attempt: the golden keeps them sorted by id
 * and without the position fields (the shuffle is not part of the answer's content).
 */
import { test } from "vitest";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";
import { goldenFile } from "./support/golden.mjs";
import { characterize } from "./support/characterize.mjs";

/** Sort key by the text of the test data: ids are random per run, so they cannot order the golden. */
const byText = (a, b) =>
  String(a.content ?? a.text ?? "").localeCompare(String(b.content ?? b.text ?? ""));

/** Removes the per-attempt shuffle from a question list: the order and the positions are random. */
function unshuffle(body) {
  const data = body?.data;
  if (!data || !Array.isArray(data.questions)) return body;
  const questions = data.questions
    .map(({ order: _order, ...q }) => ({
      ...q,
      options: q.options.map(({ order: _o, ...o }) => o).sort(byText),
    }))
    .sort(byText);
  return { ...body, data: { ...data, questions } };
}

test("tests and practice routes: golden answers, replayed", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9600, tag: "tst" });
  const { BASE, prisma } = api;
  const golden = goldenFile("tests-characterization");
  const { mine, call, UNKNOWN_ID } = characterize(golden, BASE);
  try {
    await login(BASE, { id: 999300001, first_name: "TstAdmin", language_code: "uz" });
    await prisma.user.update({ where: { telegramId: "999300001" }, data: { role: "admin" } });
    const admin = await login(BASE, { id: 999300001, first_name: "TstAdmin", language_code: "uz" });
    const student = await login(BASE, {
      id: 999300002,
      first_name: "TstStudent",
      language_code: "uz",
    });
    const other = await login(BASE, { id: 999300003, first_name: "TstOther", language_code: "uz" });
    for (const tg of ["999300001", "999300002", "999300003"]) {
      mine.add((await prisma.user.findUnique({ where: { telegramId: tg } })).id);
    }
    const A = admin.H;
    const S = student.H;
    const O = other.H;
    const none = {};

    const q = (content) => ({
      translations: [{ lang: "uz", content }],
      options: [
        { isCorrect: true, translations: [{ lang: "uz", text: "Right" }] },
        { isCorrect: false, translations: [{ lang: "uz", text: "Wrong" }] },
      ],
    });

    // ───────── an active test, made by the admin ─────────
    const made = await call("admin.tests.create.ok", "POST", "/admin/tests", A, {
      translations: [{ lang: "uz", title: "Characterization exam" }],
      timeLimit: 600,
      tier: "free",
      passScore: 50,
      questions: [q("Question one"), q("Question two")],
    });
    const testId = made.body.data.id;
    await call("admin.tests.activate", "PATCH", `/admin/tests/${testId}`, A, { isActive: true });
    const questions = await prisma.question.findMany({
      where: { testId },
      orderBy: { order: "asc" },
    });
    const rightOf = async (questionId) =>
      (await prisma.option.findFirst({ where: { questionId, isCorrect: true } })).id;
    const wrongOf = async (questionId) =>
      (await prisma.option.findFirst({ where: { questionId, isCorrect: false } })).id;

    // collections of the tests
    const collection = await call(
      "admin.collections.create.ok",
      "POST",
      "/admin/test-collections",
      A,
      {
        order: 1,
        translations: [{ lang: "uz", title: "Characterization collection" }],
        testIds: [testId],
      },
    );
    const collectionId = collection.body.data.id;
    await call("admin.collections.create.wrongRole", "POST", "/admin/test-collections", S, {
      translations: [{ lang: "uz", title: "x" }],
    });
    await call(
      "admin.collections.activate",
      "PATCH",
      `/admin/test-collections/${collectionId}`,
      A,
      {
        isActive: true,
      },
    );

    // ───────── catalogue ─────────
    await call("tests.list", "GET", "/tests?lang=uz", S, undefined, { list: true, sort: true });
    await call("tests.list.noToken", "GET", "/tests", none);
    await call("tests.collections.list", "GET", "/test-collections?lang=uz", S, undefined, {
      list: true,
      sort: true,
    });
    await call("tests.collections.get", "GET", `/test-collections/${collectionId}?lang=uz`, S);
    await call("tests.collections.get.unknown", "GET", `/test-collections/${UNKNOWN_ID}`, S);
    await call("tests.get.ok", "GET", `/tests/${testId}?lang=uz`, S);
    await call("tests.get.unknown", "GET", `/tests/${UNKNOWN_ID}`, S);
    await call("tests.get.noToken", "GET", `/tests/${testId}`, none);

    // ───────── attempt lifecycle ─────────
    await call("attempts.active.none", "GET", "/attempts/active?lang=uz", S);
    const started = await call(
      "attempts.start.ok",
      "POST",
      "/attempts/start",
      S,
      {
        testId,
        lang: "uz",
      },
      { normalize: unshuffle },
    );
    const attemptId = started.body.data.attemptId;
    mine.add(attemptId); // the start answer names the attempt attemptId, not id
    await call(
      "attempts.start.resume",
      "POST",
      "/attempts/start",
      S,
      { testId, lang: "uz" },
      { normalize: unshuffle },
    );
    await call("attempts.start.unknown", "POST", "/attempts/start", S, { testId: UNKNOWN_ID });
    await call("attempts.start.noToken", "POST", "/attempts/start", none, { testId });
    await call("attempts.active", "GET", "/attempts/active?lang=uz", S, undefined, {
      normalize: unshuffle,
    });
    await call("attempts.answer.ok", "POST", `/attempts/${attemptId}/answer`, S, {
      questionId: questions[0].id,
      optionId: await rightOf(questions[0].id),
    });
    await call("attempts.answer.wrongOption", "POST", `/attempts/${attemptId}/answer`, S, {
      questionId: questions[1].id,
      optionId: await wrongOf(questions[1].id),
    });
    await call("attempts.answer.unknownAttempt", "POST", `/attempts/${UNKNOWN_ID}/answer`, S, {
      questionId: questions[0].id,
      optionId: await rightOf(questions[0].id),
    });
    await call("attempts.answer.otherUser", "POST", `/attempts/${attemptId}/answer`, O, {
      questionId: questions[0].id,
      optionId: await rightOf(questions[0].id),
    });
    await call("attempts.result.beforeFinish", "GET", `/attempts/${attemptId}/result`, S);
    await call("attempts.finish.ok", "POST", `/attempts/${attemptId}/finish`, S);
    await call("attempts.finish.again", "POST", `/attempts/${attemptId}/finish`, S);
    await call("attempts.finish.otherUser", "POST", `/attempts/${attemptId}/finish`, O);
    await call("attempts.result.ok", "GET", `/attempts/${attemptId}/result`, S);
    await call("attempts.result.otherUser", "GET", `/attempts/${attemptId}/result`, O);
    await call("attempts.review.ok", "GET", `/attempts/${attemptId}/review?lang=uz`, S);
    await call("attempts.review.otherUser", "GET", `/attempts/${attemptId}/review`, O);
    // share.ok is not a golden case: it sends the result to Telegram (savePreparedInlineMessage) and no test may
    // call Telegram. Only the answers that return before that call are recorded.
    await call("attempts.share.otherUser", "POST", `/attempts/${attemptId}/share?lang=uz`, O);
    await call("attempts.share.noToken", "POST", `/attempts/${attemptId}/share`, none);
    await call("attempts.mine", "GET", "/attempts", S, undefined, { list: true, sort: true });
    await call("attempts.mine.empty", "GET", "/attempts", O, undefined, { list: true, sort: true });
    await call("attempts.mine.noToken", "GET", "/attempts", none);

    // ───────── practice ─────────
    await call("practice.summary", "GET", "/practice/summary", S);
    await call("practice.summary.noToken", "GET", "/practice/summary", none);
    await call("practice.mistakes", "GET", "/practice/mistakes", S, undefined, {
      list: true,
      sort: true,
    });
    await call(
      "practice.mistakes.start",
      "POST",
      "/practice/mistakes/start",
      S,
      { lang: "uz" },
      {
        normalize: unshuffle,
      },
    );
    await call(
      "practice.review.start",
      "POST",
      "/practice/review/start",
      S,
      { lang: "uz" },
      {
        normalize: unshuffle,
      },
    );
    await call("practice.review.noToken", "POST", "/practice/review/start", none, {});
  } finally {
    golden.finish();
    await api.stop();
  }
});
