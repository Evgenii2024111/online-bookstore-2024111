export const EMBEDDING_MODEL = '@cf/baai/bge-small-en-v1.5';
export const EMBEDDING_DIMENSIONS = 384;

export type EmbeddingEnv = {
  AI?: Ai;
};

/**
 * Generates a validated 384-dimensional embedding vector via Workers AI.
 */
export async function embedText(env: EmbeddingEnv, text: string): Promise<number[]> {
  if (!env.AI) {
    throw new Error('AI_UNAVAILABLE');
  }
  const output = (await env.AI.run(EMBEDDING_MODEL, { text: [text] })) as { data?: number[][] };
  const values = output?.data?.[0];
  if (
    !Array.isArray(values) ||
    values.length !== EMBEDDING_DIMENSIONS ||
    values.some((x) => typeof x !== 'number' || !Number.isFinite(x))
  ) {
    throw new Error('INVALID_EMBEDDING');
  }
  return values;
}
