import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zokmmprkjpizrlbejmji.supabase.co';
const supabaseKey = 'sb_publishable_A2qFKbnM0vSwiMMk13KFlQ_uGfv4d5z';

export const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
