-- PR #21: SEO & GEO Blog Hub + 5 guías pilar bilingües (EN + ES), cero guiones y datos reales verificados.

ALTER TABLE articles ADD COLUMN category TEXT NOT NULL DEFAULT 'guides';
ALTER TABLE articles ADD COLUMN reading_minutes INTEGER NOT NULL DEFAULT 5;
ALTER TABLE articles ADD COLUMN author_name TEXT NOT NULL DEFAULT 'Perez Tours Team';
ALTER TABLE articles ADD COLUMN related_tour_slugs TEXT NOT NULL DEFAULT '[]';

ALTER TABLE article_translations ADD COLUMN tldr TEXT NOT NULL DEFAULT '';
ALTER TABLE article_translations ADD COLUMN faq_json TEXT NOT NULL DEFAULT '[]';

UPDATE articles
SET category = 'guides',
    reading_minutes = 5,
    related_tour_slugs = '["puerto-plata-city-tour","damajagua-waterfalls","paradise-island"]'
WHERE slug = 'que-hacer-puerto-plata';

UPDATE articles
SET category = 'attractions',
    reading_minutes = 5,
    related_tour_slugs = '["damajagua-waterfalls","atv-adventure"]'
WHERE slug = 'damajagua-consejos';

-- 1. Amber Cove vs Taino Bay Cruise Port Guide
INSERT OR IGNORE INTO articles (slug, cover_url, category, reading_minutes, author_name, related_tour_slugs, is_published, sort_order)
VALUES (
  'amber-cove-vs-taino-bay-cruise-port-guide',
  '/img/hero/hero-1.jpg',
  'cruise-ports',
  6,
  'Perez Tours Team',
  '["puerto-plata-city-tour","damajagua-waterfalls"]',
  1,
  1
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'amber-cove-vs-taino-bay-cruise-port-guide'),
  'en',
  'Amber Cove vs Taino Bay Cruise Port Guide for Puerto Plata',
  'Know which cruise lines dock at Amber Cove or Taino Bay, where independent tour guides meet passengers, how ship time works, and how to return to port on schedule.',
  'Amber Cove serves Carnival Corporation ships (Carnival, Holland America, Princess) 15 minutes west of downtown Puerto Plata, while Taino Bay serves Royal Caribbean, Norwegian, MSC, Virgin Voyages, and Celebrity right beside the historic center. Local Dominican time is Atlantic Standard Time (UTC minus 4) all year, and private tours coordinate pickup around your exact ship gangway time with a back to ship guarantee.',
  '## Which Cruise Lines Dock at Each Port

Puerto Plata operates two modern cruise terminals on the north coast of the Dominican Republic. Knowing your exact terminal before you book an excursion saves walking time and prevents confusion at the pickup gate.

| Port Feature | Amber Cove | Taino Bay |
| --- | --- | --- |
| Primary Cruise Lines | Carnival, Holland America, Princess, Costa | Royal Caribbean, Norwegian, MSC, Virgin Voyages, Celebrity |
| Location | Maimon Bay, 15 minutes west of downtown | Puerto Plata Bay, 5 minutes from Central Park |
| Independent Pickup Walk | 8 to 12 minutes to main highway gate | 5 to 8 minutes to port security exit |
| City Tour Drive Time | 15 minutes to historic center | 5 minutes to historic center |
| Damajagua Drive Time | 25 to 30 minutes | 35 to 40 minutes |

## Where Independent Tour Drivers Meet Cruise Guests

Both ports restrict non port vehicles from driving directly up to the gangway. This is normal port security across the Dominican Republic and applies to every licensed independent operator.

At Amber Cove, walk past the duty free shops, pool area, and taxi stand toward the main entrance gate along the highway. Your private driver waits right outside the pedestrian gate holding a clear sign with your name. You can also take a short port shuttle or golf cart ride toward the outer gate if anyone in your group prefers not to walk.

At Taino Bay, exit the pier plaza through the welcome village and follow the pedestrian walkway out to the main street gate beside the port entrance. Because Taino Bay sits right next to downtown Puerto Plata and Fortaleza San Felipe, independent pickup is fast and puts you minutes away from Umbrella Street, Paseo de Dona Blanca, and Macorix House of Rum.

## Ship Time vs Local Dominican Time

The Dominican Republic stays on Atlantic Standard Time (AST, UTC minus 4) all year and never observes Daylight Saving Time. During winter months, Eastern Standard Time is one hour behind Puerto Plata. During summer months, Eastern Daylight Time matches Puerto Plata.

