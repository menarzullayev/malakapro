-- [K1] Bir urinishda bir savolga BITTA javob qatori (qayta-submit orqali 100% olish yopiladi).
CREATE UNIQUE INDEX "answer_logs_attempt_id_question_id_key" ON "answer_logs"("attempt_id", "question_id");
