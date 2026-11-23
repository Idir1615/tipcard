-- Adresse de la boutique, saisie par le commerçant (sa donnée, pas une copie de Google).
-- Sert à afficher la carte Google Maps de l'établissement à côté de ses cartes NFC.
alter table stores add column address text check (length(address) between 1 and 300);
