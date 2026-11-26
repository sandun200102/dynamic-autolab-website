import pg from 'pg';

const connectionString = process.env.POS_BOOKINGS_DATABASE_URL?.trim();
const pool = connectionString ? new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 }) : null;
pool?.on('error', error => console.error('Idle bookings database connection failed:', error.code || error.name));

const columns = ['fname', 'lname', 'phone', 'email', 'vehicle_type', 'vehicle_brand', 'vehicle_model',
  'service_requested', 'vehicle_number', 'preferred_date', 'preferred_time', 'message'];
const selection = 'id, ' + columns.filter(field => !['preferred_date', 'preferred_time'].includes(field)).join(', ') +
  ', preferred_date::text AS preferred_date, left(preferred_time::text, 5) AS preferred_time, status, created_at';

async function query(sql, parameters) {
  if (!pool) throw Object.assign(new Error('Configure POS_BOOKINGS_DATABASE_URL on the website server.'), { status: 503 });
  try {
    return await pool.query(sql, parameters);
  } catch (error) {
    if (['42P01', '42703'].includes(error.code)) {
      throw Object.assign(new Error('Run scripts/website-bookings.sql in the POS Neon database.'), { status: 503 });
    }
    throw error;
  }
}

export function createBooking(booking) {
  const values = columns.map(field => booking[field] ?? null);
  return query('INSERT INTO public.website_bookings (' + columns.join(', ') + ') VALUES (' +
    values.map((_, index) => '$' + (index + 1)).join(', ') + ')', values);
}

export async function listBookings() {
  if (!pool) return [];
  return (await query('SELECT ' + selection + ' FROM public.website_bookings ORDER BY id ASC')).rows;
}

export async function changeBookingStatus(id, status) {
  return (await query('UPDATE public.website_bookings SET status = $2 WHERE id = $1 RETURNING ' + selection, [id, status])).rows[0];
}

export async function bookingOptions() {
  const { rows } = await query(`SELECT category, vehicle_type, brand, label FROM public.vehicle_registration_options
    WHERE category IN ('brand','model','job') ORDER BY lower(label), id`);
  const vehicles = Object.create(null);
  const jobs = new Map();
  for (const { category, vehicle_type: type, brand, label } of rows) {
    if (category === 'job') {
      jobs.set(label.toLowerCase(), label);
      continue;
    }
    if (!type) continue;
    const brands = vehicles[type] ??= Object.create(null);
    const models = brands[category === 'brand' ? label : brand] ??= [];
    if (category === 'model') models.push(label);
  }
  return { vehicles, services: [...jobs.values()] };
}
