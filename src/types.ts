export interface ServiceEntry {
  id: string;
  name: string;
  url: string;
  username?: string;
  password?: string;
  category: string;
  tags: string[];
  notes: string;
  createdAt: number;
}

export interface AppSettings {
  geminiApiKey: string;
  aiModel: string;
  theme: 'light' | 'dark';
  autoCategorize: boolean;
}

export interface AppData {
  entries: ServiceEntry[];
  settings: AppSettings;
}

export const defaultSettings: AppSettings = {
  geminiApiKey: '',
  aiModel: 'gemini-3-flash-preview', // actually the prompt asked for "gemini-3-flash", etc.
  theme: 'light',
  autoCategorize: true,
};
