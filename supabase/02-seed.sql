begin;

insert into public.categories (id, name, slug) values
(1, 'Workshop', 'workshop'),
(2, 'Diagnostics', 'diagnostics')
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.categories', 'id'), greatest((select max(id) from public.categories), (select last_value from public.categories_id_seq)));

insert into public.projects (id, category_id, title, slug, cover_image, short_description, description, is_featured, sort_order) values
(1, 1, 'Vehicle Service Bay', 'vehicle-service-bay', '/media/workshop.webp', 'Illustration of a lift-equipped vehicle service bay.', 'A vehicle lift gives technicians access to inspect the underside, brakes and suspension.', true, 1),
(2, 2, 'Engine Inspection', 'engine-inspection', '/media/services.webp', 'Illustration of an engine inspection with a diagnostic tool.', 'A scan tool can help identify fault codes and guide hands-on checks during diagnosis.', true, 2)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.projects', 'id'), greatest((select max(id) from public.projects), (select last_value from public.projects_id_seq)));

insert into public.services (id, number, title, slug, card_text, intro, image, is_active, sort_order) values
(1, '01', 'Full Vehicle Service', 'full-vehicle-service', 'Scheduled maintenance based on your vehicle’s condition and service interval.', 'Checks can include engine oil and filters, fluid levels, belts, tyres, lights and a visual inspection. Share your mileage and recent service history when booking.', '/media/workshop.webp', true, 1),
(2, '02', 'Oil & Filter Change', 'oil-filter-change', 'Replace engine oil and the oil filter using the appropriate specification for your vehicle.', 'Tell us your make, model and mileage so the workshop can check the required grade and filter type before the visit.', '/media/services.webp', true, 2),
(3, '03', 'Engine Diagnostics', 'engine-diagnostics', 'Investigate warning lights, rough running, starting issues and unusual engine behaviour.', 'The workshop can read fault codes and carry out follow-up checks. Share the warning light, symptoms and when the fault occurs.', '/media/services.webp', true, 3),
(4, '04', 'Brake & Suspension Checks', 'brake-suspension', 'Check brake wear, suspension noise and handling concerns.', 'Describe any noises, vibration or changes in handling. The workshop can inspect components and discuss what needs attention.', '/media/workshop.webp', true, 4),
(5, '05', 'Tyres & Wheel Checks', 'tyres-wheels', 'Inspect tyre condition, tread wear and tyre pressure.', 'Tell us if you notice uneven wear, pulling or vibration. The workshop can inspect your tyres and recommend suitable next steps.', '/media/hero.webp', true, 5),
(6, '06', 'Battery & Electrical Checks', 'battery-electrical', 'Check battery health, charging and common vehicle electrical faults.', 'Mention whether the problem occurs when starting, while driving or with a particular electrical accessory.', '/media/services.webp', true, 6)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.services', 'id'), greatest((select max(id) from public.services), (select last_value from public.services_id_seq)));

commit;
