export {};

declare global {
  interface Window {
    sandboxAPI?: {
      saveJson: (data: unknown, name?: string, targetPath?: string) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
      openJson: () => Promise<{ ok: boolean; data?: unknown; filePath?: string; canceled?: boolean }>;
      getAutoSavePath: () => Promise<{ ok: boolean; filePath?: string }>;
      autoSaveJson: (data: unknown) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
      loadAutoSave: () => Promise<{ ok: boolean; data?: unknown; filePath?: string; missing?: boolean; error?: string }>;
      fetchUrl: (url: string, options?: RequestInit) => Promise<{ ok: boolean; text?: string; error?: string }>;
    };
  }
}
