import './admin.css';
import { useEffect, useState } from 'react';
import { resources, siteSettings, bookingStatuses } from '../../shared/resources.mjs';
import { api } from './helpers.js';
import { businessName, legacyContact } from './public-settings.js';

const tokenKey = 'auto-hub-admin-token';
const groups = [
  { name: 'Operations', modules: [
    { key: 'inquiries', icon: '▦', description: 'Review service requests and update appointment statuses.' },
  ] },
  { name: 'Website Content', modules: [
    { key: 'services', icon: '◇', description: 'Manage service descriptions, images and visibility.' },
    { key: 'projects', icon: '▧', description: 'Upload workshop photos and videos for the gallery.' },
    { key: 'categories', icon: '▤', description: 'Organize gallery items into categories.' },
    { key: 'vehicle_strip_images', icon: '▧', description: 'Upload and arrange images for the scrolling vehicle strip.' },
    { key: 'customer_reviews', icon: '★', description: 'Add, edit and publish customer reviews.' },
    { key: 'hero_videos', icon: '▶', description: 'Edit homepage hero text and background videos.' },
  ] },
  { name: 'Administration', modules: [
    { key: 'site_settings', icon: '⚙', description: 'Manage your logo, business details and social links.' },
  ] },
];
const sections = groups.flatMap(group => group.modules);
const sectionLabel = key => resources[key]?.label ?? (key === 'site_settings' ? siteSettings.label : 'Appointment Bookings');
const sectionPath = table => '/admin/' + table.replaceAll('_', '-');
const label = field => field === 'text' ? 'Review text' : field === 'is_featured' ? 'Show on home page' : field.replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase());
const longText = ['description', 'short_description', 'intro', 'card_text', 'text'];
const template = { is_active: true, is_featured: false, status: 'ongoing', sort_order: 0 };
const emptyForm = { id: null };