Your cruise ship may stay on home port time instead of switching to local island time. Always confirm whether your itinerary lists ship time or local time, and keep your phone on airplane mode or verify the ship clock before stepping off the gangway. Private drivers from Perez Tours track your ship arrival live and adjust your pickup window automatically so late gangway clearance never costs you your excursion.

## Timing Your Return Before All Aboard

Cruise lines normally set All Aboard 30 to 60 minutes before scheduled sail away. A well planned private excursion targets returning to the port gate at least 60 to 90 minutes before All Aboard.

* Allow 3 to 4 hours for a Private City Tour ($50 per person direct) with stops at Umbrella Street, Paseo de Dona Blanca, Central Park, Macorix House of Rum, and a chocolate factory.
* Allow 4 to 5 hours for Damajagua Waterfalls ($60 per person) including safety gear, river hike, and return drive.
* Keep WhatsApp active using port WiFi or roaming if your ship changes its departure window so your driver can adjust pickup immediately.',
  '[{"q":"Which cruise ships dock at Amber Cove vs Taino Bay?","a":"Carnival, Holland America, Princess, and Costa use Amber Cove. Royal Caribbean, Norwegian, MSC, Virgin Voyages, and Celebrity dock at Taino Bay."},{"q":"How far are Amber Cove and Taino Bay from downtown Puerto Plata?","a":"Taino Bay is about 5 minutes from the historic center, while Amber Cove is about 15 minutes west in Maimon Bay."},{"q":"What happens if my ship arrives late or skips Puerto Plata?","a":"Perez Tours tracks ship arrivals live to adjust pickup times and provides a 100% refund if your cruise ship skips port."}]',
  'Amber Cove vs Taino Bay Cruise Port Guide · Perez Tours',
  'Compare Amber Cove and Taino Bay in Puerto Plata: cruise lines, independent pickup gates, ship time vs local time, and drive times.'
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'amber-cove-vs-taino-bay-cruise-port-guide'),
  'es',
  'Guía de cruceros: Amber Cove vs Taino Bay en Puerto Plata',
  'Descubre qué navieras atracan en Amber Cove o Taino Bay, dónde esperan los guías independientes, cómo funciona la hora del barco y los tiempos reales de regreso.',
  'Amber Cove recibe barcos de Carnival Corporation (Carnival, Holland America, Princess) a 15 minutos del centro de Puerto Plata, mientras que Taino Bay recibe a Royal Caribbean, Norwegian, MSC, Virgin Voyages y Celebrity junto al casco histórico. República Dominicana mantiene hora estándar del Atlántico (UTC menos 4) todo el año y nuestros tours privados ajustan la recogida al horario real de tu crucero.',
  '## Qué navieras atracan en cada terminal

Puerto Plata cuenta con dos terminales de cruceros en la costa norte de República Dominicana. Saber exactamente en cuál atraca tu barco agiliza el encuentro con tu conductor y optimiza tu tiempo en tierra.

| Característica | Amber Cove | Taino Bay |
| --- | --- | --- |
| Navieras principales | Carnival, Holland America, Princess, Costa | Royal Caribbean, Norwegian, MSC, Virgin Voyages, Celebrity |
| Ubicación | Bahía de Maimón, a 15 min del centro | Bahía de Puerto Plata, a 5 min del Parque Central |
| Caminata a puerta de recogida | 8 a 12 minutos hasta el portón exterior | 5 a 8 minutos hasta la salida peatonal |
| Tiempo al City Tour | 15 minutos al centro histórico | 5 minutos al centro histórico |
| Tiempo a Damajagua | 25 a 30 minutos | 35 a 40 minutos |

## Dónde te espera tu guía independiente

En ambas terminales, por normativa portuaria, los vehículos privados externos esperan en el portón exterior peatonal. En Amber Cove cruzas la zona comercial y la piscina hasta la salida principal junto a la carretera; en Taino Bay caminas por la plaza de bienvenida hacia la calle principal frente al puerto. Tu guía de Perez Tours te espera con un cartel visible con tu nombre.

## Hora del barco frente a la hora local

República Dominicana usa hora del Atlántico (AST) durante todo el año sin cambio de horario. En invierno hay una hora de diferencia respecto al este de Estados Unidos, y en verano coinciden. Confirmar si tu barco mantiene su hora de origen evita contratiempos. Monitoreamos la llegada real de tu crucero y garantizamos el regreso al portón con margen amplio antes del zarpe.

