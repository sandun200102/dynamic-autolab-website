export { vehicleTypes } from '../../shared/vehicle-types.mjs';

const apiOrigin = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export async function api(path, { body, token, method, file, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (file) headers['Content-Type'] = file.type;
  else if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(apiOrigin + '/api' + path, {
    method, headers, signal, body: file || (body ? JSON.stringify(body) : undefined),
  });
  if (response.status === 204) return;
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The API returned a non-JSON response. Check the backend URL and deployment settings.');
  }
  const payload = await response.json();
  if (!response.ok) throw Object.assign(new Error(payload.error || 'Request failed.'), { status: response.status });
  return payload;
}
