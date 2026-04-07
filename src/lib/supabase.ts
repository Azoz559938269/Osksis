import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key is missing. Please add them to your environment variables.');
}

// Use placeholders if missing to prevent "supabaseUrl is required" error on load
export const supabase = createClient(
  supabaseUrl || 'https://placeholder-url.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

/**
 * SQL Schema for Supabase (Run this in your SQL Editor):
 * 
 * -- 1. Users Table
 * create table public.users (
 *   id text primary key, -- Firebase UID
 *   email text unique not null,
 *   display_name text not null,
 *   role text default 'visitor' check (role in ('visitor', 'student', 'teacher', 'admin', 'super_admin')),
 *   serial_number serial unique,
 *   subject text,
 *   assigned_classes jsonb default '[]'::jsonb,
 *   class_id uuid,
 *   created_at timestamp with time zone default timezone('utc'::text, now()) not null
 * );
 * 
 * -- 2. Classes Table
 * create table public.classes (
 *   id uuid default gen_random_uuid() primary key,
 *   name text unique not null,
 *   created_at timestamp with time zone default timezone('utc'::text, now()) not null
 * );
 * 
 * -- 3. Subjects Table
 * create table public.subjects (
 *   id uuid default gen_random_uuid() primary key,
 *   name text unique not null
 * );
 * 
 * -- 4. Grades Table
 * create table public.grades (
 *   id uuid default gen_random_uuid() primary key,
 *   student_id text references public.users(id) on delete cascade not null,
 *   teacher_id text references public.users(id) on delete set null,
 *   category text check (category in ('homework', 'research', 'project', 'test', 'participation')),
 *   score numeric not null,
 *   max_score numeric not null,
 *   period integer check (period in (1, 2)),
 *   created_at timestamp with time zone default timezone('utc'::text, now()) not null
 * );
 * 
 * -- 5. Attendance Table
 * create table public.attendance (
 *   id uuid default gen_random_uuid() primary key,
 *   student_id text references public.users(id) on delete cascade not null,
 *   teacher_id text references public.users(id) on delete set null,
 *   status text check (status in ('absent', 'late', 'present')),
 *   date date default current_date not null,
 *   created_at timestamp with time zone default timezone('utc'::text, now()) not null
 * );
 * 
 * -- 6. Messages Table
 * create table public.messages (
 *   id uuid default gen_random_uuid() primary key,
 *   sender_id text references public.users(id) on delete cascade not null,
 *   receiver_id text references public.users(id) on delete cascade,
 *   content text,
 *   file_url text,
 *   type text check (type in ('text', 'audio', 'image', 'video')),
 *   chat_type text check (chat_type in ('teacher', 'student')),
 *   created_at timestamp with time zone default timezone('utc'::text, now()) not null
 * );
 * 
 * -- 7. Buttons Config Table
 * create table public.buttons_config (
 *   id uuid default gen_random_uuid() primary key,
 *   button_id text not null,
 *   role text not null,
 *   is_visible boolean default true,
 *   label text,
 *   unique(button_id, role)
 * );
 * 
 * -- Enable RLS
 * alter table public.users enable row level security;
 * alter table public.grades enable row level security;
 * alter table public.attendance enable row level security;
 * alter table public.messages enable row level security;
 * alter table public.buttons_config enable row level security;
 * 
 * -- Policies (Simplified for now, you should harden these)
 * create policy "Public profiles are viewable by everyone" on public.users for select using (true);
 * create policy "Users can update their own profile" on public.users for update using (auth.uid() = id);
 * create policy "Admins can update any profile" on public.users for update using (
 *   exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'super_admin'))
 * );
 * 
 * -- Add Super Admin (Replace with your actual UUID after first login)
 * -- insert into public.users (id, email, display_name, role) values ('YOUR_UUID', 'lucfer9834@gmail.com', 'Super Admin', 'super_admin');
 */
