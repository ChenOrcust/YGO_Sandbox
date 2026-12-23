import type { AppSettings } from './types';

export {};

declare global {
  interface Window {
    sandboxAPI?: {
      saveJson: (
        data: unknown,
        name?: string,
        targetPath?: string,
        assets?: Record<string, string>,
      ) => Promise<{ ok: boolean; filePath?: string; assetDir?: string; canceled?: boolean }>;
      openJson: () => Promise<{
        ok: boolean;
        data?: unknown;
        assets?: Record<string, string>;
        filePath?: string;
        canceled?: boolean;
      }>;
      getAutoSavePath: () => Promise<{ ok: boolean; filePath?: string }>;
      autoSaveJson: (data: unknown) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
      loadAutoSave: () => Promise<{ ok: boolean; data?: unknown; filePath?: string; missing?: boolean; error?: string }>;
      loadSettings: () => Promise<{ ok: boolean; settings?: AppSettings }>;
      saveSettings: (settings: AppSettings) => Promise<{ ok: boolean; error?: string }>;
      chooseDirectory: (currentPath?: string) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
      readExpansionCards: (options: { directory: string }) => Promise<{
        ok: boolean;
        cards?: Record<string, { id?: string; name?: string; desc?: string; types?: string; picUrl?: string }>;
        error?: string;
      }>;
      readLocalCardImage: (options: {
        directory: string;
        cardId: string;
        originalCardId?: string;
        altArtId?: string;
      }) => Promise<{ ok: boolean; dataUrl?: string; filePath?: string }>;
      searchLocalCardPool: (options: { directory: string; keyword: string; limit?: number }) => Promise<{
        ok: boolean;
        results?: { id: string; name: string; desc: string; type?: number | null }[];
        error?: string;
      }>;
      fetchUrl: (url: string, options?: RequestInit) => Promise<{ ok: boolean; text?: string; error?: string }>;
      fetchExportImage: (url: string) => Promise<{ ok: boolean; dataUrl?: string; error?: string }>;
    };
  }
}
