-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- 1. REPORTS TABLE (Community Gaps)
create table public.reports (
  id uuid default uuid_generate_v4() primary key,
  sdg_code text not null default 'SDG-6',
  title text not null,
  description text,
  original_transcript text,
  detected_language text default 'English',
  submission_channel text not null default 'web_offline' check (submission_channel in ('web_offline', 'voice_local', 'sms_feature_phone')),
  category text not null, -- e.g., 'Broken Borehole', 'Contaminated Water', 'Blocked Drainage'
  state text not null,    -- e.g., 'Kano', 'Lagos', 'FCT'
  lga text not null,      -- e.g., 'Nassarawa', 'Ikeja'
  latitude double precision not null,
  longitude double precision not null,
  image_url text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'in_progress', 'resolved')),
  verification_count int not null default 1,
  reporter_alias text default 'Community Member',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. PEER VERIFICATIONS TABLE ("Verify issues with neighbors")
create table public.report_verifications (
  id uuid default uuid_generate_v4() primary key,
  report_id uuid references public.reports(id) on delete cascade not null,
  device_fingerprint text not null, -- Prevents spam without forcing heavy login friction
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(report_id, device_fingerprint)
);

-- 3. COMMUNITY ACTIONS TABLE ("Mobilize NGOs & Volunteers")
create table public.community_actions (
  id uuid default uuid_generate_v4() primary key,
  report_id uuid references public.reports(id) on delete set null,
  title text not null,
  organizer text not null, -- e.g., 'Kano Youth WASH Initiative' or NGO name
  state text not null,
  lga text not null,
  action_date timestamp with time zone not null,
  points_reward int not null default 50,
  participants_count int not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. RPC FUNCTION: Increment verification count & auto-verify at 3 confirmations
create or replace function verify_community_report(p_report_id uuid, p_fingerprint text)
returns void as $$
begin
  insert into public.report_verifications (report_id, device_fingerprint)
  values (p_report_id, p_fingerprint);

  update public.reports
  set 
    verification_count = verification_count + 1,
    status = case when verification_count + 1 >= 3 and status = 'pending' then 'verified' else status end
  where id = p_report_id;
end;
$$ language plpgsql security definer;

-- 5. ENABLE ROW LEVEL SECURITY (RLS) & PUBLIC DEMO POLICIES
alter table public.reports enable row level security;
alter table public.report_verifications enable row level security;
alter table public.community_actions enable row level security;

-- Allow anyone to view and submit reports (Frictionless community reporting)
create policy "Public read reports" on public.reports for select using (true);
create policy "Public insert reports" on public.reports for insert with check (true);

-- Allow anyone to view verifications and read community actions
create policy "Public read verifications" on public.report_verifications for select using (true);
create policy "Public read actions" on public.community_actions for select using (true);

-- 6. SEED DATA (Ready for your Demo)
insert into public.reports (title, description, category, state, lga, latitude, longitude, status, verification_count, reporter_alias)
values 
  ('Non-functional Solar Borehole', 'Main community tap has been dry for 2 weeks; over 200 households affected.', 'Broken Borehole', 'Kano', 'Nassarawa', 12.0022, 8.5920, 'verified', 7, 'Aisha M.'),
  ('Open Drainage Overflow Near Primary School', 'Stagnant wastewater posing health risks to children walking to school.', 'Sanitation Hazard', 'Kano', 'Tarauni', 11.9765, 8.5583, 'pending', 2, 'Ibrahim K.'),
  ('Saline Intrusion in Public Well', 'Water tastes salty and leaves residue after boiling.', 'Water Quality', 'Lagos', 'Surulere', 6.5059, 3.3509, 'verified', 5, 'Chidinma O.');

insert into public.community_actions (title, organizer, state, lga, action_date, points_reward, participants_count)
values
  ('Nassarawa Borehole Valve & Pump Repair Drive', 'WaterAid Local Partners', 'Kano', 'Nassarawa', now() + interval '3 days', 100, 14),
  ('Tarauni School Corridor Drainage Clearing', 'CleanKano Youth Network', 'Kano', 'Tarauni', now() + interval '5 days', 75, 22);
-- 1. Create the public 'report-images' bucket (if it doesn't already exist)
insert into storage.buckets (id, name, public)
values ('report-images', 'report-images', true)
on conflict (id) do nothing;

-- 2. Allow anyone to view uploaded report images
create policy "Public read report-images"
on storage.objects for select
using ( bucket_id = 'report-images' );

-- 3. Allow anyone to upload report images (for community reporting)
create policy "Public upload report-images"
on storage.objects for insert
with check ( bucket_id = 'report-images' );
