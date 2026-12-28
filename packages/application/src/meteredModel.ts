import { addUsage, dailyTokenLimit, dayOf, estimateTokens, tokensUsed } from '@daybreak/domain'
import { z } from 'zod'
import type { Clock, LanguageModel, ModelRequest, UsageLog } from './ports.ts'

export class TokenLimitError extends Error {
  constructor() {
    super('daily token limit reached')
    this.name = 'TokenLimitError'
  }
}

/** A language model that stays within the daily limit, logs its usage, and checks its answers. */
export class MeteredModel {
  private readonly model: LanguageModel
  private readonly usage: UsageLog
  private readonly clock: Clock

  constructor(model: LanguageModel, usage: UsageLog, clock: Clock) {
    this.model = model
    this.usage = usage
    this.clock = clock
  }

  async ask<Answer>(
    step: string,
    { system, prompt }: Omit<ModelRequest, 'schema'>,
    answer: z.ZodType<Answer>,
  ): Promise<Answer> {
    const today = dayOf(this.clock.now())
    const records = await this.usage.load()
    const expected = tokensUsed(records, today) + estimateTokens(system + prompt)
    if (expected > dailyTokenLimit) throw new TokenLimitError()

    const { output, usage } = await this.model.ask({
      system,
      prompt,
      schema: z.toJSONSchema(answer),
    })
    // Saved at once: a crash later in the morning must not hide what was spent.
    await this.usage.save(addUsage(records, today, step, usage))
    const result = answer.safeParse(output)
    // The reason stays out: logs are public, and the answer quotes the news.
    if (!result.success) throw new Error(`the ${step} answer has the wrong shape`)
    return result.data
  }
}
