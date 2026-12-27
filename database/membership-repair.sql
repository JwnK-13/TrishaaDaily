-- TrishaaDaily Membership: repair privileges + refresh PostgREST schema cache.
-- Aman dijalankan ulang. Tidak menghapus sesi, akun, token, atau data tiket.

DO $$
BEGIN
  IF to_regclass('public.td_viewers') IS NULL THEN
    RAISE EXCEPTION 'Tabel public.td_viewers belum ada. Jangan lanjutkan sebelum database utama TrishaaDaily dipulihkan.';
  END IF;
  IF to_regclass('public.td_memberships') IS NULL THEN
    CREATE TABLE public.td_memberships (
      viewer uuid PRIMARY KEY REFERENCES public.td_viewers(id) ON DELETE CASCADE,
      starts_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      updated_by uuid,
      CONSTRAINT td_memberships_dates CHECK (expires_at > starts_at)
    );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS td_memberships_active_expiry_idx
  ON public.td_memberships (active, expires_at);

ALTER TABLE public.td_memberships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.td_memberships FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.td_memberships TO service_role;

-- Supabase PostgREST reload: API dapat langsung mengenali tabel baru.
NOTIFY pgrst, 'reload schema';
