
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://twxspfdfwcaaplrwbcqe.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3eHNwZmRmd2NhYXBscndiY3FlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU0NDc1MjUsImV4cCI6MjA4MTAyMzUyNX0.Z1GyCBNjwRFKUbod9Kz99OWirSxraAfhsijNn09A9lk';

export const supabase = createClient(supabaseUrl, supabaseKey);
