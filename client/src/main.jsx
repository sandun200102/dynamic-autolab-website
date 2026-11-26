import { useLiveData } from './useLiveData.js';
import publicPreview from '../../server/seed.json';
import { useContext, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Admin from './Admin.jsx';
import Metadata from './Metadata.jsx';
import { businessName, legacyContact, PublicSettings } from './public-settings.js';
import { api, vehicleTypes } from './helpers.js';
import { articles, ContactBanner, Faq, Guides, Highlights, Pricing, Reviews, Technical, Timeline, Values, Vision,
  WorkshopStory, WorkshopTeam, WhatWeDo, useWorkshopMotion } from './WorkshopSections.jsx';
import './site.css';
import './workshop.css';
import './section-theme.css';
import './about-showcase.css';

const menu = [
  ['/', 'Home'], ['/services', 'Services'], ['/gallery', 'Gallery'],
  ['/contact', 'Contact Us'], ['/about', 'About Us'],
];
const heroImage = '/media/hero.webp';
const workshopImage = '/media/workshop.webp';
const serviceImage = '/media/services.webp';
const path = window.location.pathname.replace(/\/+$/, '') || '/';
const pageParams = new URLSearchParams(window.location.search);
const sortOrder = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id;

function Brand() {
  const settings = useContext(PublicSettings);
  const name = businessName(settings);
  return <a className="site-brand" href="/" aria-label={name + " home"}>
    <img src={settings?.logo || "/media/auto-hub.svg"} width="48" height="48" alt="" />
    <span><strong>{name}</strong><small>{settings?.tagline || "Vehicle Service Station"}</small></span>
  </a>;
}

function StationDetails() {
  const settings = useContext(PublicSettings);
  const { phone: contactPhone, email: contactEmail, address: location, hours: openingHours } = settings || legacyContact;
  if (!contactPhone && !contactEmail && !location && !openingHours) return null;
  return <address className="station-details">
    {contactPhone && <a href={'tel:' + contactPhone.replace(/[^+0-9]/g, '')}>{contactPhone}</a>}
    {contactEmail && <a href={'mailto:' + contactEmail}>{contactEmail}</a>}
    {location && <div>{location}</div>}
    {openingHours && <div>{openingHours}</div>}
  </address>;
}

function SocialLinks() {
  const settings = useContext(PublicSettings);
  const links = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['whatsapp', 'WhatsApp']]
    .filter(([key]) => settings?.[key]);
  return links.length > 0 && <nav className="site-social-links" aria-label="Social media">
    {links.map(([key, name]) => <a key={key} href={settings[key]} target="_blank" rel="noopener noreferrer">{name}</a>)}
  </nav>;
}

