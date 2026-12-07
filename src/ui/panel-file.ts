export interface PanelFileRequest {
  suggestedName: string
  mimeType: string
  data: string
}

export interface PanelFileHost {
  saveAs(options: PanelFileRequest): Promise<{ status: 'saved' | 'cancelled' }>
}

type Tone = 'success' | 'danger'

interface SavePanelFileOptions extends PanelFileRequest {
  files: PanelFileHost | undefined
  close: () => void
  notify: (tone: Tone, text: string, values?: Record<string, string | number>) => void
  formatError: (error: unknown) => string
}

/** Owns one panel file save request and its user-visible result. */
export function savePanelFile(options: SavePanelFileOptions): void {
  options.close()
  if (!options.files) return options.notify('danger', 'This Orca cannot save files from a plugin.')
  void options.files.saveAs({ suggestedName: options.suggestedName, mimeType: options.mimeType, data: options.data })
    .then(result => {
      if (result.status === 'saved') options.notify('success', 'Saved {name}.', { name: options.suggestedName })
    })
    .catch(error => options.notify('danger', 'Could not save: {error}', { error: options.formatError(error) }))
}
