-- Fase 5: correcciones de copy en BD D1 (Port of Plata -> Puerto Plata, nota en inglés de Moca/Jarabacoa, y 7 consejos completos en Damajagua).

UPDATE tour_translations
SET
  title = REPLACE(title, 'Port of Plata', 'Puerto Plata'),
  summary = REPLACE(summary, 'Port of Plata', 'Puerto Plata'),
  description = REPLACE(description, 'Port of Plata', 'Puerto Plata'),
  seo_title = REPLACE(seo_title, 'Port of Plata', 'Puerto Plata'),
  seo_description = REPLACE(seo_description, 'Port of Plata', 'Puerto Plata')
WHERE
  title LIKE '%Port of Plata%'
  OR summary LIKE '%Port of Plata%'
  OR description LIKE '%Port of Plata%'
  OR seo_title LIKE '%Port of Plata%'
  OR seo_description LIKE '%Port of Plata%';

UPDATE transfer_routes
SET approved_price_note_en = 'Range $140–160 (1–5 guests) · $160–180 (6–11 guests)'
WHERE origin_key = 'MOC';

UPDATE article_translations
SET
  excerpt = 'Zapatos de agua, nivel de agua, qué llevar y qué hacer en los saltos: 7 consejos prácticos antes de visitar las cascadas.',
  body = '1. Usa zapatos de agua cerrados y con buena suela: la roca del río es resbaladiza y caminarás tramos por sendero de tierra. Si no tienes, puedes alquilarlos en la entrada.

2. No necesitas ser nadador experto, pero sí sentirte cómodo en el agua: el casco y el chaleco salvavidas son obligatorios durante todo el recorrido y nuestros guías te acompañan en cada poza.

3. Elige la ruta según tu energía: la versión de 7 cascadas es la más equilibrada para la mayoría de visitantes y cruceristas; los saltos más altos siempre tienen escalera o rodeo.

4. Lleva lo mínimo contigo: todo se moja. Deja cartera, pasaporte y ropa seca en nuestra van cerrada o en los lockers del centro de visitantes.

5. Protege tu teléfono o cámara: si quieres grabar los saltos, lleva una funda impermeable con cordón al cuello o una cámara de acción bien sujeta.

6. Usa protector solar biodegradable y quítate relojes o cadenas: evitas perder accesorios en las pozas y ayudas a cuidar el agua del río.

7. Guarda apetito para después del descenso: al terminar el recorrido te espera un almuerzo típico dominicano incluido en tu excursión.',
  seo_description = '7 consejos prácticos para disfrutar las Cascadas de Damajagua: zapatos de agua, chaleco, rutas, qué llevar y almuerzo.'
WHERE locale = 'es'
  AND article_id = (SELECT id FROM articles WHERE slug = 'damajagua-consejos');

UPDATE article_translations
SET
  excerpt = 'Water shoes, route length, what to leave in the van, and how to handle jumps: 7 practical tips before visiting Damajagua.',
  body = '1. Wear closed-toe water shoes with solid grip: river rocks are slick and the hike up follows a dirt trail. Rentals are available at the entrance if you did not pack a pair.

2. You do not need to be a strong swimmer, just comfortable in the water: helmets and life vests are mandatory for the entire descent, and our guides stay with your group at every pool.

3. Pick the route that fits your pace: the 7-waterfall circuit is the most balanced option for most visitors and cruise passengers, and every high jump has stairs or a walk-around path.

4. Bring only essentials into the canyon: everything gets wet. Leave dry clothes, wallets, and passports locked in our private van or in the visitor center lockers.

5. Secure your phone or action camera: if you want video of the slides and jumps, use a waterproof pouch with a neck strap or a wrist-mounted camera.

6. Skip loose jewelry and wear reef-safe sunscreen: rings, watches, and chains come off easily in the currents, and biodegradable sunscreen helps keep the river clean.

7. Save room for lunch afterward: once you finish the descent and change into dry clothes, a traditional Dominican lunch is waiting for you before the ride back.',
  seo_description = '7 practical tips for enjoying the Damajagua Waterfalls: water shoes, safety gear, route options, lockers, and lunch.'
WHERE locale = 'en'
  AND article_id = (SELECT id FROM articles WHERE slug = 'damajagua-consejos');
