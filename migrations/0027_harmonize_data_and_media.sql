-- PR #22: Armonización de datos D1, portada de Dune Buggy, settings de contacto, testimonios verificados y blog 3x2.

-- 1. Dune Buggy: asegurar imagen de portada verificada del repo si falta en tour_images
DELETE FROM tour_images
WHERE tour_id = (SELECT id FROM tours WHERE slug = 'dune-buggy')
  AND trim(COALESCE(url, '')) = '';

INSERT INTO tour_images (tour_id, url, alt, sort_order)
SELECT id, '/img/buggy-hero.jpeg', 'Dune Buggy Excursion in Puerto Plata', 1
FROM tours
WHERE slug = 'dune-buggy'
  AND NOT EXISTS (
    SELECT 1 FROM tour_images WHERE tour_id = tours.id
  );

-- 2. Settings unificados con JSON-LD y /llms.txt
INSERT OR REPLACE INTO settings (key, value) VALUES ('email', 'asistencia@perez-tours.com');
INSERT OR REPLACE INTO settings (key, value) VALUES ('hours', 'Lun a Sáb · 7:00 AM a 8:00 PM');
INSERT OR REPLACE INTO settings (key, value) VALUES ('hours_es', 'Lun a Sáb · 7:00 AM a 8:00 PM');
INSERT OR REPLACE INTO settings (key, value) VALUES ('hours_en', 'Mon to Sat · 7:00 AM to 8:00 PM');

-- 3. Testimonios: despublicar el testimonio heredado con "organised" y raya larga "—"
UPDATE testimonials
SET is_published = 0
WHERE author_name LIKE 'Ana & Carlos%'
   OR text_en LIKE '%organised%'
   OR text_en LIKE '%—%';

-- 4. Blog D1: unificar precio de Damajagua ($55), quitar doble "· Perez Tours" en seo_title, quitar guion "perfect-day" y despublicar damajagua-consejos
UPDATE article_translations
SET body = REPLACE(body, '$60', '$55'),
    tldr = REPLACE(tldr, '$60', '$55'),
    faq_json = REPLACE(faq_json, '$60', '$55')
WHERE body LIKE '%$60%' OR tldr LIKE '%$60%' OR faq_json LIKE '%$60%';

UPDATE article_translations
SET seo_title = REPLACE(seo_title, ' · Perez Tours', '')
WHERE seo_title LIKE '%· Perez Tours%';

UPDATE article_translations
SET title = REPLACE(title, 'perfect-day', 'perfect day'),
    excerpt = REPLACE(excerpt, 'perfect-day', 'perfect day'),
    body = REPLACE(body, 'perfect-day', 'perfect day'),
    seo_title = REPLACE(COALESCE(seo_title, ''), 'perfect-day', 'perfect day')
WHERE article_id = (SELECT id FROM articles WHERE slug = 'que-hacer-puerto-plata');

UPDATE articles
SET is_published = 0
WHERE slug = 'damajagua-consejos';
