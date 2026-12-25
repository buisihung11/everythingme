import { describe, expect, it } from 'vitest'
import { QUIZZES, type QuizQuestion } from './quizzes'
import { prepareQuizQuestions } from './quiz-prepare'

function sampleQuestions(): QuizQuestion[] {
  return [
    {
      q: 'One',
      options: ['a', 'b', 'c'],
      answer: 1,
      why: 'because',
      review: { label: 'L', href: '#one' },
    },
    {
      q: 'Two',
      options: ['x', 'y'],
      answer: 0,
      why: 'because',
      review: { label: 'L', href: '#two' },
    },
  ]
}

describe('prepareQuizQuestions', () => {
  it('keeps question and option order stable when seed is 1', () => {
    const first = prepareQuizQuestions(sampleQuestions(), 1)
    const second = prepareQuizQuestions(sampleQuestions(), 1)
    expect(second).toEqual(first)
    expect(first.map((q) => q.q)).toEqual(['One', 'Two'])
    expect(first[0].order).toEqual(second[0].order)
  })

  it('permutes options without changing the stored answer index', () => {
    const prepared = prepareQuizQuestions(sampleQuestions(), 1)
    for (const question of prepared) {
      expect(question.order).toHaveLength(question.options.length)
      expect(new Set(question.order)).toEqual(
        new Set(question.options.map((_, i) => i)),
      )
      expect(question.options[question.answer]).toBeTruthy()
    }
  })

  it('uses a different question order after the fixed first round', () => {
    const baseline = QUIZZES['vue-fundamentals'].map((q) => q.q)
    const reshuffled = prepareQuizQuestions(QUIZZES['vue-fundamentals'], 42_424)
    expect(reshuffled.map((q) => q.q)).not.toEqual(baseline)
  })
})