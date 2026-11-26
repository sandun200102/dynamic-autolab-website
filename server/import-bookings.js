import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

const { SUPABASE_URL, SUPABASE_SECRET_KEY, POS_BOOKINGS_DATABASE_URL } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !POS_BOOKINGS_DATABASE_URL) {
  console.error('Set SUPABASE_URL, SUPABASE_SECRET_KEY and POS_BOOKINGS_DATABASE_URL in server/.env.');
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const pool = new pg.Pool({ connectionString: POS_BOOKINGS_DATABASE_URL, connectionTimeoutMillis: 5000 });
const fields = ['fname', 'lname', 'phone', 'email', 'vehicle_type', 'vehicle_model',
  'service_requested', 'preferred_date', 'message', 'status', 'created_at'];
const targetColumns = [...fields, 'legacy_supabase_id'];
const insert = 'INSERT INTO public.website_bookings (' + targetColumns.join(', ') + ') VALUES (' +
  targetColumns.map((_, index) => '$' + (index + 1)).join(', ') +
  ') ON CONFLICT (legacy_supabase_id) DO NOTHING';
let cursor = 0;
let imported = 0;

try {
  for (;;) {
    const { data, error } = await supabase.from('inquiries').select('*').gt('id', cursor).order('id').limit(250);
    if (error) throw error;
    if (!data.length) break;
    for (const row of data) {
      const values = fields.map(key => key === 'status' ? row.status || 'new' :
        key === 'created_at' ? row.created_at || new Date().toISOString() : row[key] ?? null);
      imported += (await pool.query(insert, [...values, row.id])).rowCount;
    }
    cursor = data.at(-1).id;
  }
  console.log('Bookings imported:', imported);
} catch (error) {
  console.error('Booking import stopped:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
