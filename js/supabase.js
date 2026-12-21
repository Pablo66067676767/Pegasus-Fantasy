const SUPABASE_URL = "https://junxxvqxtjxzdvhxlocq.supabase.co";
const SUPABASE_KEY = "sb_publishable_cNTqOXUHWxgobZECcWfkdg_ORdSRF4S";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
