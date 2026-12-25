import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FLASHCARDS, MEMORY_MAPS } from './review'
import { QUIZZES, type QuizQuestion } from './quizzes'
import {
  VUE_STUDY_HOME,
  VUE_STUDY_LESSONS,
  lessonHref,
} from './series'

const metaPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../content/blog/technical/web-development/vue-study/meta.json',
)

const metaPages: string[] = JSON.parse(readFileSync(metaPath, 'utf8')).pages

const publishedSlugs = VUE_STUDY_LESSONS.filter(
  (lesson) => lesson.status === 'published',
).map((lesson) => lesson.slug)

function assertQuizBank(id: string, questions: QuizQuestion[]) {
  expect(questions.length, `${id} quiz is empty`).toBeGreaterThan(0)
  const prompts = new Set<string>()
  for (const question of questions) {
    expect(prompts.has(question.q), `duplicate prompt in ${id}`).toBe(false)
    prompts.add(question.q)
    expect(question.options.length).toBeGreaterThanOrEqual(2)
    expect(question.answer).toBeGreaterThanOrEqual(0)
    expect(question.answer).toBeLessThan(question.options.length)
    expect(question.why.trim().length).toBeGreaterThan(0)
    expect(question.review.href.startsWith('#')).toBe(true)
    expect(question.review.label.trim().length).toBeGreaterThan(0)
  }
}

describe('Vue Study series catalog', () => {
  it('lists the same published lesson slugs as content meta.json', () => {
    expect(publishedSlugs).toEqual(metaPages)
  })

  it('builds lesson links under the series home', () => {
    expect(lessonHref('vue-fundamentals')).toBe(
      `${VUE_STUDY_HOME}/vue-fundamentals`,
    )
  })

  it('provides quizzes, memory maps, and flashcards for every published lesson', () => {
    for (const slug of publishedSlugs) {
      assertQuizBank(slug, QUIZZES[slug as keyof typeof QUIZZES])
      expect(MEMORY_MAPS[slug as keyof typeof MEMORY_MAPS]?.length).toBeGreaterThan(
        0,
      )
      expect(FLASHCARDS[slug as keyof typeof FLASHCARDS]?.length).toBeGreaterThan(
        0,
      )
    }
  })

  it('covers exactly the published lessons in quiz and review data', () => {
    expect(Object.keys(QUIZZES).sort()).toEqual([...publishedSlugs].sort())
    expect(Object.keys(MEMORY_MAPS).sort()).toEqual([...publishedSlugs].sort())
    expect(Object.keys(FLASHCARDS).sort()).toEqual([...publishedSlugs].sort())
  })
})