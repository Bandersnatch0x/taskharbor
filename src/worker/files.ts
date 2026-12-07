// The one file the worker reads outside the plugin: the inbox agents append to-dos to.
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

/** Taking what the inbox holds, so tests can stand in for the disk. */
export interface InboxFile {
  path: string
  /** A durable claimed batch; only ack removes it after the task transaction commits. */
  take(): Promise<{ id: string; text: string } | undefined>
  ack(id: string): Promise<void>
}

async function readIfThere(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if ((error as { code?: string }).code === 'ENOENT') return undefined
    throw error
  }
}

/**
 * The inbox at `path`. Taking moves the file aside before reading it, so a line an agent appends
 * meanwhile starts a new inbox for the next look instead of being wiped with what was just read.
 */
export function inboxFileAt(path: string): InboxFile {
  const taken = `${path}.taken`
  const receipt = `${taken}.id`
  return {
    path,
    async take() {
      let text = await readIfThere(taken)
      if (text === undefined) {
        // An acknowledgement may have removed the batch just before a restart.
        await rm(receipt, { force: true })
        try { await rename(path, taken) }
        catch (error) {
          if ((error as { code?: string }).code === 'ENOENT') return undefined
          throw error
        }
        text = await readFile(taken, 'utf8')
      }
      let id = await readIfThere(receipt)
      if (id === undefined) {
        id = randomUUID()
        await writeFile(`${receipt}.tmp`, id, 'utf8')
        await rename(`${receipt}.tmp`, receipt)
      }
      if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error('Invalid inbox receipt; batch retained.')
      return { id, text }
    },
    async ack(id) {
      if (await readIfThere(receipt) !== id) throw new Error('Inbox receipt changed; batch retained.')
      await rm(taken, { force: true })
      await rm(receipt, { force: true })
    }
  }
}

export function inboxFile(): InboxFile {
  return inboxFileAt(join(homedir(), '.taskharbor', 'inbox.md'))
}
