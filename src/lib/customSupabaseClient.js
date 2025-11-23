import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ezdplwqvfqoaqihvycem.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6ZHBsd3F2ZnFvYXFpaHZ5Y2VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg3MTA4NzEsImV4cCI6MjA3NDI4Njg3MX0.ckgJiCxvQ5DjPsSyFeMnUVFaeZZXbZKX9PU3RMqOxIY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);