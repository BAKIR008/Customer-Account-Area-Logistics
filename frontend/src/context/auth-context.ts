import { createContext, type Dispatch, type SetStateAction } from 'react';
import type { UserProfile } from '@/types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  company: string;
  phone?: string;
  address?: string;
}

export interface AuthContextValue {
  user: UserProfile | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: Dispatch<SetStateAction<UserProfile | null>>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
