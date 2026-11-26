import 'dotenv/config';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resources, publishedTables, siteSettings, bookingStatuses } from '../shared/resources.mjs';

import { bookingOptions, changeBookingStatus, createBooking, listBookings } from './bookings.js';

const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY } = process.env;
const adminIds = new Set((process.env.ADMIN_USER_IDS || '').split(',').map(value => value.trim()));
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const db = SUPABASE_URL && SUPABASE_SECRET_KEY && createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, options);
const auth = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY && createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, options);
const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const dist = fileURLToPath(new URL('../client/dist/', import.meta.url));
const bucket = 'auto-hub-media';
const app = express();
app.disable('x-powered-by');
const frontendOrigins = new Set((process.env.FRONTEND_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean));
app.use('/api', (request, response, next) => {
  const origin = request.get('Origin');
  response.vary('Origin');
  if (frontendOrigins.has(origin)) {
    response.set('Access-Control-Allow-Origin', origin);
    response.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    response.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (request.method === 'OPTIONS') return response.sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: '128kb' }));
app.use('/api', (_, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function result({ data, error }) {
  if (error) throw error;
  return data;
}

function requireDatabase() {
  if (!db) fail(503, 'Connect Supabase and run the SQL setup to enable this feature.');
}

async function list(table, publicOnly = false) {
  const rows = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    let query = db.from(table).select('*');
    if (publicOnly && resources[table]?.flags?.includes('is_active')) {
      query = query.eq('is_active', true);
    }
    const page = await query.order('id').range(offset, offset + pageSize - 1);
    if (table === 'vehicle_strip_images' && ['PGRST205', '42P01'].includes(page.error?.code)) return [];
    if (table === 'customer_reviews' && ['PGRST205', '42P01'].includes(page.error?.code)) return publicOnly ? null : [];
    const batch = result(page);
    rows.push(...batch);
    if (batch.length < pageSize) return rows;
  }
}

async function loadSiteSettings() {
  const query = await db.from('site_settings').select('*').eq('id', 1).maybeSingle();
  if (['PGRST205', '42P01'].includes(query.error?.code)) return null;
  return result(query);
}

async function publicServices(details) {
  if (!process.env.POS_BOOKINGS_DATABASE_URL?.trim()) return [];
  let catalogue;
  try {
    catalogue = await bookingOptions();
  } catch (error) {
    console.error('POS service catalogue unavailable:', error.code || error.status || error.name);
    return [];
  }
  const normalize = title => title.toLowerCase().replaceAll('&', ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const aliases = new Map([
    ['full service', 'full vehicle service'],
    ['brake service', 'brake and suspension checks'],
    ['tyre service', 'tyres and wheel checks'],
  ]);
  const detailByTitle = new Map(details.map(service => [normalize(service.title), service]));
  const used = new Set(details.map(service => service.slug));
  return catalogue.services.map(title => {
    const name = normalize(title);
    const detail = detailByTitle.get(name) || detailByTitle.get(aliases.get(name));
    if (detail) {
      detailByTitle.delete(normalize(detail.title));
      return { ...detail, id: title, title };
    }
    const base = name.replaceAll(' ', '-') || 'service';
    let slug = base;
    for (let suffix = 2; used.has(slug); suffix++) slug = base + '-' + suffix;
    used.add(slug);
    return { id: title, title, slug, is_active: true };
  });
}

app.get('/api/site', async (_, response) => {
  const data = db
    ? Object.fromEntries(await Promise.all(publishedTables.map(async table => [table, await list(table, true)])))
    : { ...seed };
  data.services = await publicServices(data.services || []);
  response.json({ ...data, site_settings: db ? await loadSiteSettings() : null });
});

const limit = max => rateLimit({ windowMs: 15 * 60_000, limit: max, message: { error: 'Too many requests. Try again later.' } });
app.get('/api/booking-options', async (_, response) => response.json(await bookingOptions()));
app.post('/api/inquiries', limit(12), async (request, response) => {
  const fields = {
    customer_name: [160, 'customer name'], vehicle_number: [24, 'vehicle number'],
    phone: [24, 'mobile number'], email: [254, 'email'], vehicle_type: [30, 'vehicle type'],
    vehicle_brand: [100, 'vehicle brand'], vehicle_model: [120, 'vehicle model'],
    service_requested: [2000, 'service'], preferred_date: [10, 'preferred date'],
    preferred_time: [5, 'preferred time'], message: [5000, 'service details'],
  };
  const row = {};
  for (const [name, [length, label]] of Object.entries(fields)) {
    const input = request.body?.[name];
    if (typeof input !== 'string' || !input.trim() || input.trim().length > length) fail(400, 'Enter a valid ' + label + '.');
    row[name] = input.trim();
  }
  const options = await bookingOptions();
  if (!options.vehicles[row.vehicle_type]?.[row.vehicle_brand]?.includes(row.vehicle_model) ||
      !options.services.includes(row.service_requested)) fail(400, 'Select a vehicle and service from the available options.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) fail(400, 'Enter a valid email.');
  if (!/^\+?[0-9() -]+$/.test(row.phone) || row.phone.replace(/\D/g, '').length < 9 ||
      row.phone.replace(/\D/g, '').length > 15) fail(400, 'Enter a valid mobile number.');
  const date = new Date(row.preferred_date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.preferred_date) || Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== row.preferred_date) fail(400, 'Choose a valid preferred date.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.preferred_time)) fail(400, 'Choose a valid preferred time.');
  row.fname = row.customer_name;
  row.lname = '';
  row.vehicle_number = row.vehicle_number.toUpperCase();
  await createBooking(row);
  response.status(201).json({ ok: true });
});

app.post('/api/login', limit(15), async (request, response) => {
  requireDatabase();
  if (!auth) fail(503, 'The Supabase publishable key is missing.');
  const { email, password } = request.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) fail(400, 'Enter your email and password.');
  const { data, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !data.user || !adminIds.has(data.user.id)) fail(401, 'Invalid admin credentials.');
  response.json({ accessToken: data.session.access_token });
});

app.use('/api/admin', async (request, _, next) => {
  requireDatabase();
  if (!auth) fail(503, 'The Supabase publishable key is missing.');
  const token = request.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) fail(401, 'Sign in to continue.');
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user || !adminIds.has(data.user.id)) fail(401, 'Sign in to continue.');
  next();
});

