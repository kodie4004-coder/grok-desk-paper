// Questpenny Academy: courses, progress, the lesson player's state machine
// and badges. XP and streaks reuse the trainer book (answerLesson), so a
// lesson day keeps the same streak as Call it. Paper only, educational.
import { ALL_LESSONS, lessonById, answerLesson, LESSON_XP } from './lessons.js';
import { COURSES, ACADEMY_SOURCES } from './academy-content.js';
export { COURSES, ACADEMY_SOURCES, LESSON_XP };

export const quizOf = (lesson) => lesson?.quiz || (lesson ? [{ q: lesson.q, options: lesson.options, answer: lesson.answer, why: '' }] : []);
export const doneSet = (book) => new Set((book?.learn || []).map((l) => l.id));

export function courseProgress(book) {
  const done = doneSet(book);
  return COURSES.map((c) => {
    const d = c.lessons.filter((id) => done.has(id)).length;
    return { ...c, done: d, total: c.lessons.length, complete: d === c.lessons.length, next: c.lessons.find((id) => !done.has(id)) || null };
  });
}
export function academySummary(book) {
  const courses = courseProgress(book);
  const ids = [...new Set(COURSES.flatMap((c) => c.lessons))];
  const done = doneSet(book);
  const finished = ids.filter((id) => done.has(id)).length;
  const nextCourse = courses.find((c) => !c.complete) || null;
  return { courses, doneIds: done, lessons: ids.length, finished, coursesDone: courses.filter((c) => c.complete).length, next: nextCourse ? lessonById(nextCourse.next) : null, nextCourse };
}

// Lesson player: cards first, then each question. A wrong pick can be retried;
// the lesson passes (XP once, streak every time) when every question is right.
export function playerStart(id) {
  const lesson = lessonById(id);
  return lesson ? { id, step: 0, cards: lesson.points.length, qi: 0, picked: null, right: null, misses: 0, done: false, xp: 0 } : null;
}
export function playerNext(st) {
  if (!st || st.done) return st;
  if (st.step < st.cards) return { ...st, step: st.step + 1 };
  return st;
}
export function playerPick(st, choice, book, now = Date.now()) {
  const lesson = lessonById(st?.id);
  if (!lesson || st.step < st.cards || st.done) return st;
  const quiz = quizOf(lesson);
  const q = quiz[st.qi];
  const right = Number(choice) === q.answer;
  if (!right) return { ...st, picked: Number(choice), right: false, misses: st.misses + 1 };
  if (st.qi + 1 < quiz.length) return { ...st, picked: Number(choice), right: true, advance: true };
  const res = answerLesson(book, st.id, lesson.answer, now);
  return { ...st, picked: Number(choice), right: true, done: true, xp: res.xp || 0, first: !!res.first };
}
export function playerAdvance(st) {
  if (!st?.advance) return st;
  return { ...st, qi: st.qi + 1, picked: null, right: null, advance: false };
}

export const ACADEMY_BADGES = Object.freeze([
  { id: 'first-lesson', title: 'First lesson', art: 'lesson', test: (s) => s.finished >= 1 },
  { id: 'streak-3', title: '3-day streak', art: 'streak', test: (s, streak) => (streak?.days || 0) >= 3 },
  { id: 'scam-spotter', title: 'Scam spotter', art: 'scam', test: (s) => s.courses.find((c) => c.id === 'scams')?.complete },
  { id: 'saver', title: 'Cushion builder', art: 'saver', test: (s) => s.courses.find((c) => c.id === 'emergency')?.complete },
  { id: 'compounder', title: 'Compounder', art: 'compound', test: (s) => s.courses.find((c) => c.id === 'investing')?.complete },
  { id: 'chart-reader', title: 'Odds reader', art: 'chart', test: (s) => s.courses.find((c) => c.id === 'predict')?.complete },
  { id: 'graduate', title: 'Academy graduate', art: 'academy', test: (s) => s.coursesDone === COURSES.length },
]);
export const academyBadges = (summary, streak) => ACADEMY_BADGES.map((b) => ({ ...b, earned: !!b.test(summary, streak) }));
export const allAcademyLessons = () => ALL_LESSONS;