* Reserva de 3 a 4 horas para el City Tour privado ($50 por persona directo).
* Reserva de 4 a 5 horas para las Cascadas de Damajagua ($60 por persona).
* Si tu crucero no atraca en puerto, aplicamos reembolso del 100%.',
  '[{"q":"¿Qué cruceros llegan a Amber Cove y cuáles a Taino Bay?","a":"Carnival, Holland America, Princess y Costa atracan en Amber Cove. Royal Caribbean, Norwegian, MSC, Virgin Voyages y Celebrity llegan a Taino Bay."},{"q":"¿Dónde recoge el transporte privado en cada puerto?","a":"En la puerta peatonal exterior de cada terminal, con tu guía esperando con un cartel con tu nombre."},{"q":"¿Qué pasa si el barco cambia de horario o salta el puerto?","a":"Ajustamos la recogida a la hora real de desembarque y devolvemos el 100% si el crucero cancela la escala."}]',
  'Amber Cove vs Taino Bay: Guía de Puertos · Perez Tours',
  'Compara Amber Cove y Taino Bay en Puerto Plata: navieras, puertas de recogida, hora del barco vs local y tiempos reales de regreso.'
);

-- 2. Puerto Plata Cable Car Status and Alternatives
INSERT OR IGNORE INTO articles (slug, cover_url, category, reading_minutes, author_name, related_tour_slugs, is_published, sort_order)
VALUES (
  'puerto-plata-cable-car-status-and-alternatives',
  '/img/gallery-1.jpeg',
  'attractions',
  5,
  'Perez Tours Team',
  '["puerto-plata-city-tour","monkey-jungle-puertoplata"]',
  1,
  2
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'puerto-plata-cable-car-status-and-alternatives'),
  'en',
  'Puerto Plata Cable Car Status and Best Alternatives',
  'Honest update on the Puerto Plata Cable Car renovation closure plus the top local alternatives including Fortaleza San Felipe, Mount Isabel views, and historic downtown.',
  'The Puerto Plata Cable Car (Teleferico) to Mount Isabel de Torres is temporarily closed for renovation and modernization. Visitors can still enjoy scenic mountain viewpoints by road, explore Fortaleza San Felipe (open Tuesday through Sunday, closed Mondays), tour Macorix House of Rum, walk Umbrella Street and Paseo de Dona Blanca, and visit the Amber Museum on a private City Tour.',
  '## Current Status of the Puerto Plata Cable Car

Many travelers search for the Puerto Plata Teleferico expecting to ride the aerial tramway up Mount Isabel de Torres. As of this season, the cable car remains temporarily closed while authorities carry out structural renovation and modernization work.

Booking with an honest local operator matters because outdated online listings still advertise cable car rides as operating normally. With Perez Tours, we plan your itinerary around attractions that are open and rewarding on the exact day you visit.

## Top Alternatives Open Right Now

| Attraction | Highlights | Schedule Note | Drive from Cruise Ports |
| --- | --- | --- | --- |
| Fortaleza San Felipe | 16th century coastal stone fort and bay views | Closed on Mondays | 5 to 15 minutes |
| Umbrella Street and Pink Alley | Historic Victorian streets, cafes, local shops | Open daily | 5 to 15 minutes |
| Macorix House of Rum | Guided tasting of local aged rums | Open daily | 5 to 15 minutes |
| Local Chocolate Factory | Cacao bean to bar tasting and artisan shop | Open daily | 10 to 15 minutes |
| Mount Isabel Scenic Road | Panoramic overlooks over Puerto Plata Bay | Weather dependent | 20 to 25 minutes |
| Monkey Jungle | Squirrel monkey habitat and ziplines in El Choco | Open daily | 35 to 45 minutes |

## Planning Around Fortaleza San Felipe Hours

Fortaleza San Felipe sits at the edge of the Malecon overlooking the Atlantic Ocean and Taino Bay. Keep in mind that the fort museum interior is closed on Mondays. When your cruise ship docks on a Monday, our guides focus on the exterior coastal promenade, Central Park, San Felipe Cathedral, the Amber Museum area, Umbrella Street, and local rum and chocolate stops so you never waste time arriving at a closed gate.

## Why a Private City Tour Works Best