app.get('/api/admin', async (_, response) => {
  const tables = publishedTables;
  response.json({ ...Object.fromEntries(await Promise.all(tables.map(async table => [table, await list(table)]))), site_settings: await loadSiteSettings(), inquiries: await listBookings() });
});

const formats = {
  'image/jpeg': ['jpg', data => data[0] === 255 && data[1] === 216 && data[2] === 255],
  'image/png': ['png', data => data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))],
  'image/webp': ['webp', data => data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'],
  'video/mp4': ['mp4', data => data.toString('ascii', 4, 8) === 'ftyp'],
  'video/webm': ['webm', data => data.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex'))],
};

app.post('/api/admin/media', express.raw({ type: ['image/*', 'video/*'], limit: '50mb' }), async (request, response) => {
  const type = request.get('content-type')?.split(';')[0];
  const format = Object.hasOwn(formats, type) && formats[type];
  if (!format || !Buffer.isBuffer(request.body) || !format[1](request.body)) {
    fail(400, 'Choose a valid JPG, PNG, WebP, MP4 or WebM file.');
  }
  const path = `${randomUUID()}.${format[0]}`;
  result(await db.storage.from(bucket).upload(path, request.body, { contentType: type }));
  response.status(201).json({ url: db.storage.from(bucket).getPublicUrl(path).data.publicUrl });
});

function resource(table) {
  if (!Object.hasOwn(resources, table)) fail(404, 'Unknown section.');
  return resources[table];
}

function recordId(value) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) fail(400, 'Invalid record ID.');
  return Number(value);
}

function fieldsFor(config, source) {
  const fields = {};
  for (const key of config.text || []) {
    if (source[key] == null) continue;
    if (typeof source[key] !== 'string' || source[key].length > (config.textLimits?.[key] ?? 20_000)) fail(400, 'Invalid text field.');
    fields[key] = source[key].trim() || null;
  }
  for (const key of config.numbers || []) {
    if (!Object.hasOwn(source, key)) continue;
    if (source[key] === '' || source[key] === null) {
      fields[key] = key === 'sort_order' ? 0 : null;
      continue;
    }
    const number = Number(source[key]);
    if (!Number.isInteger(number) || number < 0 || number > 2147483647) fail(400, 'Enter a valid whole number.');
    fields[key] = number;
  }
  for (const key of config.flags || []) {
    if (!Object.hasOwn(source, key)) continue;
    if (typeof source[key] !== 'boolean') fail(400, 'Invalid checkbox value.');
    fields[key] = source[key];
  }
  for (const [key, kind] of Object.entries(config.media || {})) {
    if (!Object.hasOwn(source, key)) continue;
    const prefix = db.storage.from(bucket).getPublicUrl('').data.publicUrl.replace(/\/?$/, '/');
    if (typeof source[key] !== 'string' || !source[key].startsWith(prefix)) fail(400, 'Upload the media file first.');
    const filename = source[key].slice(prefix.length);
    const extension = kind === 'image' ? '(jpg|png|webp)' : '(mp4|webm)';
    if (!new RegExp(`^[a-f0-9-]{36}\\.${extension}$`).test(filename)) fail(400, 'Invalid media file.');
    fields[key] = source[key];
  }
  return fields;
}

