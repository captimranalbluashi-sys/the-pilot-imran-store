create table if not exists public.products (
  id bigint primary key,
  name text not null,
  category text not null default 'طيران تجاري',
  price numeric not null default 0,
  stock integer not null default 0,
  image text not null,
  sort_order integer not null default 0
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null
);

alter table public.products add column if not exists stock integer not null default 0;

alter table public.products enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products" on public.products
  for select using (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products" on public.products
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "Public can read settings" on public.site_settings;
create policy "Public can read settings" on public.site_settings
  for select using (true);

drop policy if exists "Admins can manage settings" on public.site_settings;
create policy "Admins can manage settings" on public.site_settings
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

insert into public.products (id, name, category, price, stock, image, sort_order) values
  (1, 'طيران الإمارات 2020', 'طيران تجاري', 420, 5, 'assets/365fcb46-a74d-48d9-b0b7-1dd1a34c3858.jpg', 0),
  (2, 'فلاي دبي', 'طيران تجاري', 290, 5, 'assets/96131cf8-07c0-4888-8845-285df718c4ac.jpg', 1),
  (3, 'Gulf Air', 'طيران تجاري', 350, 5, 'assets/b726b8c9-fb03-43a2-948b-4f4ca66f8025.jpg', 2),
  (4, 'الاتحاد للطيران', 'طيران تجاري', 380, 5, 'assets/eb4ff346-3eb2-4c08-9cd2-b3c2ba26f425.jpg', 3),
  (5, 'الطيران العماني', 'طيران تجاري', 360, 5, 'assets/ffb624c1-2a41-41b9-b5a7-5bb29a7dc9b9.jpg', 4)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images" on storage.objects
  for insert with check (bucket_id = 'product-images' and auth.uid() is not null);

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images" on storage.objects
  for update using (bucket_id = 'product-images' and auth.uid() is not null)
  with check (bucket_id = 'product-images' and auth.uid() is not null);

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images" on storage.objects
  for delete using (bucket_id = 'product-images' and auth.uid() is not null);
