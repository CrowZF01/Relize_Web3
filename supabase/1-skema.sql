-- RELIZE: struktur database dan aturan keamanannya.
-- Cara pakai: Supabase > SQL Editor > New query > tempel semua isi file ini > Run.
-- Cukup dijalankan sekali.
--
-- Kalau tabelnya sudah dibuat SEBELUM ada globe, jangan jalankan ulang file ini. Cukup jalankan:
--   alter table public.kampanye add column bujur double precision not null default 0 check (bujur between -180 and 180),
--                               add column lintang double precision not null default 0 check (lintang between -85 and 85);
--   grant insert (bujur, lintang), update (bujur, lintang) on public.kampanye to authenticated;
--
-- Kunci publik Supabase bisa dilihat siapa saja di browser, jadi keamanan TIDAK bergantung pada
-- kode website. Yang menjaga data adalah aturan (policy) di file ini.

-- ============================================================
-- 1. TABEL
-- ============================================================

-- Satu baris untuk setiap akun. Email dan password disimpan Supabase di auth.users.
create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 100),
  peran text not null default 'donatur' check (peran in ('donatur', 'pengelola')),
  dibuat timestamptz not null default now()
);

create table public.kampanye (
  id bigint generated always as identity primary key,
  judul text not null check (char_length(judul) between 1 and 255),
  sub_judul text not null check (char_length(sub_judul) between 1 and 500),
  kategori text not null check (kategori in ('Pendidikan', 'Kesehatan', 'Lingkungan', 'Kemanusiaan')),
  lokasi text not null check (char_length(lokasi) between 1 and 100),
  -- Titik di globe. Ditunjuk langsung oleh pengelola di formulir.
  bujur double precision not null check (bujur between -180 and 180),
  lintang double precision not null check (lintang between -85 and 85),
  deskripsi text not null check (char_length(deskripsi) between 1 and 10000),
  target_dana bigint not null check (target_dana between 10000 and 1000000000000),
  dana_terkumpul bigint not null default 0 check (dana_terkumpul >= 0),
  penyelenggara text not null,
  pengelola_id uuid references public.profil (id) on delete set null,
  deadline date not null,
  gambar text not null check (char_length(gambar) between 1 and 300),
  dibuat timestamptz not null default now()
);

create table public.donasi (
  id bigint generated always as identity primary key,
  donatur_id uuid not null default auth.uid() references public.profil (id) on delete restrict,
  -- restrict: kampanye yang sudah punya donasi tidak bisa dihapus
  kampanye_id bigint not null references public.kampanye (id) on delete restrict,
  nominal bigint not null check (nominal between 10000 and 1000000000000),
  metode text not null check (metode in ('Gopay', 'Transfer Bank', 'OVO')),
  pesan text not null default '' check (char_length(pesan) <= 1000),
  bukti text not null unique, -- satu bukti transfer hanya bisa dipakai sekali
  status text not null default 'PENDING' check (status in ('PENDING', 'BERHASIL', 'DITOLAK')),
  dibuat timestamptz not null default now()
);

create index on public.kampanye (deadline);
create index on public.kampanye (pengelola_id);
create index on public.donasi (kampanye_id, dibuat desc);
create index on public.donasi (donatur_id, dibuat desc);

-- ============================================================
-- 2. FUNGSI BANTU
-- ============================================================

create function public.hari_ini() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

create function public.peran_saya() returns text
language sql stable security definer set search_path = ''
as $$ select peran from public.profil where id = (select auth.uid()) $$;

create function public.milik_saya(id_kampanye bigint) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.kampanye where id = id_kampanye and pengelola_id = (select auth.uid())) $$;

create function public.masih_dibuka(id_kampanye bigint) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.kampanye where id = id_kampanye and deadline >= public.hari_ini()) $$;

-- Akun baru selalu menjadi donatur. Peran TIDAK diambil dari data yang dikirim pendaftar,
-- karena data itu bisa diubah siapa saja.
create function public.buat_profil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profil (id, nama)
  values (new.id, coalesce(
    nullif(left(trim(new.raw_user_meta_data ->> 'nama'), 100), ''),
    nullif(left(split_part(new.email, '@', 1), 100), ''),
    'Donatur'
  ));
  return new;
end $$;

create trigger saat_akun_dibuat after insert on auth.users
for each row execute function public.buat_profil();

-- Pemilik dan nama penyelenggara diisi dari akun yang membuat, bukan dari formulir
create function public.siapkan_kampanye() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.pengelola_id := auth.uid();
      new.penyelenggara := (select nama from public.profil where id = auth.uid());
      new.dana_terkumpul := 0;
    end if;
    if new.deadline < public.hari_ini() and (tg_op = 'INSERT' or new.deadline <> old.deadline) then
      raise exception 'Deadline tidak boleh sebelum hari ini.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

create trigger sebelum_kampanye_disimpan before insert or update on public.kampanye
for each row execute function public.siapkan_kampanye();

-- ============================================================
-- 3. YANG DIPANGGIL WEBSITE
-- ============================================================

-- Jejak donasi untuk umum: nama donatur sudah disamarkan sejak dari database
create function public.jejak_donasi(id_kampanye bigint default null, jumlah int default 8)
returns table (id bigint, nominal bigint, nama text, dibuat timestamptz, kampanye_id bigint, judul text)
language sql stable security definer set search_path = ''
as $$
  select d.id, d.nominal, left(p.nama, 1) || '•••', d.dibuat, k.id, k.judul
  from public.donasi d
  join public.kampanye k on k.id = d.kampanye_id
  join public.profil p on p.id = d.donatur_id
  where d.status = 'BERHASIL' and (id_kampanye is null or k.id = id_kampanye)
  order by d.dibuat desc
  limit least(greatest(jumlah, 0), 50)