Our Private Puerto Plata City Tour ($50 per person direct) runs in a private air conditioned van exclusively for your group. Because we do not follow a rigid big bus script, you decide how long to spend taking photos on Pink Alley, browsing local larimar and amber shops, or sampling fresh Dominican coffee and cacao before returning comfortably to your ship or resort.',
  '[{"q":"Is the Puerto Plata Cable Car open right now?","a":"No, the Teleferico de Puerto Plata is temporarily closed for renovation and modernization."},{"q":"What days is Fortaleza San Felipe closed?","a":"Fortaleza San Felipe is closed on Mondays and open Tuesday through Sunday."},{"q":"Can we still see panoramic views of Puerto Plata without the cable car?","a":"Yes, scenic mountain road overlooks and the coastal fortress promenade offer wide views of the city and harbor."}]',
  'Puerto Plata Cable Car Status & Alternatives · Perez Tours',
  'Current update on the Puerto Plata Cable Car closure plus the best open alternatives: Fortaleza San Felipe, Umbrella Street, Rum tasting, and Monkey Jungle.'
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'puerto-plata-cable-car-status-and-alternatives'),
  'es',
  'Estado del Teleférico de Puerto Plata y mejores alternativas',
  'Información honesta sobre el cierre temporal del Teleférico de Puerto Plata por renovación y las mejores paradas abiertas hoy en la ciudad.',
  'El Teleférico de Puerto Plata hacia la Loma Isabel de Torres permanece cerrado temporalmente por trabajos de renovación. Como alternativas abiertas, puedes recorrer Fortaleza San Felipe (cerrada los lunes), la Calle de las Sombrillas, el Paseo de Doña Blanca, la Casa del Ron Macorix, fábrica de chocolate artesanal y miradores panorámicos en un City Tour privado.',
  '## Situación actual del Teleférico de Puerto Plata

Muchos viajeros buscan subir al Teleférico de Puerto Plata, pero la cabina aérea se encuentra temporalmente cerrada por renovación integral. En Perez Tours trabajamos con transparencia total y ajustamos el itinerario a los atractivos abiertos el día de tu visita.

## Mejores alternativas abiertas hoy

| Atractivo | Qué ofrece | Nota de horario | Distancia desde puertos |
| --- | --- | --- | --- |
| Fortaleza San Felipe | Fuerte histórico frente al Atlántico | Cerrada los lunes | 5 a 15 minutos |
| Calle de las Sombrillas y Callejón Rosado | Calles victorianas, cafés y artesanía | Abierto todos los días | 5 a 15 minutos |
| Casa del Ron Macorix | Degustación guiada de rones dominicanos | Abierto todos los días | 5 a 15 minutos |
| Fábrica de chocolate artesanal | Proceso del cacao y degustación | Abierto todos los días | 10 a 15 minutos |
| Monkey Jungle | Hábitat de monos ardilla y tirolesa | Abierto todos los días | 35 a 45 minutos |

## Horario clave en Fortaleza San Felipe

Ten presente que Fortaleza San Felipe cierra los lunes. Si tu barco o excursión coincide con lunes, nuestro City Tour privado ($50 por persona directo) prioriza el Malecón, el Parque Central, la Catedral, las calles históricas y las paradas de ron y cacao sin pérdidas de tiempo.',
  '[{"q":"¿Está abierto el Teleférico de Puerto Plata?","a":"No, permanece cerrado temporalmente por trabajos de renovación y modernización."},{"q":"¿Qué día cierra Fortaleza San Felipe?","a":"Fortaleza San Felipe cierra los lunes y abre de martes a domingo."},{"q":"¿Cuál es la mejor excursión urbana alternativa?","a":"Nuestro City Tour privado en vehículo con aire acondicionado desde $50 por persona reservando directo."}]',
  'Estado del Teleférico de Puerto Plata · Perez Tours',
  'Actualización real sobre el cierre del Teleférico de Puerto Plata y las mejores alternativas abiertas: Fortaleza San Felipe, calles históricas y ron.'
);

-- 3. Damajagua Waterfalls Practical Guide
INSERT OR IGNORE INTO articles (slug, cover_url, category, reading_minutes, author_name, related_tour_slugs, is_published, sort_order)
VALUES (
  'damajagua-waterfalls-practical-guide',
  '/img/waterfall-hero.png',
  'attractions',
  6,
  'Perez Tours Team',
  '["damajagua-waterfalls","atv-adventure"]',
  1,
  3
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'damajagua-waterfalls-practical-guide'),
  'en',
  'Damajagua Waterfalls Practical Guide: Shoes, Ages & Cruise Timing',
  'Everything you need to know before visiting the 27 Charcos of Damajagua: why most visitors do the 7 waterfalls route, required closed toe shoes, age rules, and van safety.',
  'Most cruise and hotel guests complete the 7 waterfalls route at Damajagua, which takes around 2.5 hours including the uphill rainforest trail and river descent. Helmets and life vests are included, minimum age is 4 years old, and closed toe water shoes or sneakers are mandatory. Our private Damajagua tour ($60 per person direct) runs 25 to 30 minutes from Amber Cove and lets you leave dry bags safely inside your locked private van.',
  '## How the 7 Waterfalls Route Works

Located in the hills south of Imbert, the 27 Charcos of Damajagua are a series of natural limestone pools, slides, and cascades carved into tropical forest. While the full 27 cascades require a much longer endurance trek, the classic 7 waterfalls route delivers the best slides, optional jumps, and crystal clear pools comfortably within a half day.

