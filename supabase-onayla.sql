-- TA2IW — üyelik onaylama fonksiyonu (yonetim.html "Onayla" düğmesi)
-- Supabase SQL Editor'de bir kez çalıştır. Çağrı: rpc/onayla { p_callsign, p_sifre }
create or replace function public.onayla(p_callsign text, p_sifre text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  adet integer;
begin
  if p_sifre <> 'ta2iw-onay-2026' then
    return json_build_object('ok', false, 'hata', 'sifre');
  end if;

  update public.uyelik
     set status = 'approved',
         approved_at = now()
   where upper(callsign) = upper(trim(p_callsign))
     and status <> 'approved';
  get diagnostics adet = row_count;

  if adet = 0 then
    -- zaten onaylı ya da hiç yok
    if exists (select 1 from public.uyelik where upper(callsign) = upper(trim(p_callsign))) then
      return json_build_object('ok', true, 'sayisi', 0, 'not', 'zaten onayli');
    end if;
    return json_build_object('ok', false, 'hata', 'bulunamadi');
  end if;

  return json_build_object('ok', true, 'sayisi', adet);
end;
$$;

grant execute on function public.onayla(text, text) to anon;
