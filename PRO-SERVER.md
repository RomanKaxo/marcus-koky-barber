# marcuskoky.cz: nasazení

Obsah složky `web/` patří do kořene webu pro `marcuskoky.cz` i `www.marcuskoky.cz`.
Hlavní adresa je `https://www.marcuskoky.cz/` (holá doména a http přesměrují sem).

## Požadavky
- PHP 8.2+, `pdo_sqlite`, funkční `mail()` (rezervace a newsletter)
- HTTPS certifikát pro obě jména
- zápis pro PHP do složky s databází (nejlépe mimo kořen webu, nastavuje se `data_dir`)

## Nastavení newsletteru
`api/config.example.php` zkopírovat jako `mkb-config.php` o složku výš než kořen webu a vyplnit
`admin_password_hash`, `secret` a `data_dir`. Návod je v komentářích souboru. Hesla neposílat chatem.

## Apache
Stačí přiložený `.htaccess`.

## Nginx (`.htaccess` se ignoruje, do konfigurace webu přidat)
```
error_page 404 /404.html;
location ~ ^/api/(data|lib)(/|$) { deny all; }
location ~ ^/api/config(\.example)?\.php$ { deny all; }
location ~ ^/o-mne/?$ { return 301 /#holici; }
location ~ ^/cenik/?$ { return 301 /#cenik; }
location ~ ^/portfolio/?$ { return 301 /#prace; }
location ~ ^/reference/?$ { return 301 /#reference; }
location ~ ^/kontakt/?$ { return 301 /#kontakt; }
location ~ ^/gdpr/?$ { return 301 /gdpr.html; }
location ~ ^/nase-projekty/?$ { return 301 /; }
location ^~ /l/ { return 301 /; }
```
