export { vehicleTypes } from '../../shared/vehicle-types.mjs';

export async function api(path, { body, token, method, file } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (file) headers['Content-Type'] = file.type;
  else if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api' + path, {
    method, headers, body: file || (body ? JSON.stringify(body) : undefined),
  });
  if (response.status === 204) return;
  const payload = await response.json();
  if (!response.ok) throw Object.assign(new Error(payload.error || 'Request failed.'), { status: response.status });
  return payload;
}
