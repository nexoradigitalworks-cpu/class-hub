-- ============================================================================
-- CLASSHUB 2.0 MIGRATION — STUDENT PROFILES, FAMILY CONTACTS & SENSITIVE INFO
-- Backward-compatible, idempotent, strict privacy & RLS enforcement.
-- ============================================================================

-- 1. STUDENT PROFILES TABLE (Anagrafica & Contatti Personali)
-- Separate from public.profiles so classmates cannot read birth date/place/phone.
create table if not exists public.student_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date,
  birth_place text,
  phone text,
  residence_city text,
  apple_calendar_enabled boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. STUDENT FAMILY CONTACTS TABLE (Referenti Familiari Flessibili)
create table if not exists public.student_family_contacts (
  id uuid default gen_random_uuid() primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  first_name text not null,
  last_name text not null default '',
  relation_type text not null default 'GENITORE' check (relation_type in ('GENITORE', 'TUTORE', 'ALTRO')),
  relation_label text,
  phone text not null default '',
  email text not null default '',
  is_primary boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_student_family_contacts_student on public.student_family_contacts(student_id);

-- 3. STUDENT SENSITIVE INFO TABLE (Allergie & Informazioni Riservate)
-- Strictly separated table with Admin-or-Owner-only RLS. Never joined in public queries.
create table if not exists public.student_sensitive_info (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  allergies text,
  medical_notes text,
  important_notes text,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. STRICT HELPER FUNCTION FOR ADMIN ACCESS TO CLASS STUDENTS
-- Explicitly requires viewer to hold 'ADMIN' role in a shared class.
-- 'CONTROLLER' and 'STUDENT' do NOT gain access to other students' profiles.
create or replace function public.is_admin_of_student(p_student_id uuid, p_viewer_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.class_members target_cm
    join public.class_members viewer_cm
      on viewer_cm.class_id = target_cm.class_id
    where target_cm.user_id = p_student_id
      and viewer_cm.user_id = p_viewer_id
      and viewer_cm.role = 'ADMIN'::public.class_role
  );
$$;

grant execute on function public.is_admin_of_student(uuid, uuid) to authenticated;

-- 5. ENABLE ROW LEVEL SECURITY
alter table public.student_profiles enable row level security;
alter table public.student_family_contacts enable row level security;
alter table public.student_sensitive_info enable row level security;

-- 6. RLS POLICIES — student_profiles
drop policy if exists "Student profile readable by owner or class admin" on public.student_profiles;
create policy "Student profile readable by owner or class admin"
  on public.student_profiles for select
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

drop policy if exists "Student profile insertable by owner or class admin" on public.student_profiles;
create policy "Student profile insertable by owner or class admin"
  on public.student_profiles for insert
  to authenticated
  with check (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

drop policy if exists "Student profile updatable by owner or class admin" on public.student_profiles;
create policy "Student profile updatable by owner or class admin"
  on public.student_profiles for update
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  )
  with check (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

drop policy if exists "Student profile deletable by owner or class admin" on public.student_profiles;
create policy "Student profile deletable by owner or class admin"
  on public.student_profiles for delete
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

-- 7. RLS POLICIES — student_family_contacts
drop policy if exists "Family contacts readable by owner or class admin" on public.student_family_contacts;
create policy "Family contacts readable by owner or class admin"
  on public.student_family_contacts for select
  to authenticated
  using (
    auth.uid() = student_id
    or public.is_admin_of_student(student_id, auth.uid())
  );

drop policy if exists "Family contacts insertable by owner or class admin" on public.student_family_contacts;
create policy "Family contacts insertable by owner or class admin"
  on public.student_family_contacts for insert
  to authenticated
  with check (
    auth.uid() = student_id
    or public.is_admin_of_student(student_id, auth.uid())
  );

drop policy if exists "Family contacts updatable by owner or class admin" on public.student_family_contacts;
create policy "Family contacts updatable by owner or class admin"
  on public.student_family_contacts for update
  to authenticated
  using (
    auth.uid() = student_id
    or public.is_admin_of_student(student_id, auth.uid())
  )
  with check (
    auth.uid() = student_id
    or public.is_admin_of_student(student_id, auth.uid())
  );

drop policy if exists "Family contacts deletable by owner or class admin" on public.student_family_contacts;
create policy "Family contacts deletable by owner or class admin"
  on public.student_family_contacts for delete
  to authenticated
  using (
    auth.uid() = student_id
    or public.is_admin_of_student(student_id, auth.uid())
  );

-- 8. RLS POLICIES — student_sensitive_info (Ultra-restrictive)
drop policy if exists "Sensitive info readable only by owner or class admin" on public.student_sensitive_info;
create policy "Sensitive info readable only by owner or class admin"
  on public.student_sensitive_info for select
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

drop policy if exists "Sensitive info insertable only by owner or class admin" on public.student_sensitive_info;
create policy "Sensitive info insertable only by owner or class admin"
  on public.student_sensitive_info for insert
  to authenticated
  with check (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

drop policy if exists "Sensitive info updatable only by owner or class admin" on public.student_sensitive_info;
create policy "Sensitive info updatable only by owner or class admin"
  on public.student_sensitive_info for update
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  )
  with check (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

drop policy if exists "Sensitive info deletable only by owner or class admin" on public.student_sensitive_info;
create policy "Sensitive info deletable only by owner or class admin"
  on public.student_sensitive_info for delete
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_admin_of_student(user_id, auth.uid())
  );

-- 9. GRANT TABLE PERMISSIONS TO AUTHENTICATED USERS (RLS enforces row isolation)
grant select, insert, update, delete on public.student_profiles to authenticated;
grant select, insert, update, delete on public.student_family_contacts to authenticated;
grant select, insert, update, delete on public.student_sensitive_info to authenticated;
