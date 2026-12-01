# Drupal 11 setup

## Start and install Drupal

1. Install Docker Desktop and run `docker compose up -d`.
2. Visit `http://localhost:8080` and complete the Drupal installer.
3. Select **PostgreSQL** as the database type and enter:
   - Host: `db`
   - Database: `drupal`
   - Username: `drupal`
   - Password: `drupal`
   - Port: `5432`
4. Sign in with the administrator account you created.
5. Set **Guitars Theme** as the default theme at `/admin/appearance`.
6. Enable **Guitars Import** at `/admin/modules`.
7. Import the collection at `/admin/config/guitars/import`.

The module provisions the Guitar content type and its fields, creates the
Guitars view, and sets that view as the front page. The import form is
administrator-only, uses Drupal Form API's CSRF protection, and updates existing
records by title when run again.

## Theme and content

- Theme source: `drupal_themes/guitars_theme`
- Twig templates: `drupal_themes/guitars_theme/templates`
- Tailwind source and compiled CSS: `css/input.css` and `css/style.css`
- JavaScript translations and interactions: `js/translations.js`,
  `js/guitars.js`, and `js/audio.js`
- Guitar data: `drupal_modules/guitars_import/data/guitars.json`
- Guitar images are bundled with the theme and copied to Drupal's public files
  directory by the import form.

Tailwind rebuilds automatically in the `tailwind` service. To run a one-time
build, use `docker compose exec tailwind npm run build`. Clear Drupal caches
after changing Twig templates or theme libraries.

## Accessibility and search metadata

The theme includes a skip link, semantic headings and landmarks, explicit form
labels, keyboard-operable gallery controls, translated accessible names,
visible focus styles, reduced-motion handling, live filter results, and a
focus-managed lightbox. Gallery images have descriptive alternative text and
intrinsic dimensions.

The page provides a unique title, descriptive meta text, canonical URL, and
Open Graph metadata. Confirm the final accessibility, SEO, and performance
scores against the deployed URL: Lighthouse scores depend on the browser,
environment, Drupal configuration, and hosting performance.

## Troubleshooting

- If the gallery is empty, check that the theme is default, the module is
  enabled, and the import form completed without image warnings.
- If theme changes do not appear, check the `tailwind` service and clear Drupal
  caches.
- The database is stored in the Compose `db_data` volume; do not remove it to
  restart the site.
