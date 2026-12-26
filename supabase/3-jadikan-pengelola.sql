-- Menjadikan satu akun sebagai pengelola. Akunnya harus sudah mendaftar di website.
-- Ganti email di bawah ini, lalu Run.
with akun as (
  update public.profil set peran = 'pengelola'
  where id = (select id from auth.users where email = 'GANTI-DENGAN@EMAIL.ANDA')
  returning id
)
-- Kampanye contoh yang belum punya pemilik diserahkan ke akun ini, supaya panelnya bisa dicoba.
-- Untuk pengelola sungguhan, hapus tiga baris berikut dan ganti dengan: select * from akun;
update public.kampanye set pengelola_id = akun.id
from akun where pengelola_id is null
returning kampanye.id, judul;
