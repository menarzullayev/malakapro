/**
 * Admin test-yaratish qoralamasi uchun kichik modul-darajali saqlagich.
 * AdminForm (test create) va AdminQuestions ekranlari alohida route'lar bo'lib,
 * navigatsiyada state qayta yuklanadi. Bu store savollarni ular orasida saqlaydi,
 * shunda "Savollarni boshqarish → Tayyor → Saqlash" oqimida savollar yo'qolmaydi
 * va test bilan birga (POST /admin/tests `questions`) real saqlanadi.
 *
 * Faqat CREATE oqimida ishlatiladi (backend'da test UPDATE endpoint'i yo'q).
 * App.tsx "Yangi qo'shish" bosilganда resetDraftQuestions() bilan tozalanadi.
 */

export interface DraftQuestion {
  text: string;
  opts: string[];
  correct: number;
  exp: string;
}

let questions: DraftQuestion[] = [];

export function getDraftQuestions(): DraftQuestion[] {
  return questions;
}
export function setDraftQuestions(q: DraftQuestion[]): void {
  questions = q;
}
export function resetDraftQuestions(): void {
  questions = [];
}
