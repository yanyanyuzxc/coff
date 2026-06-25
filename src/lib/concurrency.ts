import { ERROR_CODES, isApiError } from '@/lib/request'

/** 并发冲突（CONCURRENT_CONFLICT）时自动重试一次的包装器。 */
export async function withConcurrencyRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    if (isApiError(err) && err.code === ERROR_CODES.CONCURRENT_CONFLICT) {
      return await fn()
    }
    throw err
  }
}
