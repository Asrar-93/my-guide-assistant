-- roles enum
create type public.app_role as enum ('admin', 'counselor', 'viewer');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text,
  school_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles_select_authenticated" on public.profiles for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- user roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'counselor',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "user_roles_select_own" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- new user handler
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, username, school_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'school_name', '')
  );
  insert into public.user_roles (user_id, role) values (new.id, 'counselor')
  on conflict do nothing;
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- students
create table public.students (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null,
  national_id text,
  grade text not null default '',
  classroom text not null default '',
  phone text,
  guardian_name text,
  guardian_phone text,
  status text not null default 'نشطة',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.students to authenticated;
grant all on public.students to service_role;
alter table public.students enable row level security;
create policy "students_select" on public.students for select to authenticated using (true);
create policy "students_insert" on public.students for insert to authenticated with check (created_by = auth.uid());
create policy "students_update" on public.students for update to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "students_delete" on public.students for delete to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create trigger students_updated_at before update on public.students for each row execute function public.set_updated_at();

-- sessions
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  student_name text not null default '',
  session_type text not null default 'إرشاد فردي',
  session_date date not null default current_date,
  topic text not null default '',
  action_taken text,
  recommendation text,
  status text not null default 'مكتملة',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.sessions to authenticated;
grant all on public.sessions to service_role;
alter table public.sessions enable row level security;
create policy "sessions_select" on public.sessions for select to authenticated using (true);
create policy "sessions_insert" on public.sessions for insert to authenticated with check (created_by = auth.uid());
create policy "sessions_update" on public.sessions for update to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "sessions_delete" on public.sessions for delete to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create trigger sessions_updated_at before update on public.sessions for each row execute function public.set_updated_at();

-- programs
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  program_type text not null default 'برنامج وقائي',
  target_group text not null default '',
  program_date date not null default current_date,
  location text,
  beneficiaries int not null default 0,
  goals text,
  status text not null default 'مخطط',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.programs to authenticated;
grant all on public.programs to service_role;
alter table public.programs enable row level security;
create policy "programs_select" on public.programs for select to authenticated using (true);
create policy "programs_insert" on public.programs for insert to authenticated with check (created_by = auth.uid());
create policy "programs_update" on public.programs for update to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "programs_delete" on public.programs for delete to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create trigger programs_updated_at before update on public.programs for each row execute function public.set_updated_at();

-- official form records
create table public.form_records (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  form_type text not null,
  title text not null default '',
  student_id uuid references public.students(id) on delete set null,
  record_date date not null default current_date,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index form_records_type_idx on public.form_records (form_type);
grant select, insert, update, delete on public.form_records to authenticated;
grant all on public.form_records to service_role;
alter table public.form_records enable row level security;
create policy "form_records_select" on public.form_records for select to authenticated using (true);
create policy "form_records_insert" on public.form_records for insert to authenticated with check (created_by = auth.uid());
create policy "form_records_update" on public.form_records for update to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "form_records_delete" on public.form_records for delete to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(),'admin'));
create trigger form_records_updated_at before update on public.form_records for each row execute function public.set_updated_at();