| Practical Detail | Verified Requirement |
| --- | --- |
| Drive Time from Amber Cove | 25 to 30 minutes |
| Drive Time from Taino Bay | 35 to 40 minutes |
| Trail Hike Up | 30 to 40 minutes uphill through shaded forest |
| Minimum Age | 4 years old (children must wear a fitted life vest) |
| Safety Gear Included | Certified helmet and life vest provided at park base |
| Mandatory Footwear | Closed toe water shoes or secure athletic sneakers |
| Direct Price (Perez Tours) | $60 per person with private transportation |

## Mandatory Footwear and What to Pack

Park rangers strictly prohibit flip flops, open sandals, or barefoot hiking on the wet limestone trails. Wear closed toe water shoes with good grip or an older pair of sneakers you do not mind getting soaked.

* Wear your swimsuit underneath quick dry shorts and a light shirt.
* Bring a towel and a full change of dry clothes for the ride back.
* Use a waterproof phone pouch with a wrist strap if you want photos on the river.
* Leave backpacks, extra shoes, passports, and dry towels locked inside your private Perez Tours van with your driver instead of renting small lockers at the entrance.

## Do You Have to Jump?

No jump is mandatory. Every drop along the 7 waterfalls route has either a natural rock water slide, a gentle ladder, or a side path around the cascade. Certified local river guides walk beside your group in the water and point out exact footing at every pool.

## Cruise Port Timing Tips

Book an early morning departure as soon as your ship clears gangway. Arriving ahead of the large cruise buses means shorter waits at the safety gear station and quieter pools on the trail. Your private driver returns you directly to the Amber Cove or Taino Bay port gate with ample time before All Aboard.',
  '[{"q":"How long is the Damajagua Waterfalls excursion from Amber Cove?","a":"The drive is 25 to 30 minutes each way, and the 7 waterfalls hike and river descent takes about 2 to 2.5 hours, fitting easily into a 4 to 5 hour cruise window."},{"q":"What shoes are required for Damajagua Waterfalls?","a":"Closed toe water shoes or secure sneakers are mandatory. Flip flops and open sandals are not allowed."},{"q":"Are jumps mandatory at Damajagua?","a":"No, every cascade offers a natural slide or walking bypass guided by certified local river staff."}]',
  'Damajagua Waterfalls Practical Guide · Perez Tours',
  'Practical guide to Damajagua Waterfalls in Puerto Plata: 7 waterfalls route, required closed toe shoes, age rules, and Amber Cove cruise timing.'
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'damajagua-waterfalls-practical-guide'),
  'es',
  'Guía práctica de las Cascadas de Damajagua: calzado y horarios',
  'Todo lo que debes saber antes de ir a los 27 Charcos de Damajagua: ruta de 7 cascadas, calzado cerrado obligatorio, edad mínima y tiempos para cruceristas.',
  'La ruta recomendada para cruceros y hoteles es el recorrido de 7 cascadas, con 30 a 40 minutos de caminata y descenso guiado por toboganes y pozas naturales. El casco y chaleco están incluidos, la edad mínima es 4 años y el calzado cerrado acuático o deportivo es obligatorio. Nuestro tour privado cuesta $60 por persona reservando directo y permite dejar tus pertenencias seguras dentro de tu van privada.',
  '## Cómo funciona la ruta de las 7 cascadas

Los 27 Charcos de Damajagua combinan sendero en bosque tropical con pozas de agua fresca, toboganes de roca natural y saltos opcionales. La ruta clásica de 7 cascadas concentra la mejor parte del río en un formato cómodo de medio día.

| Detalle práctico | Requisito verificado |
| --- | --- |
| Distancia desde Amber Cove | 25 a 30 minutos |
| Distancia desde Taino Bay | 35 a 40 minutos |
| Edad mínima | 4 años (con chaleco salvavidas ajustado) |
| Equipo incluido | Casco y chaleco salvavidas en la base del parque |
| Calzado obligatorio | Zapatos de agua cerrados o tenis deportivos |
| Precio directo Perez Tours | $60 por persona con transporte privado |

## Qué llevar y qué dejar en el vehículo

Los guardaparques no permiten chanclas ni sandalias abiertas. Trae traje de baño puesto, toalla y muda de ropa seca. Con Perez Tours no necesitas alquilar casilleros: puedes dejar tu mochila y ropa seca seguras bajo llave dentro de la van privada mientras nuestro conductor te espera en la base.',
  '[{"q":"¿Es obligatorio saltar en Damajagua?","a":"No, todas las cascadas tienen tobogán natural o paso lateral guiado por personal certificado del parque."},{"q":"¿Qué calzado se necesita en las cascadas?","a":"Calzado acuático cerrado o tenis con buen agarre; las sandalias abiertas están prohibidas por seguridad."},{"q":"¿A qué distancia están de Amber Cove?","a":"A solo 25 o 30 minutos por carretera en vehículo privado."}]',
  'Guía Práctica Cascadas de Damajagua · Perez Tours',
  'Guía completa para visitar las Cascadas de Damajagua en Puerto Plata: calzado obligatorio, edad mínima, toboganes y tiempos desde Amber Cove.'
);

