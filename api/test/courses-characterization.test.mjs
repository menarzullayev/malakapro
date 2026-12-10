/**
 * Characterization of the courses routes (courses.controller.ts, courses.service.ts) and the course/lesson admin
 * routes they depend on, through the e2e server. Each case records the real answer (status and body) in
 * golden/courses-characterization.json. Cases per route: success, unknown id, empty list, wrong role, no token and
 * the lesson paywall. Missing required fields are not golden cases here (the admin DTOs have no validation yet).
 */
import { test } from "vitest";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";
import { goldenFile } from "./support/golden.mjs";
import { characterize } from "./support/characterize.mjs";

test("courses routes: golden answers, replayed", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9500, tag: "crs" });
  const { BASE, prisma } = api;
  const golden = goldenFile("courses-characterization");
  const { mine, call, UNKNOWN_ID } = characterize(golden, BASE);
  try {
    // Roles and the premium flag are read from the database: an admin, a plain user and a premium user.
    await login(BASE, { id: 999200001, first_name: "CrsAdmin", language_code: "uz" });
    await prisma.user.update({ where: { telegramId: "999200001" }, data: { role: "admin" } });
    const admin = await login(BASE, { id: 999200001, first_name: "CrsAdmin", language_code: "uz" });
    const plain = await login(BASE, { id: 999200002, first_name: "CrsPlain", language_code: "uz" });
    await login(BASE, { id: 999200003, first_name: "CrsPremium", language_code: "uz" });
    await prisma.user.update({ where: { telegramId: "999200003" }, data: { isPremium: true } });
    const premium = await login(BASE, {
      id: 999200003,
      first_name: "CrsPremium",
      language_code: "uz",
    });
    for (const tg of ["999200001", "999200002", "999200003"]) {
      mine.add((await prisma.user.findUnique({ where: { telegramId: tg } })).id);
    }
    const A = admin.H;
    const U = plain.H;
    const P = premium.H;
    const none = {};

    // ───────── admin: courses and lessons ─────────
    const free = await call("admin.courses.create.ok", "POST", "/admin/courses", A, {
      category: "characterization",
      tier: "free",
      isPremium: false,
      isDemo: false,
      translations: [{ lang: "uz", title: "Free course", description: "Free description" }],
      lessons: [
        {
          order: 1,
          tier: "free",
          translations: [
            {
              lang: "uz",
              title: "Lesson with steps",
              body: "Body text",
              stepsJson: JSON.stringify([{ type: "text", text: "Step one" }]),
            },
          ],
        },
        {
          order: 2,
          tier: "free",
          translations: [{ lang: "uz", title: "Plain lesson", body: "Second" }],
        },
      ],
    });
    const courseId = free.body.data.id;
    const lessons = (
      await prisma.lesson.findMany({ where: { courseId }, orderBy: { order: "asc" } })
    ).map((l) => l.id);
    const [steps, plainLesson] = lessons;
    await call("admin.courses.create.wrongRole", "POST", "/admin/courses", U, {
      category: "x",
      translations: [{ lang: "uz", title: "x" }],
      lessons: [],
    });
    await call("admin.courses.create.noToken", "POST", "/admin/courses", none, {
      category: "x",
      translations: [{ lang: "uz", title: "x" }],
      lessons: [],
    });
    const premiumCourse = await call(
      "admin.courses.createPremium.ok",
      "POST",
      "/admin/courses",
      A,
      {
        category: "characterization",
        tier: "pro",
        isPremium: true,
        translations: [{ lang: "uz", title: "Premium course" }],
        lessons: [
          { order: 1, translations: [{ lang: "uz", title: "Premium lesson", body: "Paid" }] },
        ],
      },
    );
    const premiumCourseId = premiumCourse.body.data.id;
    const premiumLesson = (await prisma.lesson.findFirst({ where: { courseId: premiumCourseId } }))
      .id;
    await call("admin.courses.list", "GET", "/admin/courses", A, undefined, {
      list: true,
      sort: true,
    });
    await call("admin.courses.list.wrongRole", "GET", "/admin/courses", U);
    await call("admin.courses.patch.ok", "PATCH", `/admin/courses/${courseId}`, A, {
      order: 5,
      isDemo: true,
    });
    await call("admin.courses.patch.unknown", "PATCH", `/admin/courses/${UNKNOWN_ID}`, A, {
      order: 1,
    });
    await call("admin.courses.patch.wrongRole", "PATCH", `/admin/courses/${courseId}`, U, {
      order: 1,
    });
    await call("admin.lessons.add.ok", "POST", `/admin/courses/${courseId}/lessons`, A, {
      order: 3,
      tier: "free",
      translations: [{ lang: "uz", title: "Added lesson", body: "Added" }],
    });
    const added = (await prisma.lesson.findFirst({ where: { courseId, order: 3 } })).id;
    await call(
      "admin.lessons.add.unknownCourse",
      "POST",
      `/admin/courses/${UNKNOWN_ID}/lessons`,
      A,
      {
        translations: [{ lang: "uz", title: "x", body: "x" }],
      },
    );
    await call("admin.lessons.add.wrongRole", "POST", `/admin/courses/${courseId}/lessons`, U, {
      translations: [{ lang: "uz", title: "x", body: "x" }],
    });
    await call("admin.lessons.patch.ok", "PATCH", `/admin/lessons/${added}`, A, {
      order: 4,
      translations: [{ lang: "uz", title: "Renamed lesson", body: "Renamed" }],
    });
    await call("admin.lessons.patch.unknown", "PATCH", `/admin/lessons/${UNKNOWN_ID}`, A, {
      order: 1,
    });
    await call("admin.lessons.delete.ok", "DELETE", `/admin/lessons/${added}`, A);
    await call("admin.lessons.delete.wrongRole", "DELETE", `/admin/lessons/${plainLesson}`, U);

    // ───────── student: catalogue ─────────
    await call("courses.list", "GET", "/courses?lang=uz", U, undefined, {
      list: true,
      listKey: "id",
      sort: true,
    });
    await call("courses.list.noToken", "GET", "/courses", none);
    await call("courses.get.ok", "GET", `/courses/${courseId}?lang=uz`, U);
    await call("courses.get.ruFallsBackToUz", "GET", `/courses/${courseId}?lang=ru`, U);
    await call("courses.get.unknown", "GET", `/courses/${UNKNOWN_ID}`, U);
    await call("courses.get.noToken", "GET", `/courses/${courseId}`, none);
    await call("courses.progress.beforeComplete", "GET", "/courses/me/progress", U, undefined, {
      list: true,
      listKey: "courseId",
    });
    await call("courses.progress.noToken", "GET", "/courses/me/progress", none);

    // ───────── student: lessons and the paywall ─────────
    await call("lessons.get.ok", "GET", `/lessons/${steps}?lang=uz`, U);
    await call("lessons.get.plainBody", "GET", `/lessons/${plainLesson}?lang=uz`, U);
    await call("lessons.get.unknown", "GET", `/lessons/${UNKNOWN_ID}`, U);
    await call("lessons.get.paywall", "GET", `/lessons/${premiumLesson}`, U);
    await call("lessons.get.paywall.premiumUser", "GET", `/lessons/${premiumLesson}`, P);
    await call("lessons.get.noToken", "GET", `/lessons/${steps}`, none);

    await call("lessonAttempts.start.ok", "POST", "/lesson-attempts/start", U, { lessonId: steps });
    await call("lessonAttempts.start.again", "POST", "/lesson-attempts/start", U, {
      lessonId: steps,
    });
    await call("lessonAttempts.start.unknown", "POST", "/lesson-attempts/start", U, {
      lessonId: UNKNOWN_ID,
    });
    await call("lessonAttempts.start.paywall", "POST", "/lesson-attempts/start", U, {
      lessonId: premiumLesson,
    });
    await call("lessonAttempts.start.noToken", "POST", "/lesson-attempts/start", none, {
      lessonId: steps,
    });
    const attempt = (await prisma.lessonAttempt.findFirst({ where: { lessonId: steps } })).id;
    await call("lessonAttempts.get.afterStart", "GET", `/lessons/${steps}?lang=uz`, U);
    await call("lessonAttempts.complete.ok", "POST", `/lesson-attempts/${attempt}/complete`, U);
    await call("lessonAttempts.complete.again", "POST", `/lesson-attempts/${attempt}/complete`, U);
    await call(
      "lessonAttempts.complete.otherUser",
      "POST",
      `/lesson-attempts/${attempt}/complete`,
      P,
    );
    await call(
      "lessonAttempts.complete.unknown",
      "POST",
      `/lesson-attempts/${UNKNOWN_ID}/complete`,
      U,
    );
    await call(
      "lessonAttempts.complete.noToken",
      "POST",
      `/lesson-attempts/${attempt}/complete`,
      none,
    );
    await call("courses.progress.afterComplete", "GET", "/courses/me/progress", U, undefined, {
      list: true,
      listKey: "courseId",
    });
    await call("courses.get.afterComplete", "GET", `/courses/${courseId}?lang=uz`, U);
  } finally {
    golden.finish();
    await api.stop();
  }
});
