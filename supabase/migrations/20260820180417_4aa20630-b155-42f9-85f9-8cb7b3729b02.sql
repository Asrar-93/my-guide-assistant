
drop policy if exists students_select on public.students;
create policy students_select on public.students for select to authenticated
using (created_by = auth.uid() or has_role(auth.uid(),'admin'::app_role));

drop policy if exists sessions_select on public.sessions;
create policy sessions_select on public.sessions for select to authenticated
using (created_by = auth.uid() or has_role(auth.uid(),'admin'::app_role));

drop policy if exists programs_select on public.programs;
create policy programs_select on public.programs for select to authenticated
using (created_by = auth.uid() or has_role(auth.uid(),'admin'::app_role));

drop policy if exists form_records_select on public.form_records;
create policy form_records_select on public.form_records for select to authenticated
using (created_by = auth.uid() or has_role(auth.uid(),'admin'::app_role));

drop policy if exists profiles_select_authenticated on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated
using (id = auth.uid() or has_role(auth.uid(),'admin'::app_role));
