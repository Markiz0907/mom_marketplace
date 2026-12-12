import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://fxastqugyaolmzepowek.supabase.co'; // Например: https://fxastqugyaolmzepowek.supabase.co
const SUPABASE_KEY = 'sb_publishable_raYGxEKLBqnmPNZFPYYRYA_lS8zZ9u-'; // Строка, которая начинается с sb_publishable_

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);