export {};

declare global {
  interface Window {
    sandboxAPI?: {
      saveJson: (data: unknown, name?: string) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
      openJson: () => Promise<{ ok: boolean; data?: unknown; canceled?: boolean }>;
      fetchUrl: (url: string, options?: RequestInit) => Promise<{ ok: boolean; text?: string; error?: string }>;
    };
  }
}