-- 4. Private Tour vs Cruise Ship Excursion
INSERT OR IGNORE INTO articles (slug, cover_url, category, reading_minutes, author_name, related_tour_slugs, is_published, sort_order)
VALUES (
  'private-tour-vs-cruise-ship-excursion-puerto-plata',
  '/img/hero/hero-2.jpg',
  'planning',
  6,
  'Perez Tours Team',
  '["puerto-plata-city-tour","damajagua-waterfalls","sosua-snorkeling"]',
  1,
  4
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'private-tour-vs-cruise-ship-excursion-puerto-plata'),
  'en',
  'Private Local Tour vs Cruise Ship Excursion in Puerto Plata',
  'Compare price, vehicle privacy, schedule flexibility, and port return guarantees between booking a direct private tour with Perez Tours and buying onboard a cruise ship.',
  'Booking directly with Perez Tours & Transfers gives your group a private air conditioned van, custom stop pacing, and lower pricing ($50 per person for the Private City Tour) compared to crowded 40 passenger cruise buses. Every booking includes our back to ship on time guarantee, 100% refund if your ship skips port, and free cancellation up to 24 hours in advance.',
  '## Side by Side Comparison for Puerto Plata Cruisers

Cruise ship shore excursions offer convenience inside the terminal, yet they rely on large coach buses, fixed group schedules, and higher per guest markups. Direct local operators like Perez Tours & Transfers hold a 5.0 rating across 106 verified Viator reviews and specialize in private port pickups from Amber Cove and Taino Bay.

| Comparison Factor | Perez Tours Private Direct | Typical Cruise Ship Bus Excursion |
| --- | --- | --- |
| Vehicle | Private air conditioned van for your group only | Shared 30 to 50 seat coach bus |
| City Tour Starting Price | $50 per person direct | Higher onboard retail pricing |
| Pace and Stops | Adjustable around your family or group | Fixed strict whistle schedule |
| Waiting in Lines | Skip bus loading delays at every stop | Wait for 40+ guests to board and exit |
| Port Skip Refund | 100% refund if your ship skips Puerto Plata | Ship credit or refund |
| Return Guarantee | Back to ship on time guarantee | Ship waits for ship tours |

## How Port Return Safety Works in Practice

The biggest concern cruise travelers share is making it back to the ship before All Aboard. In Puerto Plata, top attractions sit close to both cruise terminals: downtown is 5 to 15 minutes away, and Damajagua Waterfalls is 25 to 40 minutes away.

When you book privately, you are never delayed waiting for 40 strangers in a gift shop. Our drivers monitor ship schedules, stay in direct WhatsApp contact, and build a 60 to 90 minute buffer before your ship All Aboard time.

## Direct Booking Advantages Over Marketplaces

Even when travelers find us on Viator or TripAdvisor, booking directly on perez-tours.com saves $5 per person on core tours and lets you pay either online with PayPal and card or in cash on pickup day. You can also combine activities, such as adding a beach stop or local lunch, without paying middleman fees.',
  '[{"q":"Is it safe to book an independent tour in Puerto Plata instead of through the cruise ship?","a":"Yes. Attractions are 5 to 40 minutes from Amber Cove and Taino Bay, and Perez Tours provides a private vehicle, live ship tracking, and a back to ship on time guarantee."},{"q":"What if my cruise ship skips Puerto Plata due to weather?","a":"You receive a 100% refund with no penalty."},{"q":"How much do I save booking direct on perez-tours.com?","a":"Booking direct saves $5 per person compared to third party marketplaces and includes free cancellation up to 24 hours before pickup."}]',
  'Private Tour vs Cruise Ship Excursion · Perez Tours',
  'Compare private local tours vs cruise ship bus excursions in Puerto Plata: pricing from $50, private vans, port skip refunds, and return guarantees.'
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'private-tour-vs-cruise-ship-excursion-puerto-plata'),
  'es',
  'Tour privado local vs excursión del crucero en Puerto Plata',
  'Compara precios, privacidad del vehículo, flexibilidad de paradas y garantía de regreso al barco frente a los autobuses masivos vendidos a bordo.',
  'Reservar directo con Perez Tours & Transfers te da una van privada con aire acondicionado solo para tu grupo, ritmo flexible y mejor precio ($50 por persona en el City Tour privado) frente a los autobuses compartidos de 40 pasajeros del crucero. Incluye garantía de regreso puntual al barco, reembolso del 100% si el crucero salta puerto y cancelación gratis hasta 24 horas antes.',
  '## Comparativa directa para cruceristas

