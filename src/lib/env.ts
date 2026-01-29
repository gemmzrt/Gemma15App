/// <reference types="vite/client" />
import { z } from 'zod';

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
});

const parsed = envSchema.safeParse(import.meta.env);

// Fallback preventivo para evitar crash en renderizado si no hay keys
// Esto permitirá que la UI cargue, aunque las peticiones a Supabase fallarán
export const env = parsed.success ? parsed.data : {
  VITE_SUPABASE_URL: 'https://placeholder.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'placeholder-key'
};

if (!parsed.success) {
  console.warn('⚠️ Faltan variables de entorno VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. La app usará valores placeholder.');
}