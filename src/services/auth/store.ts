/** Signed-in account (email + username). `ready` turns true after the first session check. */
import { create } from "zustand";

export interface Account {
  id: string;
  email: string;
  username: string;
}

interface AuthStore {
  ready: boolean;
  user: Account | null;
  set(p: Partial<Omit<AuthStore, "set">>): void;
}

export const useAuth = create<AuthStore>((set) => ({
  ready: false,
  user: null,
  set: (p) => set(p),
}));

export const currentUser = () => useAuth.getState().user;