function Layout({ children }) {
  const settings = useContext(PublicSettings);
  useEffect(() => {
    const icon = document.querySelector('link[rel="icon"]');
    if (!settings?.logo || !icon) return;
    icon.href = settings.logo;
    icon.removeAttribute('type');
    return () => {
      icon.href = '/media/auto-hub.svg';
      icon.type = 'image/svg+xml';
    };
  }, [settings?.logo]);
  const [open, setOpen] = useState(false);
  return <div className={path === '/' ? 'auto-site home-page' : 'auto-site'}>
    <header className="site-header">
      <div className="container site-nav">
        <Brand />
        <button className="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="main-menu"
          onClick={() => setOpen(!open)}>{open ? '✕' : '☰'}</button>
        <nav id="main-menu" aria-label="Main navigation" className={open ? 'is-open' : ''}>
          {menu.map(([href, label]) => {
            const current = path === href || (href !== '/' && path.startsWith(href + '/'));
            return <a href={href} key={href} aria-current={current ? 'page' : undefined}>{label}</a>;
          })}
        </nav>
        <a className="auto-button header-cta" href="/contact">Book a Service <span aria-hidden="true">↗</span></a>
      </div>
    </header>
    <main>{children}</main>
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer-grid">
          <div className="site-footer-brand">
            <Brand />
            <p>Vehicle servicing, diagnostics and repairs.</p>
            <SocialLinks />
          </div>
          <nav className="site-footer-links" aria-label="Footer navigation">
            <h2>Explore</h2>
            <ul>{[...menu.slice(1), ['/faqs', 'FAQs'], ['/blog', 'Vehicle Care Guides']].map(([href, label]) =>
              <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </nav>
          <section className="site-footer-contact" aria-labelledby="footer-contact-title">
            <h2 id="footer-contact-title">Contact &amp; bookings</h2>
            <StationDetails />
            <a className="auto-button" href="/contact">Request a service <span aria-hidden="true">↗</span></a>
          </section>
        </div>
        <div className="site-copyright">
          <span>© {new Date().getFullYear()} {businessName(settings)}. All rights reserved.</span>
          <span className="site-footer-credit">Design and Developed by <strong>Aurevix Solutions</strong></span>
        </div>
      </div>
    </footer>
  </div>;
}

function Title({ title, intro }) {
  return <section className="page-title" style={{ '--banner': `url(${workshopImage})` }}>
    <div className="container">
      <nav aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span>{title}</nav>
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
    </div>
  </section>;
}

const defaultHeroVideo = '/media/hero-workshop.mp4';

function Hero({ videos }) {
  const [index, setIndex] = useState(0);
  const [failedVideo, setFailedVideo] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = event => setReducedMotion(event.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const slide = videos[index];
  const source = slide?.video || defaultHeroVideo;
  const playback = failedVideo === source ? defaultHeroVideo : source;
  return <section className="home-hero" style={{ '--banner': `url(${heroImage})` }}>
    {!reducedMotion && <video key={`${index}:${playback}`} className="hero-video" src={playback} poster={heroImage}
      muted playsInline autoPlay loop={videos.length < 2}
      onError={() => setFailedVideo(source)} onEnded={() => setIndex(current => (current + 1) % Math.max(1, videos.length))} />}
    <div className="container hero-inner">
      <div className="eyebrow">{slide?.eyebrow || 'Vehicle Service Station'}</div>
      <h1>{slide?.headline || 'Servicing, diagnostics and repairs for your vehicle.'}</h1>
      <p>{slide?.description || 'From routine oil changes to tracing a warning light, tell us what your vehicle needs and request a workshop visit.'}</p>
      <div className="hero-actions">
        <a className="auto-button" href="/contact">Book a Service <span aria-hidden="true">↗</span></a>
        <a className="hero-tour-link" href="#workshop-story"><span aria-hidden="true">▶</span> Workshop Tour</a>
      </div>
    </div>
  </section>;
}

function VehicleStrip({ images }) {
  if (!images?.length) return null;
  return <section className="vehicle-strip" aria-label="Vehicle gallery">
    <div className="container vehicle-marquee">
      {[0, 1].map(group => <div className="vehicle-marquee-group" key={group} aria-hidden={group === 1}>
        {images.map(image => <img key={image.id} src={image.image} alt={group ? '' : image.title} />)}
      </div>)}
    </div>
  </section>;
}

const aboutFeatures = [
  ['↻', 'Routine Maintenance', 'Oil, filters, fluids and regular wear checks.'],
  ['⌁', 'Fault Diagnosis', 'Investigate warning lights, noises and starting issues.'],
  ['◎', 'Brakes & Tyres', 'Check wear, pressure and handling concerns.'],
  ['ϟ', 'Battery & Electrical', 'Inspect battery health and charging issues.'],
];

function AboutSection({ full = false, serviceCount }) {
  return <section className="section-pad workshop-about" aria-label="About DYNAMIC AUTOLAB">
    <div className="container about-showcase">
      <div className="about-showcase-media" data-reveal="left">
        <div className="workshop-image-reveal"><img className="about-photo" src={workshopImage} alt="Technicians inspecting a vehicle on a workshop lift" loading="lazy" /></div>
        <span className="about-service-badge">{serviceCount} {serviceCount === 1 ? 'Service' : 'Services'} <small>Listed</small></span>
        <div className="about-vehicle-badge"><strong>{vehicleTypes.length}</strong><span>Vehicle types<br />we service</span></div>
      </div>
      <div className="about-showcase-copy" data-reveal="right">
        <div className="eyebrow about-kicker">DYNAMIC AUTOLAB · Vehicle Service Station</div>
        <h2 className="display-heading">Vehicle care from inspection to handover.</h2>
        <p className="section-copy">DYNAMIC AUTOLAB services cars, SUVs, vans, motorbikes and three-wheelers. Bring your vehicle in for routine maintenance or tell us what you’ve noticed so we can check the right systems.</p>
        <p className="section-copy about-detail">We start with your vehicle’s condition and service history, discuss the findings with you, and explain the work and any follow-up checks at handover.</p>
        <div className="about-features">
          {aboutFeatures.map(([icon, title, detail]) => <article className="about-feature" key={title}>
            <span aria-hidden="true">{icon}</span><div><h3>{title}</h3><p>{detail}</p></div>
          </article>)}
        </div>
        <div className="about-actions">
          {full ? <a href="/services" className="auto-button">Explore Services ↗</a> : <a href="/about" className="auto-button">More About Us ↗</a>}
          <a href="/contact" className="outline-button">Contact Our Team</a>
          <a href="#workshop-story" className="about-tour-link"><span aria-hidden="true">▶</span> Workshop Tour</a>
        </div>
      </div>
    </div>
  </section>;
}

function ServiceCards({ services, preview = false }) {
  return <section className="section-pad services-section">
    <div className="container">
      {preview && <div className="section-heading" data-reveal><div><div className="eyebrow">Our Services</div><h2 className="display-heading">What we can help with</h2></div>
        <a className="auto-button" href="/services">All Services <span aria-hidden="true">↗</span></a></div>}
      <div className="row g-4">
        {services.map((service, index) => <article className="col-md-6 col-lg-4" key={service.id} data-reveal style={{ '--delay': index % 3 * 75 + 'ms' }}>
          <a className="service-card" href={'/services/' + service.slug}>
            <img src={service.image || serviceImage} alt="" loading="lazy" />
            <div className="service-card-copy"><h3>{service.title}</h3><p>{service.card_text}</p><span>View service <span aria-hidden="true">↗</span></span></div>
          </a>
        </article>)}
        {!services.length && <p>No services are listed yet.</p>}
      </div>
    </div>
  </section>;
}

function ServiceDetail({ service, services }) {
  const paragraphs = (service.intro || '').split(/\r?\n/).map(value => value.trim()).filter(Boolean);
  return <>
    <Metadata title={service.title + ' | DYNAMIC AUTOLAB'} description={service.meta_description || service.card_text} image={service.image || serviceImage} />
    <Title title={service.title} intro={service.card_text} />
    <section className="section-pad"><div className="container"><div className="row gx-4 gy-5 align-items-center">
      <div className="col-lg-6" data-reveal><img className="about-photo" src={service.hero_image || service.image || serviceImage} alt={service.title + ' workshop illustration'} /></div>
      <div className="col-lg-6" data-reveal><h2 className="display-heading">{service.intro || service.card_text ? 'What to expect' : 'Book this service'}</h2>
        {paragraphs.length ? paragraphs.map((paragraph, index) => <p className="section-copy" key={index}>{paragraph}</p>) : service.card_text && <p className="section-copy">{service.card_text}</p>}
        <a className="auto-button" href={'/contact?service=' + encodeURIComponent(service.slug)}>Request this Service <span aria-hidden="true">↗</span></a>
      </div>
    </div></div></section>
    <Values /><Faq /><ContactBanner />
    {services.length > 1 && <ServiceCards services={services.filter(item => item.id !== service.id).slice(0, 3)} preview />}
  </>;
}

function Gallery({ projects, categories, preview }) {
  const filter = pageParams.get('category') || '';
  const photos = (preview || !filter ? projects : projects.filter(project => String(project.category_id) === filter));
  return <section className="section-pad gallery-section">
    <div className="container">
      {preview && <div className="section-heading" data-reveal><div><div className="eyebrow">Workshop Gallery</div><h2 className="display-heading">Inside the service bay</h2></div>
        <a href="/gallery" className="auto-button">View Gallery <span aria-hidden="true">↗</span></a></div>}
      {categories.length > 1 && <nav aria-label="Gallery categories" className="gallery-filters">
        <a className={!filter ? 'current' : ''} href="/gallery">All Photos</a>
        {categories.map(category => <a className={String(category.id) === filter ? 'current' : ''} key={category.id} href={'/gallery?category=' + category.id}>{category.name}</a>)}
      </nav>}
      <div className="row g-4">
        {photos.map((project, index) => <article className="col-md-6" key={project.id} data-reveal style={{ '--delay': index % 2 * 90 + 'ms' }}>
          <a className="gallery-card" href={'/gallery/' + project.slug}>
            <img src={project.cover_image || workshopImage} alt={project.title} loading="lazy" />
            <div><h3>{project.title}</h3><span aria-hidden="true">↗</span></div>
          </a>
        </article>)}
        {!photos.length && <p>No workshop photos to display.</p>}
      </div>
    </div>
  </section>;
}

function GalleryDetail({ project, data }) {
  const images = data.project_images.filter(row => row.project_id === project.id).sort(sortOrder);
  const videos = data.project_videos.filter(row => row.project_id === project.id).sort(sortOrder);
  return <>
    <Metadata title={project.title + ' | DYNAMIC AUTOLAB Gallery'} description={project.short_description || project.description} image={project.cover_image || workshopImage} />
    <Title title={project.title} intro={project.short_description} />
    <section className="section-pad"><div className="container">
      <img className="about-photo gallery-cover" src={project.cover_image || workshopImage} alt={project.title} />
      {project.description && <p className="section-copy gallery-description">{project.description}</p>}
      <div className="row g-4">
        {images.map(row => <div className="col-sm-6" key={row.id}><img className="about-photo" src={row.image} alt={project.title + ' gallery photo'} loading="lazy" /></div>)}
        {videos.map(row => <div className="col-sm-6" key={row.id}><video className="about-photo" controls playsInline preload="metadata" src={row.video} /></div>)}
      </div>
      <a className="auto-button mt-4" href="/gallery">Back to Gallery</a>
    </div></section>
  </>;
}

function Booking({ services, preview = false }) {
  const [vehicleType, setVehicleType] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const { data: options, connection: bookingConnection } = useLiveData('/booking-options', null);
  const brands = options?.vehicles[vehicleType] || {};
  const models = brands[brand] || [];
  const typeLabels = { car: 'Car', bike: 'Bike', van: 'Van', 'three-wheeler': 'Three-wheeler' };
  const [status, setStatus] = useState(null);
  const [pending, setPending] = useState(false);
  const selectedService = services.find(service => service.slug === pageParams.get('service'));
  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setPending(true);
    setStatus(null);
    try {
      await api('/inquiries', { method: 'POST', body });
      form.reset();
      setVehicleType('');
      setBrand('');
      setModel('');
      setStatus({ message: 'Your service request was received. The workshop will contact you to confirm availability.' });
    } catch (error) {
      setStatus({ message: error.message, error: true });
    } finally {
      setPending(false);
    }
  }
  return <section className="section-pad booking-section" id="booking">
    <div className="container"><div className="row gx-4 gy-5 align-items-start">
      <div className="col-lg-5" data-reveal>
        <div className="eyebrow">Appointments</div>
        <h2 className="display-heading">{preview ? 'Ready to bring your vehicle in?' : 'Tell us what your vehicle needs.'}</h2>
        <p className="section-copy">Choose your service and preferred date and time (Sri Lanka time). The workshop will contact you to confirm availability and discuss your requirements.</p>
        {!preview && <StationDetails />}
        <img className="booking-photo" src={serviceImage} alt="Mechanic checking an engine with a diagnostic tool" loading="lazy" />
      </div>
      <div className="col-lg-7" data-reveal>
        <form className="booking-form" onSubmit={send}>
          <h3>Request a Service</h3>
          {bookingConnection === 'unavailable' && <p className="form-error" role="status">Online booking is temporarily unavailable. We’ll reconnect automatically. You can contact the workshop to book.</p>}
          {!options && bookingConnection === 'connecting' && <p role="status">Loading booking options…</p>}
          {options && !options.services.length && <p role="status">No booking services are available yet.</p>}
          <fieldset className="row g-3" disabled={pending || bookingConnection !== 'connected' || !options?.services.length}>
            <label className="col-sm-6">Customer Name<input className="form-control" name="customer_name" autoComplete="name" required maxLength={160} /></label>
            <label className="col-sm-6">Vehicle Number<input className="form-control" name="vehicle_number" autoCapitalize="characters" placeholder="e.g. CAB-1234" required maxLength={24} /></label>
            <label className="col-sm-6">Mobile Number<input className="form-control" type="tel" name="phone" autoComplete="tel" placeholder="e.g. 0771234567" required maxLength={24} /></label>
            <label className="col-sm-6">Vehicle Type<select className="form-select" name="vehicle_type" value={vehicleType} onChange={event => { setVehicleType(event.target.value); setBrand(''); setModel(''); }} required>
              <option value="" disabled>Select vehicle type</option>{Object.keys(options?.vehicles || {}).map(type => <option key={type} value={type}>{typeLabels[type] || type}</option>)}
            </select></label>
            <label className="col-sm-6">Email<input className="form-control" name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label className="col-sm-6">Vehicle Brand<select className="form-select" value={brand} name="vehicle_brand" onChange={event => { setBrand(event.target.value); setModel(''); }} disabled={!vehicleType} required>
              <option value="">Select brand</option>{Object.keys(brands).map(item => <option key={item}>{item}</option>)}
            </select></label>
            <label className="col-sm-6">Vehicle Model<select className="form-select" value={model} name="vehicle_model" onChange={event => setModel(event.target.value)} disabled={!brand} required>
              <option value="">Select model</option>{models.map(item => <option key={item}>{item}</option>)}
            </select></label>
            <label className="col-sm-6">Service<select className="form-select" name="service_requested" key={Boolean(options)} defaultValue={options?.services.find(item => item.toLowerCase() === selectedService?.title.toLowerCase()) || ''} required>
              <option value="" disabled>Select a service</option>{options?.services.map(service => <option key={service}>{service}</option>)}
            </select></label>
            <label className="col-sm-6">Preferred Date<input className="form-control" type="date" name="preferred_date" required /></label>
            <label className="col-sm-6">Preferred Time<input className="form-control" type="time" name="preferred_time" required /></label>
            <label className="col-12">Service Details<textarea className="form-control" rows="3" name="message" placeholder="Describe the service or issue" required maxLength={5000} /></label>
            <div className="col-12"><button className="auto-button" type="submit">{pending ? 'Sending…' : 'Send Service Request'} <span aria-hidden="true">↗</span></button></div>
          </fieldset>
          {status && <p className={status.error ? 'form-error' : 'form-success'} role={status.error ? 'alert' : 'status'}>{status.message}</p>}
        </form>
      </div>
    </div></div>
  </section>;
}

function AutoHub() {
  const { data, connection } = useLiveData('/site', publicPreview, 'auto-hub-public-site-v1');
  useWorkshopMotion(data);
  const reviews = data.customer_reviews?.slice().sort(sortOrder);
  const services = data.services.filter(row => row.is_active).sort(sortOrder);
  const projects = [...data.projects].sort(sortOrder);
  const videos = data.hero_videos.filter(row => row.is_active).sort(sortOrder);
  const service = services.find(row => path === '/services/' + row.slug);
  const entry = projects.find(row => path === '/gallery/' + row.slug);
  const article = articles.find(item => path === '/blog/' + item.slug) || (path === '/blog/details' ? articles[0] : null);
  const stats = { vehicles: vehicleTypes.length, services: services.length, gallery: projects.length };
  let content;
  if (path === '/') content = <>
    <Metadata title="DYNAMIC AUTOLAB | Vehicle Service Station" description="Book routine servicing, vehicle diagnostics and repairs at DYNAMIC AUTOLAB." />
    <Hero videos={videos} />
    <VehicleStrip images={[...(data.vehicle_strip_images || [])].sort(sortOrder)} />
    <AboutSection serviceCount={services.length} /><Highlights {...stats} /><Values /><Timeline />
    <ServiceCards services={services.slice(0, 6)} preview />
    <Gallery projects={projects.filter(project => project.is_featured).slice(0, 2)} categories={data.categories} preview />
    <Technical /><WhatWeDo /><WorkshopStory videos={videos.filter(row => row.video)} /><Vision />
    <ContactBanner /><Faq /><Booking services={services} preview /><Reviews entries={reviews} /><Guides preview />
  </>;
  else if (path === '/about') content = <><Metadata title="About DYNAMIC AUTOLAB | Vehicle Service Station" /><Title title="About DYNAMIC AUTOLAB" /><AboutSection full serviceCount={services.length} /><Highlights {...stats} /><Timeline /><WorkshopTeam /><Technical /><Values /><Vision /><WorkshopStory videos={videos.filter(row => row.video)} /><WhatWeDo /><Faq /><ContactBanner /></>;
  else if (path === '/services') content = <><Metadata title="Vehicle Services | DYNAMIC AUTOLAB" /><Title title="Vehicle Services" intro="Routine maintenance, fault diagnosis and repairs." /><ServiceCards services={services} /><WorkshopStory videos={videos.filter(row => row.video)} /><WhatWeDo /><Reviews entries={reviews} /><Faq /></>;
  else if (['/gallery', '/image-gallery', '/projects'].includes(path)) content = <><Metadata title="Workshop Gallery | DYNAMIC AUTOLAB" /><Title title="Workshop Gallery" intro="Explore servicing, diagnostics and workshop equipment." /><Gallery projects={projects} categories={data.categories} /></>;
  else if (path === '/contact') content = <><Metadata title="Book a Service | DYNAMIC AUTOLAB" /><Title title="Book a Service" intro="Request a workshop appointment for your vehicle." /><Booking services={services} /><Reviews entries={reviews} /></>;
  else if (path === '/faqs') content = <><Metadata title="FAQs | DYNAMIC AUTOLAB" /><Title title="Frequently Asked Questions" /><Faq /><ContactBanner /></>;
  else if (path === '/blog') content = <><Metadata title="Vehicle Care Guides | DYNAMIC AUTOLAB" /><Title title="Vehicle Care Guides" /><Guides /></>;
  else if (article) content = <><Metadata title={article.title + ' | DYNAMIC AUTOLAB'} description={article.summary} image={article.image} />
    <Title title={article.title} intro={article.summary} /><section className="section-pad"><div className="container article-body">
      <img className="about-photo gallery-cover" src={article.image} alt="" /><p className="section-copy mt-4">{article.body}</p><a href="/blog">All guides →</a>
    </div></section></>;
  else if (path === '/video-gallery') content = <><Metadata title="Workshop Tour | DYNAMIC AUTOLAB" /><Title title="Workshop Tour" /><WorkshopStory videos={videos.filter(row => row.video)} /></>;
  else if (path === '/pricing') content = <><Metadata title="Service Estimates | DYNAMIC AUTOLAB" /><Title title="Service Estimates" /><Pricing /><ContactBanner /></>;
  else if (['/team', '/team/details'].includes(path)) content = <><Metadata title="Workshop Team | DYNAMIC AUTOLAB" /><Title title="Workshop Team" /><WorkshopTeam /></>;
  else if (path === '/testimonials') content = <><Metadata title="Customer Reviews | DYNAMIC AUTOLAB" /><Title title="Customer Reviews" /><Reviews entries={reviews} /></>;
  else if (service) content = <ServiceDetail service={service} services={services} />;
  else if (entry) content = <GalleryDetail project={entry} data={data} />;
  else if (connection !== 'connected' && (path.startsWith('/services/') || path.startsWith('/gallery/'))) {
    content = <div className="container section-pad"><h1>Details temporarily unavailable</h1><p>We’re reconnecting to load this page.</p><a href={path.startsWith('/services/') ? '/services' : '/gallery'}>Browse the list</a></div>;
  }
  else content = <><title>Page not found | DYNAMIC AUTOLAB</title><div className="container section-pad"><h1>Page not found</h1><a href="/">Back to Home</a></div></>;
  return <PublicSettings.Provider value={data.site_settings}><Layout>{connection === 'unavailable' && <p className="site-connection-notice" role="status">Live updates are temporarily unavailable. You can still browse the site while we reconnect.</p>}{content}</Layout></PublicSettings.Provider>;
}

const admin = path === '/login' || path === '/admin' || path.startsWith('/admin/');
createRoot(document.getElementById('root')).render(admin ? <Admin path={path} /> : <AutoHub />);
