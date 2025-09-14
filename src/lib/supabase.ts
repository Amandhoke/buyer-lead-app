import { createClient } from '@supabase/supabase-js'

// Get environment variables with fallback values (these should match your .env.local)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fmjcbpvukcvyvdyvhgpe.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtamNicHZ1a2N2eXZkeXZoZ3BlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODMzMDAsImV4cCI6MjA3MzM1OTMwMH0.WK3kRxz_lx8a6xq7giV8ZYoGPRnfvbsbu5ziHNkPBqY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// For server-side operations that require elevated permissions
export const createServerClient = () => {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}