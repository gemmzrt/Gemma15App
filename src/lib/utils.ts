/// <reference types="vite/client" />
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getPublicUrl(path: string | null) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  // Assumption: we will use a generic public bucket for avatars or signed urls logic
  // For simplicity in this demo, we assume avatars are public.
  return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/avatars/${path}`;
}