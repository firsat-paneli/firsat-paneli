-- Otomatik toplayıcı (scripts/topla) için şema. Tekrar çalıştırmak güvenlidir.
-- kaynak_url: ilanın alındığı sayfa; aynı ilan ikinci kez eklenmez, değişirse güncellenir.
-- otomatik: satırı toplayıcı mı ekledi? Elle eklenen/düzenlenen satırlara (false) toplayıcı dokunmaz.

alter table public.firsatlar
  add column if not exists kaynak_url text,
  add column if not exists otomatik boolean not null default false;

create unique index if not exists firsatlar_kaynak_url_tekil on public.firsatlar (kaynak_url);
