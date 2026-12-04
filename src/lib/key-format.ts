/**
 * Shared key-format helpers. Kept free of Node imports so both the settings
 * API route and the client settings form can use them.
 */

/**
 * OpenRouter keys are issued as `sk-or-v1-<hex>`. Anything else is almost
 * always a placeholder, and OpenRouter answers it with a bare
 * "Missing Authentication header" that is confusing to debug.
 */
export function isOpenRouterKey(key: string) {
  return /^sk-or-v1-[A-Za-z0-9._-]{16,}$/.test(key.trim());
}

export const KEY_FORMAT_ERROR =
  "That doesn't look like an OpenRouter key. Keys start with sk-or-v1- — create one at openrouter.ai/keys.";
