/**
 * Characterization of the bot handlers (bot.ts) with no network: every Telegram call goes through an
 * API transformer that records it and answers locally. Each branch of /start and of the admin media
 * handler has a case; a change in a reply text, button, URL or admin rule fails here.
 */
import { describe, test } from "vitest";
import assert from "node:assert";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createBot } from "../src/bot.ts";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "i18n", "locales");
const WEBAPP = "https://app.test/";
const ADMIN = { id: 42, is_bot: false, first_name: "Admin" };
const USER = { id: 1, is_bot: false, first_name: "User" };
const CHAT = { id: 7, type: "private", first_name: "User" };
const BOT_INFO = {
  id: 123456,
  is_bot: true,
  first_name: "MalakaPro",
  username: "MalakaProBot",
  can_join_groups: false,
  can_read_all_group_messages: false,
  supports_inline_queries: false,
  can_connect_to_business: false,
  has_main_web_app: false,
};

/** A bot whose Telegram calls are recorded in `calls`; `fail` makes sendMessage throw. */
async function makeBot({ webAppUrl = WEBAPP, adminIds = ["42"], fail = false } = {}) {
  const bot = createBot({
    token: "123456:TEST",
    webAppUrl,
    adminIds: new Set(adminIds),
    localesDir: LOCALES,
  });
  const calls = [];
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload });
    if (method === "getMe") return { ok: true, result: BOT_INFO };
    if (fail && method === "sendMessage") throw new Error("boom");
    return { ok: true, result: { message_id: 1, date: 0, chat: CHAT } };
  });
  await bot.init();
  return { bot, calls };
}

const sent = (calls) => calls.filter((c) => c.method === "sendMessage");
// grammy's InlineKeyboard is a class instance; compare the plain Telegram JSON.
const plain = (value) => JSON.parse(JSON.stringify(value));

function startUpdate(text, from = USER, language_code) {
  const who = language_code ? { ...from, language_code } : from;
  return {
    update_id: 1,
    message: {
      message_id: 1,
      date: 0,
      chat: CHAT,
      from: who,
      text,
      entities: [{ type: "bot_command", offset: 0, length: text.split(" ")[0].length }],
    },
  };
}

function mediaUpdate(fields, from = ADMIN) {
  return { update_id: 2, message: { message_id: 2, date: 0, chat: CHAT, from, ...fields } };
}

const openButton = (text, url) => ({
  inline_keyboard: [[{ text, web_app: { url } }]],
});

describe("/start", () => {
  test("without a payload: default text and the open-app button to the bare URL", async () => {
    const { bot, calls } = await makeBot();
    await bot.handleUpdate(startUpdate("/start"));
    const [msg] = sent(calls);
    assert.strictEqual(msg.payload.chat_id, 7);
    assert.strictEqual(msg.payload.parse_mode, "HTML");
    assert.strictEqual(
      msg.payload.text,
      "Assalomu alaykum! <b>Malaka Pro</b> — ta'lim menejerlari uchun super-app.\n\n" +
        "Mini App'ni ochish uchun tugmani bosing 👇",
    );
    assert.deepStrictEqual(
      plain(msg.payload.reply_markup),
      openButton("🚀 Malaka Pro'ni ochish", WEBAPP),
    );
  });

  test("a known target: continue text, target label, ?p= on the URL", async () => {
    const { bot, calls } = await makeBot();
    await bot.handleUpdate(startUpdate("/start tests"));
    const [msg] = sent(calls);
    assert.strictEqual(
      msg.payload.text,
      "Davom etamizmi? Quyidagi tugma sizni to'g'ridan-to'g'ri kerakli bo'limga olib boradi 👇",
    );
    assert.deepStrictEqual(
      plain(msg.payload.reply_markup),
      openButton("📝 Testlarga o'tish", "https://app.test/?p=tests"),
    );
  });

  test("every target keeps its own label and p value", async () => {
    const expected = {
      live: ["⚡️ Jonli testga o'tish", "https://app.test/?p=live"],
      review: ["🔁 Takrorlashni boshlash", "https://app.test/?p=review"],
      psycho: ["🧭 Profil o'yinini ochish", "https://app.test/?p=psycho"],
    };
    for (const [target, [label, url]] of Object.entries(expected)) {
      const { bot, calls } = await makeBot();
      await bot.handleUpdate(startUpdate(`/start ${target}`));
      assert.deepStrictEqual(plain(sent(calls)[0].payload.reply_markup), openButton(label, url));
    }
  });

  test("an unknown payload falls back to the default, including prototype names", async () => {
    for (const payload of ["nope", "__proto__", "constructor", "TESTS"]) {
      const { bot, calls } = await makeBot();
      await bot.handleUpdate(startUpdate(`/start ${payload}`));
      const [msg] = sent(calls);
      assert.strictEqual(msg.payload.text.startsWith("Assalomu alaykum!"), true, payload);
      assert.deepStrictEqual(
        plain(msg.payload.reply_markup),
        openButton("🚀 Malaka Pro'ni ochish", WEBAPP),
        payload,
      );
    }
  });

  test("ref_ payload: referral text and ?ref= on the URL, the target table is not used", async () => {
    const { bot, calls } = await makeBot();
    await bot.handleUpdate(startUpdate("/start ref_abc123"));
    const [msg] = sent(calls);
    assert.strictEqual(
      msg.payload.text,
      "🎁 Do'stingiz sizni <b>Malaka Pro</b>'ga taklif qildi!\n\nBoshlash uchun tugmani bosing 👇",
    );
    assert.deepStrictEqual(
      plain(msg.payload.reply_markup),
      openButton("🚀 Malaka Pro'ni ochish", "https://app.test/?ref=ref_abc123"),
    );
  });

  test("an unparsable WEBAPP_URL is returned unchanged for targets and referrals", async () => {
    const { bot, calls } = await makeBot({ webAppUrl: "not a url" });
    await bot.handleUpdate(startUpdate("/start tests"));
    await bot.handleUpdate(startUpdate("/start ref_x"));
    const [first, second] = sent(calls);
    assert.deepStrictEqual(
      plain(first.payload.reply_markup),
      openButton("📝 Testlarga o'tish", "not a url"),
    );
    assert.deepStrictEqual(
      plain(second.payload.reply_markup),
      openButton("🚀 Malaka Pro'ni ochish", "not a url"),
    );
  });

  test("the language_code of the user picks ru or en, uz is the default", async () => {
    const ru = await makeBot();
    await ru.bot.handleUpdate(startUpdate("/start", USER, "ru"));
    assert.deepStrictEqual(
      plain(sent(ru.calls)[0].payload.reply_markup),
      openButton("🚀 Открыть Malaka Pro", WEBAPP),
    );
    const en = await makeBot();
    await en.bot.handleUpdate(startUpdate("/start tests", USER, "en"));
    assert.deepStrictEqual(
      plain(sent(en.calls)[0].payload.reply_markup),
      openButton("📝 Go to tests", "https://app.test/?p=tests"),
    );
  });
});

