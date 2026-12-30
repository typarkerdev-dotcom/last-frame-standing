/** For browser storage, which can be blocked or full. The game still plays, but may not remember. */
export function attempt<T>(use: () => T): T | undefined {
  try {
    return use()
  } catch {
    return undefined
  }
}
