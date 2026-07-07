# Malaka Pro — Domain Model

**Sana:** 2026-07-07 · **Status:** Draft v1

## 1. Modellashtirish prinsiplari
- **PK:** UUID [ADR-0013] — global-ready, enumeratsiya qilinmaydi
- **i18n:** har kontent entity uchun **alohida tarjima jadvali** [ADR-0012] — `<entity>_translations(<entity>_id, lang, ...matn)`; 100+ til
- **Soft-delete:** kontent entity'larда `is_deleted`, `deleted_at` [ADR-0014]; log/ephemeral — hard
- **Adolat:** `option.is_correct` **server-only** — submit'gача client'ga chiqmaydi
- **Base fields (kontent):** `id, created_at, updated_at, is_active, is_deleted, deleted_at`

## 2. Entity guruhlari

### Identity & Access
| Entity | Asosiy maydonlar |
|---|---|
| **User** | id, telegram_id, full_name, phone, language, created_at |
| **Subscription** | id, user_id, tier(free/standart/pro), started_at, expires_at, status |
| **Role** | user_id, role(user/admin/superadmin) |

### Taksonomiya (kontent daraxti)
| Entity | Maydonlar | Tarjima |
|---|---|---|
| **Module** | id, category, order, color, tier, is_premium | ModuleTranslation(name, description) |
| **Topic** | id, module_id, order | TopicTranslation(name, description) |
| **Course** | id, module_id, order, tier | CourseTranslation(title, description) |
| **Lesson** | id, course_id, order, tier | LessonTranslation(title, body) |

### Testlar
| Entity | Maydonlar | Tarjima |
|---|---|---|
| **Test** | id, module_id, time_limit, tier, is_demo, kind | TestTranslation(title, description) |
| **Question** | id, test_id, topic_id, type, points, order | QuestionTranslation(content) |
| **Option** | id, question_id, **is_correct** (server-only), order | OptionTranslation(text) |

### Urinish & Baholash
| Entity | Maydonlar |
|---|---|
| **Attempt** | id, user_id, test_id, kind(test/attestatsiya/sinov/max20), started_at, finished_at, score, percentage, status |
| **AnswerLog** | id, attempt_id, question_id, option_id, is_correct, answered_at *(hard-delete)* |

### Simulyator
| Entity | Maydonlar | Tarjima |
|---|---|---|
| **Simulator** | id, module_id, pass_percent, tier, is_demo, stats(json), ranks(json) | SimulatorTranslation(name, intro) |
| **Situation** | id, simulator_id, order | SituationTranslation(content) |
| **Choice** | id, situation_id, stat_effects(json), order | ChoiceTranslation(text) |
| **SimulatorAttempt** | id, user_id, simulator_id, stats(json), score, rank, status |

### Materiallar
| Entity | Maydonlar | Tarjima |
|---|---|---|
| **MaterialModule** | id, category, tier | MaterialModuleTranslation(name, description) |
| **MaterialTopic** | id, module_id, order | MaterialTopicTranslation(name) |
| **MaterialFile** | id, topic_id, type(pdf/audio/video), storage_key, order | MaterialFileTranslation(name) |

### Live & Duel
| Entity | Maydonlar |
|---|---|
| **LiveTest** | id, scheduled_time, question_ids[], time_limit, base_points, tier, rewards(json) |
| **LiveSession** | id, live_test_id, date, status, today_session |
| **LiveParticipant** | id, session_id, user_id, score, is_completed |
| **Duel** | id, user1_id, user2_id/bot, question_ids[], status, score1, score2 |

### Sertifikat & Gamifikatsiya & To'lov
| Entity | Maydonlar |
|---|---|
| **Certificate** | id, user_id, attempt_id, **code(unique)**, issued_at, verify_url |
| **Referral** | id, referrer_id, referred_id, reward, created_at |
| **PaymentRequest** | id, user_id, tier, amount, method(p2p/manual), receipt_url, status(pending/approved/rejected), reviewed_by *(to'lov oqimi: `08`, [ADR-0020])* |
| **PaymentSettings** | card_number, card_holder, instructions *(admin sozlaydi)* |
| **Language** | code(pk), name, is_active, is_default |

## 3. Asosiy bog'lanishlar
- **User** 1—N Attempt, Subscription, Certificate, Referral, Payment, SimulatorAttempt
- **Module** 1—N Topic, Test, Course, Simulator, MaterialModule *(taksonomiya ildizi)*
- **Test** 1—N Question; **Question** 1—N Option
- **Attempt** 1—N AnswerLog
- **Simulator** 1—N Situation; **Situation** 1—N Choice; **Simulator** 1—N SimulatorAttempt
- **LiveTest** 1—N LiveSession 1—N LiveParticipant
- **Har kontent entity** 1—N `*Translation` (lang bo'yicha)

## 4. i18n pattern (namuna)
```
question(id, test_id, type, points, order, ...base)
question_translations(id, question_id, lang, content)
   UNIQUE(question_id, lang)
```
→ So'rovда faqat foydalanuvchi tili yuklanadi; yangi til = yangi qatorlar, sxema o'zgarmaydi.

## 5. Glossariy
- **Attempt** — foydalanuvchining bitta test/simulyator urinishi
- **Tier** — obuna darajasi (free/standart/pro)
- **is_demo** — bepul sinov kontenti (har modulда) [ADR-0010]
- **kind** — test rejimi (test/attestatsiya/sinov/max20/live/duel)
- **rank** — simulyator ball darajasi (emoji/nom)

## 6. Qarorlar
| ADR | Qaror |
|---|---|
| [0012](../07-adr/0012-i18n-translation-tables.md) | i18n: alohida tarjima jadvallari |
| [0013](../07-adr/0013-uuid-pk.md) | PK: UUID |
| [0014](../07-adr/0014-soft-delete.md) | Soft-delete: kontent soft, log hard |
