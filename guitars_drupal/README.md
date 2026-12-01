# guitars_drupal

Drupal 11 implementation of the guitar collection, using a custom Drupal theme,
PostgreSQL, and a Tailwind CSS watcher.

## Start the containers

```bash
docker compose up -d
```

Open `http://localhost:8080` and complete the Drupal installer with:

- Database type: PostgreSQL
- Database host: `db`
- Database name/user/password: `drupal`
- Port: `5432`

In Docker Desktop, open the `guitars_drupal` Compose project and click the
Drupal port (`8080:80`) to open the installer/site in your browser.

Then set **Guitars Theme** as the default theme in `/admin/appearance`, enable
**Guitars Import** in `/admin/modules`, and import the collection at
`/admin/config/guitars/import`. The front page is set to the guitars view when
the module is installed.

## Development

The theme is in `drupal_themes/guitars_theme`. Tailwind watches the Twig and JS
sources and writes the stylesheet used by Drupal. To build once:

```bash
docker compose exec tailwind npm run build
```

The import form is administrator-only and can be safely submitted again; it
updates matching guitar records instead of creating duplicates.
