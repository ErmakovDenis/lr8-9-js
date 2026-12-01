import type { User } from "../types/user";

const SESSION_KEY = "users-front:session";
const PENDING_KEY = "users-front:pendingUser";

export type StoredSession = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession> & {
      token?: string;
    };
    // совместимость со старым форматом { token, user }
    if (parsed.accessToken && parsed.refreshToken && parsed.user) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        user: parsed.user,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeSession(session: StoredSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function readPendingUser(): User | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function writePendingUser(user: User | null): void {
  if (!user) {
    localStorage.removeItem(PENDING_KEY);
    return;
  }
  localStorage.setItem(PENDING_KEY, JSON.stringify(user));
}
