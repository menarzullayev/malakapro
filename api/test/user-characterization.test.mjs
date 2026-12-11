/**
 * Characterization of the user routes (user.controller.ts, user.service.ts, path.service.ts,
 * engagement.service.ts) through the e2e server. Each case records the real answer in
 * golden/user-characterization.json. Cases per route: success, unknown id, empty list, wrong role where the route
 * has one, no token. Avatars are not covered: the route asks Telegram for the photo when a bot token is set.
 */
import { test } from "vitest";
import { startApi, login, prerequisitesMissing } from "./_harness.mjs";
import { goldenFile } from "./support/golden.mjs";
import { characterize } from "./support/characterize.mjs";

/** Invite codes are random per run: the golden keeps only their shape. */
/** Ranks of tied groups and members depend on the order the database returns ties: the golden keeps no rank. */
const noRank = (body) => JSON.parse(JSON.stringify(body, (k, v) => (k === "rank" ? undefined : v)));

/** The user total covers the shared database: the golden keeps only that it is a number. */
const maskCount = (body) => ({ ...body, data: { count: "<number>" } });

/** Ranks and totals of the shared database depend on the other files: the golden keeps only this file's rows. */
const maskRank = (body) => ({ ...body, data: { rank: "<number>" } });

/** The freeze day is "yesterday" at run time: the golden keeps only that it is a YYYY-MM-DD date. */
const maskDay = (body) =>
  JSON.parse(JSON.stringify(body).replace(/"frozen":"\d{4}-\d{2}-\d{2}"/g, '"frozen":"<date>"'));

/** The calendar is a window of days ending today: the golden keeps the window's shape and flags, not its dates. */
const maskDays = (body) =>
  JSON.parse(JSON.stringify(body).replace(/"day":"\d{4}-\d{2}-\d{2}"/g, '"day":"<day>"'));

const maskCode = (body) =>
  JSON.parse(JSON.stringify(body).replace(/"(code|inviteCode)":"[A-Z0-9]{6}"/g, '"$1":"<code>"'));