| Factor | Perez Tours Privado Directo | Excursión de autobús del crucero |
| --- | --- | --- |
| Vehículo | Van privada con aire solo para tu grupo | Autobús compartido de 30 a 50 personas |
| Precio City Tour | $50 por persona directo | Tarifa minorista superior a bordo |
| Ritmo y paradas | Flexible según tus intereses | Horario rígido de grupo grande |
| Si el barco no atraca | Reembolso del 100% garantizado | Crédito o reembolso |
| Regreso al puerto | Garantía puntual de regreso al barco | El barco espera a su autobús |

## Por qué volver a tiempo es sencillo en Puerto Plata

Tanto Amber Cove como Taino Bay están a pocos minutos de los puntos principales: el centro queda a 5 o 15 minutos y Damajagua a 25 o 40 minutos. Al viajar en vehículo privado sin esperar a decenas de pasajeros en cada parada, controlamos el reloj con 60 a 90 minutos de margen antes del All Aboard.',
  '[{"q":"¿Es seguro reservar un tour privado fuera del crucero en Puerto Plata?","a":"Sí. Las distancias son cortas (5 a 40 minutos) y garantizamos el regreso puntual antes de la hora de embarque."},{"q":"¿Qué pasa si mi barco cancela la parada en Puerto Plata?","a":"Recibes reembolso del 100% sin penalización."},{"q":"¿Qué ventajas tiene reservar directo en perez-tours.com?","a":"Ahorras $5 por persona frente a plataformas externas y puedes cancelar gratis hasta 24 horas antes."}]',
  'Tour Privado vs Excursión del Crucero · Perez Tours',
  'Compara tours privados locales frente a excursiones del crucero en Puerto Plata: van privada desde $50, flexibilidad y garantía de regreso.'
);

-- 5. Puerto Plata Airport Transfers Guide
INSERT OR IGNORE INTO articles (slug, cover_url, category, reading_minutes, author_name, related_tour_slugs, is_published, sort_order)
VALUES (
  'puerto-plata-airport-transfers-guide',
  '/img/gallery-2.jpeg',
  'transfers',
  5,
  'Perez Tours Team',
  '["puerto-plata-city-tour","paradise-island"]',
  1,
  5
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'puerto-plata-airport-transfers-guide'),
  'en',
  'Puerto Plata Airport Transfers Guide: POP, STI, SDQ, PUJ & AZS Rates',
  'Transparent private airport transfer rates to Puerto Plata, Playa Dorada, and Cofresi from POP, Santiago (STI), Santo Domingo (SDQ), Punta Cana (PUJ), and Samana (AZS).',
  'Private airport transfers to Puerto Plata resorts start at $35 per vehicle (1 to 5 guests) from Gregorio Luperon International Airport (POP) to Playa Dorada, or $50 to Cofresi. Transfers from Santiago (STI) are $100, Samana (AZS) $215, Santo Domingo (SDQ) $210, and Punta Cana (PUJ) $400 for 1 to 5 guests, with flight tracking and direct terminal pickup included.',
  '## Verified Private Airport Transfer Rates

All Perez Tours & Transfers airport pickups run as private, direct rides in air conditioned vans. Rates below are per vehicle, not per person, with zero shared hotel stops.

| Origin Airport | Destination Area | 1 to 5 Guests | 6 to 11 Guests | Typical Drive Time |
| --- | --- | --- | --- | --- |
| Puerto Plata (POP) | Playa Dorada, Iberostar, Marien | $35 | $50 | 20 to 25 minutes |
| Puerto Plata (POP) | Cofresi, Lifestyle, Senator, Playa Bachata | $50 | $70 | 30 to 40 minutes |
| Santiago (STI) | Playa Dorada, Cofresi, Senator, Lifestyle | $100 | $130 | 75 to 90 minutes |
| Santo Domingo (SDQ) | Puerto Plata, Playa Dorada, Playa Bachata | $210 | $250 | 3.5 to 4 hours |
| Samana (AZS) | Puerto Plata | $215 | $240 | 3 to 3.5 hours |
| Punta Cana (PUJ) | Puerto Plata | $400 | $500 | 5.5 to 6 hours |

## Which Airport Should You Fly Into for Puerto Plata?

