-- Yönetim paneli, web push abonelikleri ve cihazlar arası kayıt taşıma. 04'ten sonra çalıştırın.
-- Tekrar çalıştırmak güvenlidir.

-- 1) Yöneticiler. Kendinizi eklemek için (hesabınızı önce Profil > Hesap'tan e-postanıza bağlayın):
--    insert into public.yoneticiler (user_id) select id from auth.users where email = 'siz@ornek.com' on conflict do nothing;
create table if not exists public.yoneticiler (
  user_id uuid primary key references auth.users (id) on delete cascade,
  eklenme timestamptz not null default now()
);
alter table public.yoneticiler enable row level security;
drop policy if exists "yönetici kendini görür" on public.yoneticiler;
create policy "yönetici kendini görür" on public.yoneticiler for select to authenticated using (user_id = auth.uid());

create or replace function public.yonetici_mi() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.yoneticiler where user_id = auth.uid());
$$;
grant execute on function public.yonetici_mi() to authenticated;

-- Yöneticiler bildirimleri ve önerileri görür, durumlarını günceller
drop policy if exists "yönetici bildirimleri görür" on public.ilan_bildirimleri;
create policy "yönetici bildirimleri görür" on public.ilan_bildirimleri for select to authenticated using (public.yonetici_mi());
drop policy if exists "yönetici bildirimleri günceller" on public.ilan_bildirimleri;
create policy "yönetici bildirimleri günceller" on public.ilan_bildirimleri for update to authenticated using (public.yonetici_mi());
drop policy if exists "yönetici önerileri görür" on public.ilan_onerileri;
create policy "yönetici önerileri görür" on public.ilan_onerileri for select to authenticated using (public.yonetici_mi());
drop policy if exists "yönetici önerileri günceller" on public.ilan_onerileri;
create policy "yönetici önerileri günceller" on public.ilan_onerileri for update to authenticated using (public.yonetici_mi());

-- Yöneticiler ilan ekler ve düzenler (önerileri yayınlamak, süresi geçeni işaretlemek için)
drop policy if exists "yönetici ilan ekler" on public.firsatlar;
create policy "yönetici ilan ekler" on public.firsatlar for insert to authenticated with check (public.yonetici_mi());
drop policy if exists "yönetici ilan günceller" on public.firsatlar;
create policy "yönetici ilan günceller" on public.firsatlar for update to authenticated using (public.yonetici_mi());

-- 2) Web push abonelikleri (site kapalıyken de bildirim için)
create table if not exists public.push_abonelikleri (
  endpoint text primary key,
  ogrenci_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  olusturma timestamptz not null default now()
);
alter table public.push_abonelikleri enable row level security;
drop policy if exists "kendi aboneliği" on public.push_abonelikleri;
create policy "kendi aboneliği" on public.push_abonelikleri for all to authenticated
  using (ogrenci_id = auth.uid()) with check (ogrenci_id = auth.uid());

-- 3) Başka cihazda giriş yaparken o cihazdaki anonim kayıtları taşıma.
--    Anonim oturum bir taşıma kodu üretir; giriş yaptıktan sonra yeni hesap bu kodla kayıtları devralır.
--    Kod yalnızca anonim hesap için, 1 saat içinde ve bir kez kullanılabilir.
create table if not exists public.kayit_tasima (
  kod uuid primary key default gen_random_uuid(),
  eski_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  olusturma timestamptz not null default now()
);
alter table public.kayit_tasima enable row level security;
drop policy if exists "kendi kodunu üretir" on public.kayit_tasima;
create policy "kendi kodunu üretir" on public.kayit_tasima for insert to authenticated with check (eski_id = auth.uid());
drop policy if exists "kendi kodunu görür" on public.kayit_tasima;
create policy "kendi kodunu görür" on public.kayit_tasima for select to authenticated using (eski_id = auth.uid());

create or replace function public.kayitlari_tasi(p_kod uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_eski uuid;
  v_sayi integer;
begin
  delete from public.kayit_tasima
  where kod = p_kod and olusturma > now() - interval '1 hour'
  returning eski_id into v_eski;
  if v_eski is null or v_eski = auth.uid() then return 0; end if;
  if not coalesce((select is_anonymous from auth.users where id = v_eski), false) then return 0; end if;

  insert into public.kaydedilenler (ogrenci_id, firsat_id, durum, notum, kaydetme_tarihi)
  select auth.uid(), firsat_id, durum, notum, kaydetme_tarihi from public.kaydedilenler where ogrenci_id = v_eski
  on conflict do nothing;
  get diagnostics v_sayi = row_count;

  -- Yeni hesabın profili boşsa anonim profil bilgilerini de al
  if not exists (select 1 from public.profiller where id = auth.uid() and universite is not null) then
    insert into public.profiller (id, ad, universite, bolum, bolum_adi, sinif, sehir, ilgi_alanlari, dil, dil_seviyesi, ogrenim_durumu, gano)
    select auth.uid(), ad, universite, bolum, bolum_adi, sinif, sehir, ilgi_alanlari, dil, dil_seviyesi, ogrenim_durumu, gano
    from public.profiller where id = v_eski and universite is not null
    on conflict (id) do update set ad = excluded.ad, universite = excluded.universite, bolum = excluded.bolum, bolum_adi = excluded.bolum_adi,
      sinif = excluded.sinif, sehir = excluded.sehir, ilgi_alanlari = excluded.ilgi_alanlari, dil = excluded.dil,
      dil_seviyesi = excluded.dil_seviyesi, ogrenim_durumu = excluded.ogrenim_durumu, gano = excluded.gano;
  end if;
  return v_sayi;
end $$;
grant execute on function public.kayitlari_tasi(uuid) to authenticated;
