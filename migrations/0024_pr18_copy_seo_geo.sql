-- PR #18: Corrección de datos en D1 (Port of Plata -> Puerto Plata, City Tour $50 y Fortaleza San Felipe, Horseback título, limpieza de guiones, UK English y clichés IA).

-- 1. Videos de galería: corregir "Port of Plata" -> "Puerto Plata"
UPDATE gallery_videos
SET title = REPLACE(title, 'Port of Plata', 'Puerto Plata')
WHERE title LIKE '%Port of Plata%';

-- 2. City Tour: alinear precio $50, corregir "40 us per persone" y eliminar contradicción de Fortaleza San Felipe
UPDATE tour_translations
SET
  seo_title = 'Puerto Plata Private City Tour | From $50',
  seo_description = 'Private half day Puerto Plata tour from Amber Cove, Taino Bay, or your hotel. Visit San Felipe Fortress, Umbrella Street, Central Park, and a rum tasting.'
WHERE locale = 'en'
  AND tour_id = (SELECT id FROM tours WHERE slug = 'puerto-plata-city-tour');

DELETE FROM tour_list_items
WHERE section = 'excluded'
  AND tour_id = (SELECT id FROM tours WHERE slug = 'puerto-plata-city-tour')
  AND (LOWER(label) LIKE '%fortress%' OR LOWER(label) LIKE '%fortaleza%');

UPDATE tour_translations
SET
  seo_title = 'City Tour Privado en Puerto Plata | Desde $50',
  seo_description = 'Recorrido privado de medio día en Puerto Plata desde Amber Cove, Taino Bay o tu hotel: Fortaleza San Felipe, Umbrella Street, Parque Central y ron.',
  description = REPLACE(description, 'Desde $40', 'Desde $50')
WHERE locale = 'es'
  AND tour_id = (SELECT id FROM tours WHERE slug = 'puerto-plata-city-tour');

-- 3. Horseback Riding: corregir título "Beach,countryside" y formato "[60 us]"
UPDATE tour_translations
SET
  title = 'Beach and Countryside Horseback Riding in Puerto Plata',
  seo_title = 'Beach Horseback Riding in Puerto Plata | From $60'
WHERE locale = 'en'
  AND tour_id = (SELECT id FROM tours WHERE slug = 'horseback-puerto-plata');

-- 4. Limpieza general en los 8 tours (cero guiones, US English y sin clichés IA)
UPDATE tour_translations
SET
  title = REPLACE(REPLACE(title, ' — ', ': '), ' – ', ' to '),
  summary = REPLACE(REPLACE(REPLACE(summary, ' — ', ', '), ' – ', ' to '), 'travellers', 'travelers'),
  description = REPLACE(
    REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(
              REPLACE(
                REPLACE(description, ' — ', ', '),
                ' – ', ' to '
              ),
              'travellers', 'travelers'
            ),
            'colourful', 'colorful'
          ),
          'jewellery', 'jewelry'
        ),
        'historic centre', 'historic center'
      ),
      'unforgettable', 'memorable'
    ),
    'Unforgettable', 'Memorable'
  )
WHERE locale = 'en';

UPDATE tour_translations
SET
  title = REPLACE(REPLACE(title, ' — ', ': '), ' – ', ' a '),
  summary = REPLACE(REPLACE(summary, ' — ', ', '), ' – ', ' a '),
  description = REPLACE(
    REPLACE(
      REPLACE(
        REPLACE(description, ' — ', ', '),
        ' – ', ' a '
      ),
      'inolvidable', 'auténtica'
    ),
    'Inolvidable', 'Auténtica'
  )
WHERE locale = 'es';

-- 5. Testimonios en inglés: corregir ortografía US English
UPDATE testimonials
SET text_en = REPLACE(text_en, 'historic centre', 'historic center')
WHERE text_en LIKE '%historic centre%';

-- 6. Artículos de blog: limpiar guiones en títulos y cuerpos
UPDATE article_translations
SET
  title = REPLACE(REPLACE(title, 'stress-free', 'Stress Free'), ' — ', ': '),
  body = REPLACE(REPLACE(REPLACE(body, ' — ', ', '), '16th-century', '16th century'), 'half-day', 'half day')
WHERE locale = 'en';
