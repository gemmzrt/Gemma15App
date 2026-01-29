import { createClient } from '@supabase/supabase-js';
import { env } from './env';
// import { Database } from '../types/database.types';

// Usamos <any> explícitamente para evitar errores de compilación TS2769 (tipo 'never')
// debido a discrepancias en la inferencia de tipos manuales vs la librería.
export const supabase = createClient<any>(
  env.VITE_SUPABASE_URL,
  env.VITE_SUPABASE_ANON_KEY
);