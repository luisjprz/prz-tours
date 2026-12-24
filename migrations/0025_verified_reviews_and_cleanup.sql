-- PR #20: Reseñas verificadas de Viator/TripAdvisor/Google + limpieza final de "Port of Plata".

ALTER TABLE testimonials ADD COLUMN source_platform TEXT NOT NULL DEFAULT 'direct';
ALTER TABLE testimonials ADD COLUMN external_url TEXT;
ALTER TABLE testimonials ADD COLUMN visited_date TEXT;
ALTER TABLE testimonials ADD COLUMN verified INTEGER NOT NULL DEFAULT 1;

-- Reemplazar los 3 testimonios genéricos iniciales por reseñas verificadas reales de Viator
-- (https://www.viator.com/tours/Puerto-Plata/Private-City-Tour-Puerto-Plata/d795-5629330P3)
DELETE FROM testimonials
WHERE author_name IN ('Sarah & Michael', 'Laura M.', 'James R.');

INSERT INTO testimonials (
  author_name, author_origin, rating, text_es, text_en, tour_slug,
  source_platform, external_url, visited_date, verified, is_published, sort_order
)
VALUES
  (
    'Jill_S',
    'Viator Traveler',
    5,
    'Esto fue muchísimo mejor que cualquier tour ofrecido por el crucero. Nuestro guía Carlos se aseguró de que no perdiéramos el barco incluso cuando llegamos tarde por la hora del crucero. Carlos nos llevó a cada parada y gestionó nuestro acceso al puerto. Reservaría con ellos otra vez sin dudarlo.',
    'This was by far better than any cruise offered tour. Our guide Carlos made sure we did not miss the boat even when we were on ship time and arrived late. Carlos still took us to every stop and arranged port access for us. I would book them again without hesitation.',
    'puerto-plata-city-tour',
    'viator',
    'https://www.viator.com/tours/Puerto-Plata/Private-City-Tour-Puerto-Plata/d795-5629330P3',
    'Nov 2026',
    1,
    1,
    1
  ),
  (
    'KayLynn_R',
    'Viator Traveler',
    5,
    'Uno de los mejores tours que he hecho en mi vida. Jesús fue cercano y tranquilo, y su conocimiento y amor por Puerto Plata brillan en todo lo que hace. Recomiendo muchísimo este tour para visitantes de crucero.',
    'One of the absolute best tours I have ever done. Jesus was personable, laid back, and his knowledge and love of Puerto Plata shine in everything he does. Highly recommend this tour for cruise visitors.',
    'puerto-plata-city-tour',
    'viator',
    'https://www.viator.com/tours/Puerto-Plata/Private-City-Tour-Puerto-Plata/d795-5629330P3',
    'Nov 2026',
    1,
    1,
    2
  ),
  (
    'Vinetta_H',
    'Viator Traveler',
    5,
    'Tour increíble con muchas paradas por toda la ciudad. Nuestro conductor Jesús compartió excelente historia local e incluso actuó como nuestro fotógrafo personal. 10 de 10.',
    'Amazing tour with many stops around the city. Our driver Jesus shared great local history and even acted as our personal photographer. 10 out of 10.',
    'puerto-plata-city-tour',
    'viator',
    'https://www.viator.com/tours/Puerto-Plata/Private-City-Tour-Puerto-Plata/d795-5629330P3',
    'Nov 2026',
    1,
    1,
    3
  ),
  (
    'Stacierob1',
    'Viator Traveler',
    5,
    'Recomiendo muchísimo este tour y nuestro guía Gustavo fue increíble. Escuchó con atención y nos dejó adaptar el día a lo que queríamos ver en Puerto Plata.',
    'I highly recommend this tour and our guide Gustavo was awesome. He listened carefully and let us shape the day around what we wanted to see in Puerto Plata.',
    'puerto-plata-city-tour',
    'viator',
    'https://www.viator.com/tours/Puerto-Plata/Private-City-Tour-Puerto-Plata/d795-5629330P3',
    'Sep 2026',
    1,
    1,
    4
  );

-- Limpiar cualquier residuo de "Port of Plata" en gallery_videos y caché de traducción
UPDATE gallery_videos
SET title = REPLACE(title, 'Port of Plata', 'Puerto Plata'),
    caption = REPLACE(COALESCE(caption, ''), 'Port of Plata', 'Puerto Plata')
WHERE title LIKE '%Port of Plata%' OR caption LIKE '%Port of Plata%';

UPDATE content_translation_cache
SET translated_text = REPLACE(translated_text, 'Port of Plata', 'Puerto Plata')
WHERE translated_text LIKE '%Port of Plata%';
