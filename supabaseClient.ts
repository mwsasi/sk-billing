import { createClient } from "@supabase/supabase-js";

/**
 * SK Cloud ERP - Supabase Connection
 * 
 * Replace the values below with your specific project details from the 
 * Supabase Dashboard (Settings > API).
 */

const SUPABASE_URL = "https://ezwxqtbzacolenqspkst.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_RInrUU3grJZ5sGa-vnjAIw_yhhkpuE8";

// Initialize and export the Supabase client instance
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