async function save(request, response) {
  const { table, id } = request.params;
  const config = resource(table);
  const fields = fieldsFor(config, request.body || {});
  const before = id && result(await db.from(table).select('*').eq('id', recordId(id)).maybeSingle());
  if (id && !before) fail(404, 'Record not found.');
  if (table === 'hero_videos' && !before && !fields.headline && !fields.eyebrow && !fields.description && !fields.video) fail(400, 'Add hero text or select a video.');
  if (table === 'vehicle_strip_images' && !before && !fields.image) fail(400, 'Upload an image for the vehicle strip.');
  if (table === 'customer_reviews' && !(Object.hasOwn(fields, 'text') ? fields.text : before?.text)) fail(400, 'Enter the review text.');
  if (config.required && !(fields[config.required] ?? before?.[config.required])) fail(400, 'Complete the required field.');
  if (config.text?.includes('slug')) {
    if (fields.slug && fields.slug !== before?.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.slug)) fail(400, 'Use lowercase letters, numbers and hyphens in the URL slug.');
    if (!fields.slug && !before) {
      const title = fields[config.required].toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
      fields.slug = (title.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item') + '-' + randomUUID().slice(0, 8);
    }
    if (!fields.slug) delete fields.slug;
  }
  fields.updated_at = new Date().toISOString();
  const query = id ? db.from(table).update(fields).eq('id', recordId(id)) : db.from(table).insert(fields);
  const saved = await query.select().single();
  if (table === 'customer_reviews' && ['PGRST205', '42P01'].includes(saved.error?.code)) fail(503, 'Run supabase/06-customer-reviews.sql to enable Customer Reviews.');
  response.status(id ? 200 : 201).json(result(saved));
}

app.put('/api/admin/site-settings', async (request, response) => {
  const fields = fieldsFor(siteSettings, request.body || {});
  for (const network of ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp']) {
    if (!fields[network]) continue;
    let url;
    try { url = new URL(fields[network]); } catch { fail(400, 'Enter a full HTTPS URL for ' + network + '.'); }
    if (url.protocol !== 'https:' || url.username || url.password) fail(400, 'Enter a full HTTPS URL for ' + network + '.');
    fields[network] = url.href;
  }
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) fail(400, 'Enter a valid contact email.');
  const query = await db.from('site_settings').upsert({ id: 1, ...fields, updated_at: new Date().toISOString() }).select().single();
  if (['PGRST205', '42P01'].includes(query.error?.code)) fail(503, 'Run supabase/04-site-admin.sql to enable Website Settings.');
  response.json(result(query));
});

app.patch('/api/admin/inquiries/:id', async (request, response) => {
  const { status } = request.body || {};
  if (typeof status !== 'string' || !Object.hasOwn(bookingStatuses, status)) fail(400, 'Choose a valid booking status.');
  const row = await changeBookingStatus(recordId(request.params.id), status);
  if (!row) fail(404, 'Booking not found.');
  response.json(row);
});

app.post('/api/admin/:table', save);
app.put('/api/admin/:table/:id', save);
app.delete('/api/admin/:table/:id', async (request, response) => {
  const { table, id } = request.params;
  resource(table);
  result(await db.from(table).delete().eq('id', recordId(id)));
  response.status(204).end();
});
app.use('/api', (_, response) => response.status(404).json({ error: 'API route not found.' }));

if (existsSync(dist + 'index.html')) {
  app.use(express.static(dist));
  app.get('/{*path}', (_, response) => response.sendFile(dist + 'index.html'));
}

app.use((error, _, response, next) => {
  if (response.headersSent) return next(error);
  if (error.code === '23505') return response.status(409).json({ error: 'That URL slug is already in use.' });
  if (error.status && error.status < 500) return response.status(error.status).json({
    error: error.status === 413 ? 'The upload is larger than 50 MB.' : error.message,
  });
  console.error(error.code ?? error.name, error.message);
  response.status(error.status === 503 ? 503 : 500).json({
    error: error.status === 503 ? error.message : 'The server could not complete the request. Check the Supabase setup and server logs.',
  });
});

app.listen(Number(process.env.PORT) || 4000, () => console.log('Auto Hub server is ready.'));