$$;

-- Donasi masuk beserta nama dan email donatur. Hanya untuk pengelola kampanye itu.
create function public.donasi_masuk(id_kampanye bigint)
returns table (id bigint, nominal bigint, metode text, pesan text, bukti_pdf boolean, status text, dibuat timestamptz, nama text, email text)
language sql stable security definer set search_path = ''
as $$
  select d.id, d.nominal, d.metode, d.pesan, d.bukti like '%.pdf', d.status, d.dibuat, p.nama, u.email::text
  from public.donasi d
  join public.profil p on p.id = d.donatur_id
  join auth.users u on u.id = d.donatur_id
  where d.kampanye_id = id_kampanye and public.milik_saya(id_kampanye)
  order by d.dibuat desc
$$;

-- Lokasi file bukti transfer. Hanya untuk pengelola kampanye yang menerima donasinya.
create function public.bukti_donasi(id_donasi bigint) returns text
language sql stable security definer set search_path = ''
as $$ select bukti from public.donasi where id = id_donasi and public.milik_saya(kampanye_id) $$;

-- Menerima atau menolak donasi. Status dan dana kampanye berubah bersama, atau tidak sama sekali.
-- Mengembalikan false jika donasi sudah diproses, jadi klik ganda tidak menambah dana dua kali.
create function public.periksa_donasi(id_donasi bigint, diterima boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  d record;
begin
  update public.donasi
  set status = case when diterima then 'BERHASIL' else 'DITOLAK' end
  where id = id_donasi and status = 'PENDING' and public.milik_saya(kampanye_id)
  returning kampanye_id, nominal into d;

  if not found then
    return false;
  end if;
  if diterima then
    update public.kampanye set dana_terkumpul = dana_terkumpul + d.nominal where id = d.kampanye_id;
  end if;
  return true;
end $$;

-- ============================================================
-- 4. HAK AKSES
-- Dicabut semua dulu, lalu dibuka satu per satu sesuai kebutuhan.
-- ============================================================

revoke all on public.profil, public.kampanye, public.donasi from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.kampanye to anon, authenticated;
grant select on public.profil, public.donasi to authenticated;

-- Dana, pemilik, dan nama penyelenggara sengaja tidak ada di daftar kolom ini
grant insert (judul, sub_judul, kategori, lokasi, bujur, lintang, deskripsi, target_dana, deadline, gambar) on public.kampanye to authenticated;
grant update (judul, sub_judul, kategori, lokasi, bujur, lintang, deskripsi, target_dana, deadline, gambar) on public.kampanye to authenticated;
grant delete on public.kampanye to authenticated;
-- Status sengaja tidak ada di sini: donatur tidak bisa menandai donasinya sendiri sebagai diterima
grant insert (kampanye_id, nominal, metode, pesan, bukti) on public.donasi to authenticated;

grant execute on function public.jejak_donasi(bigint, int) to anon, authenticated;
grant execute on function public.hari_ini(), public.peran_saya(), public.milik_saya(bigint), public.masih_dibuka(bigint) to authenticated;
grant execute on function public.donasi_masuk(bigint), public.bukti_donasi(bigint), public.periksa_donasi(bigint, boolean) to authenticated;

alter table public.profil enable row level security;
alter table public.kampanye enable row level security;
alter table public.donasi enable row level security;

create policy "Setiap orang hanya melihat profilnya sendiri" on public.profil
  for select to authenticated using (id = (select auth.uid()));

create policy "Kampanye terbuka untuk umum" on public.kampanye
  for select to anon, authenticated using (true);
create policy "Pengelola membuat kampanye" on public.kampanye
  for insert to authenticated with check ((select public.peran_saya()) = 'pengelola' and pengelola_id = (select auth.uid()));
create policy "Pengelola mengubah kampanyenya sendiri" on public.kampanye
  for update to authenticated using (pengelola_id = (select auth.uid())) with check (pengelola_id = (select auth.uid()));
create policy "Pengelola menghapus kampanye yang belum punya dana" on public.kampanye
  for delete to authenticated using (pengelola_id = (select auth.uid()) and dana_terkumpul = 0);

create policy "Donatur melihat donasinya sendiri" on public.donasi
  for select to authenticated using (donatur_id = (select auth.uid()));
create policy "Donatur mengirim donasi" on public.donasi
  for insert to authenticated with check (
    donatur_id = (select auth.uid())
    and (select public.peran_saya()) = 'donatur'
    and public.masih_dibuka(kampanye_id)
    and split_part(bukti, '/', 1) = (select auth.uid())::text
  );

-- ============================================================
-- 5. PENYIMPANAN FILE
-- foto: boleh dilihat umum. bukti: tertutup.
-- Setiap akun hanya bisa mengunggah ke folder dengan id akunnya sendiri.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('foto', 'foto', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('bukti', 'bukti', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create function public.boleh_lihat_bukti(nama_file text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.donasi d
    join public.kampanye k on k.id = d.kampanye_id
    where d.bukti = nama_file and k.pengelola_id = (select auth.uid())
  )
$$;
revoke execute on function public.boleh_lihat_bukti(text) from public, anon;
grant execute on function public.boleh_lihat_bukti(text) to authenticated;

create policy "Pengelola mengunggah foto kampanye" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'foto'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and (select public.peran_saya()) = 'pengelola'
  );
create policy "Donatur mengunggah bukti transfer" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'bukti'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and (select public.peran_saya()) = 'donatur'
  );
create policy "Bukti hanya untuk pengirim dan pengelola kampanyenya" on storage.objects
  for select to authenticated using (
    bucket_id = 'bukti'
    and (split_part(name, '/', 1) = (select auth.uid())::text or public.boleh_lihat_bukti(name))
  );
