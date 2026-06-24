import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://wdiabxgyhbeljiuzbejb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndkaWFieGd5aGJlbGppdXpiZWpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIxMjI1ODAsImV4cCI6MjA5NzY5ODU4MH0.QnXZL-vQINxZYjEVVdM9Ud_DfQd9iwl__1T-vqu478s';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);