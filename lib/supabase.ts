
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// Ensure the URL matches your project ID from the connection string provided
const supabaseUrl = 'https://twjeyqcqfmhmrexxfmbs.supabase.co';

/**
 * CRITICAL: The Anon Key must be a valid JWT string starting with 'eyJ'.
 * You can find this in your Supabase Dashboard: 
 * Project Settings -> API -> anon / public key
 */
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3amV5cWNxZm1obXJleHhmbWJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY4MTk3MDksImV4cCI6MjA4MjM5NTcwOX0.il-gSihQfyhKDll_cgOF0pZBEilrD0ALxEnPmEVfVQA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