Gregorio Luperon International Airport (POP) is by far the closest option, putting you at Playa Dorada resorts in roughly 20 minutes or Cofresi in 35 minutes. Cibao International Airport in Santiago (STI) is the second best choice for north coast travelers, offering frequent flights and a scenic mountain highway transfer into Puerto Plata in about 75 to 90 minutes.

## How Terminal Pickup and Flight Delays Work

* Share your airline and flight number when booking so our dispatch team tracks your arrival live.
* If your flight arrives early or is delayed, your private driver adjusts automatically at no extra charge.
* After clearing customs and baggage claim, walk out to the arrivals greeting zone where your driver waits with a sign displaying your name.
* Need groceries, water, or a quick local stop on a longer drive from STI or SDQ? Let your driver know and we accommodate reasonable stops along the route.',
  '[{"q":"How much is a private transfer from POP airport to Playa Dorada or Cofresi?","a":"A private van for 1 to 5 guests is $35 to Playa Dorada, Iberostar, or Marien, and $50 to Cofresi, Lifestyle, Senator, or Playa Bachata."},{"q":"Do you track delayed flights?","a":"Yes. Share your flight number and our drivers track arrivals live so delayed flights never lose their pickup."},{"q":"Are the transfer prices per person or per vehicle?","a":"All airport transfer rates are per private vehicle for your group (1 to 5 guests or 6 to 11 guests)."}]',
  'Puerto Plata Airport Transfers Guide · Perez Tours',
  'Private airport transfer rates to Puerto Plata from POP ($35), STI ($100), SDQ ($210), AZS ($215), and PUJ ($400) with flight tracking included.'
);

INSERT OR REPLACE INTO article_translations (article_id, locale, title, excerpt, tldr, body, faq_json, seo_title, seo_description)
VALUES (
  (SELECT id FROM articles WHERE slug = 'puerto-plata-airport-transfers-guide'),
  'es',
  'Guía de traslados de aeropuerto a Puerto Plata: POP, STI, SDQ, PUJ y AZS',
  'Tarifas transparentes por vehículo privado desde los aeropuertos POP, Santiago (STI), Santo Domingo (SDQ), Samaná (AZS) y Punta Cana (PUJ) hasta tu hotel en Puerto Plata.',
  'Los traslados privados desde el Aeropuerto de Puerto Plata (POP) cuestan $35 por vehículo (1 a 5 personas) hasta Playa Dorada y $50 hasta Cofresí. Desde Santiago (STI) cuestan $100, desde Santo Domingo (SDQ) $210, desde Samaná (AZS) $215 y desde Punta Cana (PUJ) $400 por vehículo privado con seguimiento de vuelo.',
  '## Tarifas verificadas por vehículo privado

| Aeropuerto de origen | Zona de destino | 1 a 5 personas | 6 a 11 personas | Duración aproximada |
| --- | --- | --- | --- | --- |
| Puerto Plata (POP) | Playa Dorada, Iberostar, Marien | $35 | $50 | 20 a 25 minutos |
| Puerto Plata (POP) | Cofresí, Lifestyle, Senator, Playa Bachata | $50 | $70 | 30 a 40 minutos |
| Santiago (STI) | Playa Dorada, Cofresí, Senator, Lifestyle | $100 | $130 | 75 a 90 minutos |
| Santo Domingo (SDQ) | Puerto Plata, Playa Dorada, Playa Bachata | $210 | $250 | 3.5 a 4 horas |
| Samaná (AZS) | Puerto Plata | $215 | $240 | 3 a 3.5 horas |
| Punta Cana (PUJ) | Puerto Plata | $400 | $500 | 5.5 a 6 horas |

## Qué aeropuerto conviene más y cómo es la recogida

El aeropuerto Gregorio Luperón (POP) es la opción más cercana, seguido por Santiago (STI) a menos de hora y media. Indica tu número de vuelo al reservar para monitorear retrasos en tiempo real y recibirte con cartel en la salida de llegadas.',
  '[{"q":"¿Cuánto cuesta el traslado privado desde el aeropuerto POP?","a":"$35 por vehículo (1 a 5 personas) a Playa Dorada y $50 a Cofresí, Lifestyle o Senator."},{"q":"¿El precio es por persona o por vehículo?","a":"Todas las tarifas de traslado son por vehículo privado para todo tu grupo."},{"q":"¿Qué ocurre si mi vuelo se retrasa?","a":"Seguimos el vuelo en tiempo real y ajustamos la hora de recogida sin costo extra."}]',
  'Guía de Traslados a Puerto Plata · Perez Tours',
  'Tarifas reales de traslados privados a Puerto Plata desde POP ($35), STI ($100), SDQ ($210), AZS ($215) y PUJ ($400) por vehículo.'
);