test("user routes: golden answers, replayed", async (t) => {
  const missing = prerequisitesMissing();
  if (missing) {
    t.skip(`${missing} — o'tkazib yuborildi`);
    return;
  }
  const api = await startApi({ portBase: 9700, tag: "usr" });
  const { BASE, prisma } = api;
  const golden = goldenFile("user-characterization");
  const { mine, call, UNKNOWN_ID } = characterize(golden, BASE);
  try {
    const first = await login(BASE, { id: 999400001, first_name: "UsrFirst", language_code: "uz" });
    const second = await login(BASE, {
      id: 999400002,
      first_name: "UsrSecond",
      language_code: "uz",
    });
    const third = await login(BASE, { id: 999400003, first_name: "UsrThird", language_code: "uz" });
    for (const tg of ["999400001", "999400002", "999400003"]) {
      mine.add((await prisma.user.findUnique({ where: { telegramId: tg } })).id);
    }
    const F = first.H;
    const S = second.H;
    const T = third.H;
    const none = {};

    // the leaderboard of the shared database: this file's users only, without the ranks that depend on the others
    const onlyMine = (body) =>
      noRank({
        ...body,
        data: {
          ...body.data,
          leaderboard: body.data.leaderboard.filter((x) => mine.has(x.userId)),
        },
      });

    // ───────── profile, stats, referral ─────────
    await call("user.referral", "GET", "/user/referral", F);
    await call("user.stats", "GET", "/user/stats", F);
    await call("user.dailyChallenge", "GET", "/user/daily-challenge", F);
    const count = await call("user.count", "GET", "/user/count", F, undefined, {
      normalize: maskCount,
    });
    // the count covers the whole shared database (PostgreSQL and MySQL run all files in one): at least this file's users
    if (!(count.body.data.count >= 3)) throw new Error("user count below this file's users");
    await call("user.count.noToken", "GET", "/user/count", none);
    await call("user.readiness", "GET", "/user/readiness", F);
    await call("user.weakTopics", "GET", "/user/weak-topics?lang=uz", F);
    await call("user.weakTopics.noToken", "GET", "/user/weak-topics", none);
    await call("user.announcements", "GET", "/announcements?lang=uz", F);
    await call("user.announcements.noToken", "GET", "/announcements", none);
    await call("user.rank.all", "GET", "/user/rank", F, undefined, { normalize: maskRank });
    await call("user.rank.week", "GET", "/user/rank?period=week", F, undefined, {
      normalize: maskRank,
    });
    await call("user.rank.noToken", "GET", "/user/rank", none);
    await call("user.leaderboard.all", "GET", "/leaderboard", F, undefined, {
      normalize: onlyMine,
    });
    await call("user.leaderboard.week", "GET", "/leaderboard?period=week", F, undefined, {
      normalize: onlyMine,
    });
    await call("user.leaderboard.noToken", "GET", "/leaderboard", none);

    // ───────── referral claim ─────────
    await call("user.referral.claim.unknownCode", "POST", "/referral/claim", S, {
      code: UNKNOWN_ID,
    });
    await call("user.referral.claim.noToken", "POST", "/referral/claim", none, { code: "x" });

    // ───────── notification opt-out ─────────
    await call("user.notify.get", "GET", "/user/notify", F);
    await call("user.notify.optOut", "PATCH", "/user/notify", F, { optOut: true });
    await call("user.notify.get.afterOptOut", "GET", "/user/notify", F);
    await call("user.notify.optIn", "PATCH", "/user/notify", F, { optOut: false });
    await call("user.notify.noToken", "GET", "/user/notify", none);

    // ───────── exam date ─────────
    await call("user.examDate.get", "GET", "/user/exam-date", F);
    await call("user.examDate.set", "PATCH", "/user/exam-date", F, { date: "2027-06-01" });
    await call("user.examDate.get.afterSet", "GET", "/user/exam-date", F);
    await call("user.examDate.clear", "PATCH", "/user/exam-date", F, { date: null });
    await call("user.examDate.noToken", "GET", "/user/exam-date", none);

    // ───────── groups ─────────
    await call("user.groups.me.none", "GET", "/groups/me", F);
    const team = await call(
      "user.groups.create.ok",
      "POST",
      "/groups",
      F,
      { name: "Characterization team" },
      { normalize: maskCode },
    );
    const teamCode = team.body?.data?.code ?? team.body?.data?.inviteCode;
    await call(
      "user.groups.join.ok",
      "POST",
      "/groups/join",
      S,
      { code: teamCode },
      { normalize: maskCode },
    );
    await call("user.groups.me.member", "GET", "/groups/me", S, undefined, {
      normalize: (b) => noRank(maskCode(b)),
      sort: true,
    });
    await call(
      "user.groups.create.again",
      "POST",
      "/groups",
      F,
      { name: "Second team" },
      { normalize: maskCode },
    );
    await call("user.groups.join.unknown", "POST", "/groups/join", S, { code: "NOSUCHCODE" });
    await call("user.groups.leaderboard", "GET", "/groups/leaderboard", F, undefined, {
      normalize: noRank,
      sort: true,
    });
    await call("user.groups.leave.unknown", "POST", `/groups/${UNKNOWN_ID}/leave`, S);
    const teamId = team.body?.data?.id;
    await call("user.groups.leave.ok", "POST", `/groups/${teamId}/leave`, S);
    await call("user.groups.noToken", "GET", "/groups/me", none);

    // ───────── path, quests, freeze, calendar ─────────
    await call("user.path.ok", "GET", "/user/path?lang=uz", F);
    await call("user.path.unknownModule", "GET", `/user/path?lang=uz&moduleId=${UNKNOWN_ID}`, F);
    await call("user.path.noToken", "GET", "/user/path", none);
    await call("user.quests", "GET", "/user/quests", F);
    await call("user.quests.claim.nothing", "POST", "/user/quests/claim", F);
    await call("user.quests.noToken", "GET", "/user/quests", none);
    await call("user.freeze.status", "GET", "/user/freeze", F);
    await call("user.freeze.use.none", "POST", "/user/freeze/use", F, undefined, {
      normalize: maskDay,
    });
    await call("user.calendar", "GET", "/user/calendar", F, undefined, { normalize: maskDays });
    await call("user.calendar.noToken", "GET", "/user/calendar", none);

    // a third user who is not in any group or quest yet
    await call("user.quests.third", "GET", "/user/quests", T);
    await call("user.calendar.third", "GET", "/user/calendar", T, undefined, {
      normalize: maskDays,
    });
  } finally {
    golden.finish();
    await api.stop();
  }
});
