-- Sécurité : seuls les liens de collecte d'avis Google sont acceptés comme destination d'une carte.
-- L'ancienne règle acceptait n'importe quelle page de google.*, ce qui laissait passer :
--   - de faux domaines : https://www.google.evil.com/
--   - le redirecteur de Google : https://www.google.com/url?q=https://site-frauduleux.com
-- Notre domaine aurait alors pu servir à envoyer des visiteurs vers des sites frauduleux.
-- Même expression que GOOGLE_REVIEW_URL_PATTERN dans lib/validation.ts.

alter table stores drop constraint stores_google_review_url_check;

alter table stores add constraint stores_google_review_url_check check (
  length(google_review_url) <= 500
  and google_review_url ~ '^https://(search\.google\.com/local/writereview\?placeid=[A-Za-z0-9_-]+(&[A-Za-z0-9_.%=-]*)*|g\.page/r/[A-Za-z0-9_-]+/review/?|maps\.app\.goo\.gl/[A-Za-z0-9_-]+/?)$'
);
