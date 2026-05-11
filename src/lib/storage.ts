import { AppData, defaultSettings } from '../types';

export const getUsers = () => {
    return JSON.parse(localStorage.getItem('vaultai_users') || '[]');
}

export const registerUser = (username: string, passwordHash: string) => {
    const users = getUsers();
    if (users.find((u: any) => u.username === username)) {
        throw new Error("Tên đăng nhập đã tồn tại!");
    }
    users.push({ username, password: passwordHash });
    localStorage.setItem('vaultai_users', JSON.stringify(users));
}

export const loginUser = (username: string, passwordHash: string) => {
    const users = getUsers();
    const user = users.find((u: any) => u.username === username && u.password === passwordHash);
    if (!user) throw new Error("Sai tên đăng nhập hoặc mật khẩu!");
    localStorage.setItem('vaultai_current_user', username);
}

export const logoutUser = () => {
    localStorage.removeItem('vaultai_current_user');
}

export const getCurrentUser = () => {
    return localStorage.getItem('vaultai_current_user');
}

export const getAppData = (username: string): AppData => {
  const dataString = localStorage.getItem(`vaultai_data_${username}`);
  if (!dataString) {
    const defaultData: AppData = {
      entries: [],
      settings: defaultSettings,
    };
    saveAppData(username, defaultData);
    return defaultData;
  }
  
  try {
    const parsed = JSON.parse(dataString);
    // Merge with default settings to ensure no missing keys
    return {
      entries: parsed.entries || [],
      settings: { ...defaultSettings, ...parsed.settings },
    };
  } catch (error) {
    console.error('Error parsing local storage data', error);
    return { entries: [], settings: defaultSettings };
  }
};

export const saveAppData = (username: string, data: AppData) => {
  localStorage.setItem(`vaultai_data_${username}`, JSON.stringify(data));
};
