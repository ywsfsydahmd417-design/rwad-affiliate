import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zokmmprkjpizrlbejmji.supabase.co';
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_A2qFKbnM0vSwiMMk13KFlQ_uGfv4d5z';

export const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
