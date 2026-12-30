

-- ============================================================
-- TUM KAYITLARI SILME (yonetim.html "Tüm kayıtları sil" dugmesi)
-- ============================================================
create or replace function public.tumunu_sil(p_sifre text)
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

  -- Supabase guvenli mod: WHERE olmadan DELETE reddedilir, bu yuzden id > 0
  delete from public.uyelik where id > 0;
  get diagnostics adet = row_count;

  return json_build_object('ok', true, 'sayisi', adet);
end;
$$;

grant execute on function public.tumunu_sil(text) to anon;


-- ============================================================
-- TEK KAYIT SILME (yonetim.html her satirdaki "Sil" dugmesi)
-- Cagri: rpc/uye_sil  { p_callsign, p_sifre }
-- ============================================================
create or replace function public.uye_sil(p_callsign text, p_sifre text)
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

  delete from public.uyelik where upper(callsign) = upper(trim(p_callsign));
  get diagnostics adet = row_count;

  if adet = 0 then
    return json_build_object('ok', false, 'hata', 'bulunamadi');
  end if;

  return json_build_object('ok', true, 'sayisi', adet);
end;
$$;

grant execute on function public.uye_sil(text, text) to anon;
