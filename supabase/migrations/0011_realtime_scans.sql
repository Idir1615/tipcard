-- Temps réel : le tableau de bord est prévenu à chaque nouveau scan (Supabase Realtime).
-- Sécurité : Realtime applique la RLS de scan_events (« members read scans ») à chaque abonné :
-- un commerçant n'est prévenu que des scans de SON entreprise.

alter publication supabase_realtime add table scan_events;