function Login() {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function signIn(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError('');
    try {
      const { accessToken } = await api('/login', { body, method: 'POST' });
      sessionStorage.setItem(tokenKey, accessToken);
      location.replace('/admin');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return <main className="admin-login">
    <title>Admin Login | DYNAMIC AUTOLAB</title>
    <meta name="robots" content="noindex" />
    <form onSubmit={signIn} className="card admin-login-card">
      <a href="/" aria-label="DYNAMIC AUTOLAB homepage"><img src="/media/auto-hub.svg" width="56" alt="DYNAMIC AUTOLAB" /></a>
      <h1 className="h3 mt-4">Admin Login</h1>
      <label className="mt-3">Email<input name="email" type="email" className="form-control" autoComplete="username" required /></label>
      <label className="mt-3">Password<input name="password" type="password" className="form-control" autoComplete="current-password" required /></label>
      {error && <p className="text-danger mt-3" role="alert">{error}</p>}
      <button className="btn btn-dark mt-4" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </main>;
}

function Field({ field, record, config, categories }) {
  const value = record[field] ?? template[field] ?? '';
  const required = config.required === field || (config.label === 'Customer Reviews' && field === 'text');
  let control;
  if (config.flags?.includes(field)) {
    return <label className="form-check"><input type="checkbox" name={field} defaultChecked={Boolean(value)}
      className="form-check-input" /> {label(field)}</label>;
  }
  if (field === 'category_id') {
    control = <select name={field} defaultValue={value} className="form-select">
      <option value="">No category</option>
      {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
    </select>;
  } else if (field === 'status') {
    control = <select name={field} defaultValue={value} className="form-select">
      {['ongoing', 'completed', 'upcoming'].map(status => <option key={status} value={status}>{label(status)}</option>)}
    </select>;
  } else if (longText.includes(field)) {
    control = <textarea name={field} defaultValue={value} className="form-control" rows={4} maxLength={config.textLimits?.[field]} />;
  } else {
    const type = config.numbers?.includes(field) ? 'number' : field === 'project_date' ? 'date' : 'text';
    control = <input name={field} defaultValue={value} type={type} required={required}
      maxLength={config.textLimits?.[field]} min={type === 'number' ? 0 : undefined} className="form-control" />;
  }
  return <label className="d-block">{label(field)}{control}</label>;
}

function RecordForm({ table, record, data, token, onSave, onCancel, remove, setError }) {
  const config = resources[table];
  const [pending, setPending] = useState(false);
  const media = Object.entries(config.media || {});
  const fields = [...(config.text || []), ...(config.numbers || []), ...(config.flags || [])];
  const projectGalleries = [['project_images', 'image'], ['project_videos', 'video']];

  async function upload(file) {
    const { url } = await api('/admin/media', { file, token, method: 'POST' });
    return url;
  }

  async function save(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const values = new FormData(event.currentTarget);
      const body = Object.fromEntries(fields.map(field => [
        field, config.flags?.includes(field) ? values.has(field) : values.get(field),
      ]));
      for (const [field] of media) {
        const file = values.get(field);
        if (file?.size) body[field] = await upload(file);
      }
      const saved = await api('/admin/' + table + (record.id ? '/' + record.id : ''), {
        body, token, method: record.id ? 'PUT' : 'POST',
      });
      if (table === 'projects') {
        try {
          for (const [gallery, field] of projectGalleries) {
            const files = values.getAll(gallery).filter(file => file.size > 0);
            const existing = data[gallery].filter(item => item.project_id === saved.id);
            let sortOrder = existing.reduce((max, row) => Math.max(max, row.sort_order), 0);
            for (const file of files) {
              const url = await upload(file);
              await api('/admin/' + gallery, {
                token, method: 'POST', body: { [field]: url, project_id: saved.id, sort_order: ++sortOrder },
              });
            }
          }
        } catch (failure) {
          await onSave(saved.id);
          setError('Project details were saved. A gallery upload failed. ' + failure.message);
          return;
        }
      }
      await onSave();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return <form className="card p-3 p-md-4 mb-4" onSubmit={save}>
    <h2 className="h5">{record.id ? 'Edit record' : 'Add record'}</h2>
    {table === 'hero_videos' && <p className="text-secondary">Upload an MP4 or WebM, or enter text to use the bundled video. Active slides play in sort order. Blank text fields use the default copy.</p>}
    <fieldset disabled={pending}>
      <div className="row g-3 mt-1">
        {fields.map(field => <div className={longText.includes(field) ? 'col-12' : 'col-md-6'} key={field}>
          <Field {...{ field, record, config, categories: data.categories }} />
        </div>)}
        {media.map(([field, kind]) => <div className="col-md-6" key={field}>
          <label className="d-block">{label(field)}
            <input className="form-control" type="file" name={field}
              accept={kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/webm'}
              required={!record.id && config.required === field} />
          </label>
          {record[field] && <a href={record[field]} target="_blank" rel="noreferrer">Open current file</a>}
        </div>)}
        {table === 'projects' && projectGalleries.map(([gallery, field]) => <div className="col-md-6" key={gallery}>
          <label className="d-block">{label(gallery)}
            <input className="form-control" type="file" name={gallery} multiple
              accept={field === 'image' ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/webm'} />
          </label>
          <ul className="list-unstyled mb-0">
            {data[gallery].filter(item => item.project_id === record.id).map(item => <li key={item.id} className="d-flex gap-2 mt-2">
              <a href={item[field]} target="_blank" rel="noreferrer">Open {field} {item.id}</a>
              <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => remove(gallery, item.id)}>Remove</button>
            </li>)}
          </ul>
        </div>)}
      </div>
      <div className="mt-4 d-flex gap-2">
        <button className="btn btn-dark">{pending ? 'Saving…' : 'Save'}</button>
        <button className="btn btn-outline-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </fieldset>
  </form>;
}

function WebsiteSettings({ settings, token, onSave }) {
  const [state, setState] = useState({ pending: false, message: '', error: false });
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const body = Object.fromEntries(siteSettings.text.map(field => [field, values.get(field)]));
    const file = values.get('logo');
    setState({ pending: true, message: '', error: false });
    try {
      if (file?.size) body.logo = (await api('/admin/media', { file, token, method: 'POST' })).url;
      onSave(await api('/admin/site-settings', { body, token, method: 'PUT' }));
      form.elements.logo.value = '';
      setState({ pending: false, message: 'Website settings saved.', error: false });
    } catch (failure) {
      setState({ pending: false, message: failure.message, error: true });
    }
  }

  return <form className="card p-4" onSubmit={save}>
    <fieldset disabled={state.pending}>
      <div className="row g-3">
        {siteSettings.text.map(field => <label className="col-md-6" key={field}>{label(field)}
          <input className="form-control" name={field} defaultValue={field === 'business_name' ? businessName(settings) : (settings || legacyContact)[field] || ''}
            type={field === 'email' ? 'email' : ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'].includes(field) ? 'url' : 'text'}
            maxLength={siteSettings.textLimits[field]} />
        </label>)}
        <label className="col-12">Website logo
          <input className="form-control" type="file" name="logo" accept="image/jpeg,image/png,image/webp" />
        </label>
        {settings?.logo && <div className="col-12"><img src={settings.logo} alt="Current logo" style={{ maxWidth: 160, maxHeight: 72 }} /></div>}
        <div className="col-12"><button className="btn btn-dark">Save settings</button></div>
      </div>
    </fieldset>
    {state.message && <p className={state.error ? 'text-danger mt-3' : 'text-success mt-3'} role={state.error ? 'alert' : 'status'}>{state.message}</p>}
  </form>;
}

function Inquiries({ rows, token, onUpdate }) {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  async function update(id, status) {
    setPending(id);
    setError('');
    try {
      onUpdate(await api('/admin/inquiries/' + id, { token, method: 'PATCH', body: { status } }));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(null);
    }
  }
  if (!rows.length) return <p>No service requests yet.</p>;
  return <div className="admin-bookings">
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    {[...rows].reverse().map(row => {
      const name = [row.fname, row.lname].filter(Boolean).join(' ');
      const status = row.status || 'new';
      const sections = [
        ['Customer', [['Name', name], ['Mobile', row.phone && <a href={'tel:' + row.phone}>{row.phone}</a>], ['Email', row.email && <a href={'mailto:' + row.email}>{row.email}</a>]]],
        ['Vehicle', [['Number', row.vehicle_number], ['Type', row.vehicle_type], ['Brand', row.vehicle_brand], ['Model', row.vehicle_model]]],
        ['Appointment', [['Service', row.service_requested], ['Preferred date', row.preferred_date], ['Preferred time (Sri Lanka)', row.preferred_time]]],
      ];
      return <article className="card admin-booking" key={row.id}>
        <header className="admin-booking-head">
          <div><p>Booking #{row.id}</p><h2>{name || 'Service request'}</h2></div>
          <span className="admin-booking-status" data-status={status}>{bookingStatuses[status] || status}</span>
        </header>
        <div className="admin-booking-grid">
          {sections.map(([title, fields]) => <section key={title}>
            <h3>{title}</h3>
            <dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
          </section>)}
        </div>
        {row.message && <section className="admin-booking-notes"><h3>Service details</h3><p>{row.message}</p></section>}
        <footer className="admin-booking-footer">
          {row.created_at && <span>Received <time dateTime={row.created_at}>{new Date(row.created_at).toLocaleString('en-LK', { timeZone: 'Asia/Colombo', dateStyle: 'medium', timeStyle: 'short' })}</time> (SL)</span>}
          <label>Booking status
            <select className="form-select form-select-sm" value={status} disabled={pending !== null}
              onChange={event => update(row.id, event.target.value)}>
              {Object.entries(bookingStatuses).map(([value, text]) => <option value={value} key={value}>{text}</option>)}
            </select>
          </label>
        </footer>
      </article>;
    })}
  </div>;
}

function Dashboard({ token, table, path }) {
  const [data, setData] = useState(null);
  const rowId = path.match(/\/(\d+)\/edit$/)?.[1];
  const [editing, setEditing] = useState(path.endsWith('/create') || Boolean(rowId));
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingId, setEditingId] = useState(Number(rowId) || null);
  const [error, setError] = useState('');

  async function refresh() {
    try {
      setData(await api('/admin', { token }));
    } catch (failure) {
      if (failure.status === 401) {
        sessionStorage.removeItem(tokenKey);
        location.replace('/login');
      }
      setError(failure.message);
    }
  }
  useEffect(() => { refresh(); }, [token]);

  async function remove(resource, id) {
    if (!confirm('Delete this record?')) return;
    setError('');
    try {
      await api('/admin/' + resource + '/' + id, { token, method: 'DELETE' });
      await refresh();
    } catch (failure) {
      setError(failure.message);
    }
  }

  function signOut() {
    sessionStorage.removeItem(tokenKey);
    location.replace('/login');
  }

  const record = editingId ? data?.[table]?.find(row => row.id === editingId) : emptyForm;
  const heading = table ? sectionLabel(table) : 'Website overview';
  const activeGroup = groups.find(group => group.modules.some(module => module.key === table));
  const business = businessName(data?.site_settings);
  const stats = data ? [
    ['inquiries', 'New requests', data.inquiries.filter(row => !row.status || row.status === 'new').length],
    ['inquiries', 'Total bookings', data.inquiries.length],
    ['services', 'Published services', data.services.filter(row => row.is_active).length],
    ['projects', 'Gallery items', data.projects.length],
  ] : [];
  return <div className="admin-panel">
    <title>{heading + ' | ' + business + ' Admin'}</title>
    <meta name="robots" content="noindex" />
    <aside id="admin-sidebar" className={'admin-sidebar' + (menuOpen ? ' is-open' : '')}>
      <a href="/admin" className="admin-brand">
        <img src={data?.site_settings?.logo || '/media/auto-hub.svg'} alt="" width="40" height="40" />
        <span><strong>{business}</strong><small>Website admin</small></span>
      </a>
      <nav aria-label="Admin sections">
        <a href="/admin" className={'admin-link' + (!table ? ' active' : '')} aria-current={!table ? 'page' : undefined}>
          <span aria-hidden="true">◫</span> Overview
        </a>
        {groups.map(group => <div className="admin-nav-group" key={group.name}>
          <h2>{group.name}</h2>
          {group.modules.map(({ key, icon }) => <a className={'admin-link' + (table === key ? ' active' : '')}
            href={sectionPath(key)} key={key} aria-current={table === key ? 'page' : undefined}>
            <span aria-hidden="true">{icon}</span>{sectionLabel(key)}
          </a>)}
        </div>)}
      </nav>
    </aside>
    <main className="admin-content">
      <header className="admin-toolbar">
        <div className="admin-toolbar-title">
          <button type="button" className="admin-menu-toggle btn btn-dark btn-sm" aria-controls="admin-sidebar"
            aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>{menuOpen ? 'Close menu' : 'Menu'}</button>
          <div><p className="admin-breadcrumb">{activeGroup?.name || 'Workspace'}</p><h1>{heading}</h1></div>
        </div>
        <div className="admin-toolbar-actions">
          <a href="/" className="btn btn-outline-dark btn-sm">View website ↗</a>
          <button className="btn btn-outline-dark btn-sm" onClick={signOut}>Sign out</button>
        </div>
      </header>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {!data && !error && <p className="admin-loading" role="status">Loading…</p>}
      {data && !table && <>
        <section className="admin-stats" aria-label="Website statistics">
          {stats.map(([key, title, value]) => <a className="admin-stat" key={title} href={sectionPath(key)}>
            <span>{title}</span><strong>{value}</strong>
          </a>)}
        </section>
        {groups.map(group => <section className="admin-module-group" key={group.name}>
          <h2>{group.name}</h2>
          <div className="admin-modules">{group.modules.map(({key, icon, description}) =>
            <a className="admin-module" href={sectionPath(key)} key={key}>
              <span className="admin-module-icon" aria-hidden="true">{icon}</span>
              <span className="admin-module-arrow" aria-hidden="true">↗</span>
              <h3>{sectionLabel(key)}</h3><p>{description}</p>
            </a>)}</div>
        </section>)}
      </>}
      {data && table === 'inquiries' && <Inquiries rows={data.inquiries} token={token} onUpdate={row =>
        setData(previous => ({ ...previous, inquiries: previous.inquiries.map(item => item.id === row.id ? row : item) }))} />}
      {data && table === 'site_settings' && <WebsiteSettings settings={data.site_settings} token={token}
        onSave={settings => setData(previous => ({ ...previous, site_settings: settings }))} />}
      {data && resources[table] && <>
        {!editing && <button className="btn btn-dark mb-3" onClick={() => { setEditingId(null); setEditing(true); }}>Add record</button>}
        {editing && record && <RecordForm key={record.id ?? 'new'} {...{ table, record, data, token, remove, setError }}
          onCancel={() => { setEditing(false); setError(''); }}
          onSave={async id => {
            await refresh();
            setEditingId(id ?? null);
            setEditing(Boolean(id));
          }} />}
        {editing && !record && <p>Record not found.</p>}
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead><tr><th>Record</th><th>Visibility</th><th>Actions</th></tr></thead>
            <tbody>
              {data[table].map(row => <tr key={row.id}>
                <td>{row.title || row.name || row.headline || 'Video ' + row.id}</td>
                <td>{table === 'projects' ? (row.is_featured ? 'Home and gallery' : 'Gallery') : (row.is_active == null ? '—' : row.is_active ? 'Published' : 'Inactive')}</td>
                <td><div className="d-flex gap-2">
                  <button className="btn btn-sm btn-outline-dark" onClick={() => { setEditingId(row.id); setEditing(true); setError(''); window.scrollTo(0, 0); }}>Edit</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(table, row.id)}>Delete</button>
                </div></td>
              </tr>)}
              {!data[table].length && <tr><td colSpan="3">No records yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </>}
    </main>
  </div>;
}

export default function Admin({ path }) {
  const token = sessionStorage.getItem(tokenKey);
  if (!token) return <Login />;
  const table = sections.find(({ key }) => sectionPath(key) === '/admin/' + path.split('/')[2])?.key;
  return <Dashboard {...{ token, table, path }} />;
}
