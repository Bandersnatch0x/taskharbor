interface CopyTextOptions {
  direct: () => Promise<void>
  fallback: () => boolean
  closed: () => boolean
}

/** Coordinates direct clipboard permission, the click-only fallback and panel shutdown. */
export async function copyPanelText(options: CopyTextOptions): Promise<boolean> {
  try {
    await options.direct()
    return true
  } catch (error) {
    if (options.closed()) throw error
    return options.fallback()
  }
}