describe("admin media -> file_id reply", () => {
  const cases = [
    [
      "video",
      { video: { file_id: "V1", file_unique_id: "u", width: 1, height: 1, duration: 1 } },
      "video",
    ],
    ["audio", { audio: { file_id: "A1", file_unique_id: "u", duration: 1 } }, "audio"],
    ["voice", { voice: { file_id: "VO1", file_unique_id: "u", duration: 1 } }, "audio"],
    [
      "photo (largest size wins)",
      {
        photo: [
          { file_id: "small", file_unique_id: "u", width: 1, height: 1 },
          { file_id: "big", file_unique_id: "u", width: 9, height: 9 },
        ],
      },
      "image",
    ],
    [
      "document video/*",
      { document: { file_id: "D1", file_unique_id: "u", mime_type: "video/mp4" } },
      "video",
    ],
    [
      "document audio/*",
      { document: { file_id: "D2", file_unique_id: "u", mime_type: "audio/mpeg" } },
      "audio",
    ],
    [
      "document image/*",
      { document: { file_id: "D3", file_unique_id: "u", mime_type: "image/png" } },
      "image",
    ],
    [
      "document other mime",
      { document: { file_id: "D4", file_unique_id: "u", mime_type: "application/pdf" } },
      "document",
    ],
    ["document without mime", { document: { file_id: "D5", file_unique_id: "u" } }, "document"],
  ];
  for (const [name, fields, type] of cases) {
    test(`admin sends ${name}: type ${type} and the file_id`, async () => {
      const { bot, calls } = await makeBot();
      await bot.handleUpdate(mediaUpdate(fields));
      const [msg] = sent(calls);
      assert.ok(msg, "one reply");
      assert.strictEqual(msg.payload.chat_id, 7);
      assert.strictEqual(msg.payload.parse_mode, "HTML");
      assert.ok(msg.payload.text.includes(`<b>${type}</b>`), msg.payload.text);
      assert.ok(msg.payload.text.includes(`<code>${fileId(fields)}</code>`), msg.payload.text);
      assert.match(msg.payload.text, /Mini App → Admin → Materiallar/);
    });
  }

  test("a user who is not in ROOT_TELEGRAM_IDS gets no file_id at all", async () => {
    const { bot, calls } = await makeBot();
    await bot.handleUpdate(
      mediaUpdate(
        { video: { file_id: "V1", file_unique_id: "u", width: 1, height: 1, duration: 1 } },
        USER,
      ),
    );
    assert.strictEqual(sent(calls).length, 0);
  });

  test("an empty admin list means nobody gets a file_id", async () => {
    const { bot, calls } = await makeBot({ adminIds: [] });
    await bot.handleUpdate(
      mediaUpdate({ audio: { file_id: "A1", file_unique_id: "u", duration: 1 } }),
    );
    assert.strictEqual(sent(calls).length, 0);
  });

  test("a sticker is not in the handler's filter: no reply", async () => {
    const { bot, calls } = await makeBot();
    await bot.handleUpdate(
      mediaUpdate({
        sticker: {
          file_id: "S1",
          file_unique_id: "u",
          type: "regular",
          width: 1,
          height: 1,
          is_animated: false,
          is_video: false,
        },
      }),
    );
    assert.strictEqual(sent(calls).length, 0);
  });
});

function fileId(fields) {
  if (fields.video) return fields.video.file_id;
  if (fields.audio) return fields.audio.file_id;
  if (fields.voice) return fields.voice.file_id;
  if (fields.photo) return fields.photo[fields.photo.length - 1].file_id;
  return fields.document.file_id;
}

describe("errors", () => {
  test("a failing handler is logged with the stable prefix and does not escape", async () => {
    const logged = [];
    const original = console.error;
    console.error = (...args) => logged.push(args);
    try {
      const { bot } = await makeBot({ fail: true });
      await bot.handleUpdates([startUpdate("/start")]);
    } finally {
      console.error = original;
    }
    assert.strictEqual(logged.length, 1);
    assert.strictEqual(logged[0][0], "[malakapro-bot] error");
    // The log line carries the ids and the update kind, so a failure can be traced to its update.
    assert.deepStrictEqual(
      {
        update_id: logged[0][1].update_id,
        user_id: logged[0][1].user_id,
        chat_id: logged[0][1].chat_id,
        kind: logged[0][1].kind,
      },
      { update_id: 1, user_id: 1, chat_id: 7, kind: "message" },
    );
  });
});
