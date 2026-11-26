import { useEffect, useRef, useState } from 'react';

const workshop = '/media/workshop.webp';
const diagnostics = '/media/services.webp';
const exterior = '/media/hero.webp';

export const articles = [
  { slug: 'when-to-service-your-vehicle', title: 'When should you service your vehicle?', image: workshop, summary: 'How mileage, driving conditions and the manufacturer’s schedule affect service timing.', body: 'Start with the service schedule in your owner’s manual. Check both time and mileage, and keep a record of the last service and the work performed. Share your driving conditions and service history when requesting an appointment.' },
  { slug: 'dashboard-warning-lights', title: 'What to tell the workshop about a warning light', image: diagnostics, summary: 'The details that help a technician investigate an intermittent fault.', body: 'Note the warning symbol, when it appeared, and any changes in how the vehicle ran. Check the owner’s manual for the symbol and its guidance. A diagnostic code can guide the investigation, and further checks may be needed to identify the cause.' },
  { slug: 'what-to-bring-for-a-service', title: 'Preparing for a workshop visit', image: exterior, summary: 'What to bring and what to note before you arrive.', body: 'Bring your service records and note your current mileage. If you have noticed a noise or vibration, write down when it happens. Ask about the inspection scope and how the workshop will contact you if it finds additional work.' },
];

export function useWorkshopMotion(enabled) {
  useEffect(() => {
    if (!enabled || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const elements = [...document.querySelectorAll('.auto-site [data-reveal]')];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -28px 0px' });
    for (const element of elements) {
      if (element.getBoundingClientRect().top < innerHeight - 28) {
        element.classList.remove('reveal-ready');
        continue;
      }
      element.classList.add('reveal-ready');
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [enabled]);
}

function useVisibleCount(value) {
  const ref = useRef(null);
  const [count, setCount] = useState(value);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      setCount(0);
      if (!entry.isIntersecting) return;
      const start = performance.now();
      function animate(now) {
        const proportion = Math.min((now - start) / 850, 1);
        setCount(Math.round(value * (1 - (1 - proportion) ** 3)));
        if (proportion < 1) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }, { rootMargin: '0px 0px -18px 0px' });
    observer.observe(ref.current);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return [ref, count];
}

function Count({ value }) {
  const [ref, count] = useVisibleCount(value);
  return <strong ref={ref} aria-label={String(value)}>{count}</strong>;
}

export function Highlights({ vehicles, services, gallery }) {
  return <section className="workshop-stats" aria-label="Workshop at a glance">
    <div className="container workshop-stat-grid" data-reveal>
      {[[vehicles, 'Vehicle types'], [services, 'Services listed'], [gallery, 'Gallery entries']].map(([value, label]) =>
        <div key={label}><Count value={value} /><span>{label}</span></div>)}
    </div>
  </section>;
}

function Heading({ label, title }) {
  return <header className="workshop-heading" data-reveal><div className="eyebrow">{label}</div><h2 className="display-heading">{title}</h2></header>;
}

const steps = [
  ['Request a service', 'Share your vehicle type, model, mileage and the issue you noticed.'],
  ['Inspection and diagnosis', 'The workshop checks the relevant components and discusses the findings with you.'],
  ['Service and repairs', 'Agreed work is carried out according to the vehicle’s requirements.'],
  ['Final checks and handover', 'Review the completed work and discuss what to monitor or schedule next.'],
];

function Cards({ label, title, items, id }) {
  return <section id={id} className="section-pad workshop-cards"><div className="container">
    <Heading label={label} title={title} />
    <div className="row g-4">{items.map(([name, copy], index) => <article className="col-md" key={name} data-reveal style={{ '--delay': Math.min(index, 4) * 70 + 'ms' }}>
      <div className="workshop-card"><h3>{name}</h3><p>{copy}</p></div>
    </article>)}</div>
  </div></section>;
}

const valuesSteps = [
  ['Listen & Inspect', 'Start with your symptoms and service history.'],
  ['Explain & Agree', 'Discuss findings and approve the work before it starts.'],
  ['Check & Hand Over', 'Review the completed work and any follow-up checks.'],
];

function ValueStep({ title, description, stage }) {
  const [ref, count] = useVisibleCount(Math.round(stage * 100 / valuesSteps.length));
  return <li className="value-step" ref={ref}>
    <div className="value-step-heading"><strong>{title}</strong><span>Step {stage} of {valuesSteps.length}</span></div>
    <p>{description}</p>
    <div className="value-track" aria-hidden="true"><span style={{ transform: `scaleX(${count / 100})` }} /></div>
  </li>;
}

export function Values() {
  return <section id="values" className="section-pad workshop-values"><div className="container values-layout">
    <div className="values-media" data-reveal="left">
      <div className="workshop-image-reveal"><img className="about-photo" src={diagnostics} alt="Mechanic using a diagnostic tool to inspect an engine" loading="lazy" /></div>
      <span className="values-stamp" aria-hidden="true">
        <svg viewBox="0 0 120 120" className="values-stamp-text">
          <defs><path id="values-stamp-circle" d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0" /></defs>
          <text><textPath href="#values-stamp-circle" textLength="262">DYNAMIC AUTOLAB • VEHICLE CARE • DYNAMIC AUTOLAB • VEHICLE CARE • </textPath></text>
        </svg>
        <span>↗</span>
      </span>
      <div className="values-media-label"><Count value={valuesSteps.length} /><span>Steps in our service approach</span></div>
    </div>
    <div data-reveal="right">
      <Heading label="Our Core Values" title="Clear communication. Careful workmanship." />
      <p className="section-copy">We explain what we find, agree on the work with you, and help you plan your next service.</p>
      <ol className="value-steps">{valuesSteps.map(([title, description], index) => <ValueStep key={title} {...{ title, description, stage: index + 1 }} />)}</ol>
      <a className="auto-button" href="/contact">Get in Touch ↗</a>
    </div>
  </div></section>;
}

export function Timeline() {
  return <section id="service-process" className="section-pad workshop-timeline"><div className="container">
    <Heading label="Your Service Journey" title="From booking to handover" />
    <ol className="workshop-steps">{steps.map(([name, copy], index) => <li key={name} data-reveal style={{ '--delay': index * 65 + 'ms' }}>
      <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div><h3>{name}</h3><p>{copy}</p></div>
    </li>)}</ol>
  </div></section>;
}

export function Technical() {
  return <section id="workshop-standards" className="section-pad workshop-split"><div className="container"><div className="row gx-4 gy-4 align-items-center">
    <div className="col-lg-6" data-reveal="left"><div className="workshop-image-reveal"><img className="about-photo" src={diagnostics} alt="Mechanic inspecting a car engine" loading="lazy" /></div></div>
    <div className="col-lg-6" data-reveal="right"><div className="eyebrow">Workshop Standards</div><h2 className="display-heading">Understanding the fault before starting repairs</h2>
      <p className="section-copy">A warning light, unusual sound or intermittent fault can have several causes. We start with the symptoms, check the relevant systems and discuss which work makes sense.</p>
      <ul className="check-list"><li>Review service history and symptoms</li><li>Carry out visual and diagnostic checks</li><li>Explain findings and next steps</li></ul>
    </div>
  </div></div></section>;
}

export function WhatWeDo() {
  return <Cards id="what-we-do" label="What We Do" title="Maintenance and repairs for everyday vehicles" items={[
    ['Preventive maintenance', 'Service intervals, fluids, filters and regular wear checks.'],
    ['Diagnostics and repairs', 'Checks for warning lights, starting problems, unusual noises and handling changes.'],
  ]} />;
}

const tourImages = [
  [exterior, 'Vehicle arriving for workshop service'],
  [workshop, 'Vehicle inspection on a workshop lift'],
  [diagnostics, 'Mechanic checking an engine with a diagnostic tool'],
];

export function WorkshopStory({ videos = [] }) {
  const dialog = useRef(null);
  const [slide, setSlide] = useState(0);
  const [opening, setOpening] = useState(false);
  const items = videos.length ? videos.map((video, index) => [video.video, `Workshop video ${index + 1}`]) : tourImages;
  const go = step => setSlide(index => (index + step + items.length) % items.length);
  function open() { setSlide(0); setOpening(true); dialog.current.showModal(); }
  return <section id="workshop-story" className="section-pad workshop-story" style={{ '--banner': `url(${workshop})` }}>
    <div className="container" data-reveal><div className="eyebrow">Our Workshop</div><h2 className="display-heading">Take a look inside the service bay</h2>
      <button className="auto-button" onClick={open}><span aria-hidden="true">▶</span>{videos.length ? 'Watch Our Workshop' : 'Open Workshop Tour'}</button></div>
    <dialog ref={dialog} className="workshop-dialog" aria-label="Workshop tour" onClose={() => setOpening(false)}
      onKeyDown={event => { if (event.key === 'ArrowLeft') go(-1); if (event.key === 'ArrowRight') go(1); }}>
      <button className="dialog-close" aria-label="Close workshop tour" onClick={() => dialog.current.close()}>✕</button>
      {opening && <div key={slide} className="tour-slide">
        {videos.length ? <video src={items[slide][0]} aria-label={items[slide][1]} controls playsInline autoPlay /> :
          <img src={items[slide][0]} alt={items[slide][1]} />}
        <p>{items[slide][1]}</p>
      </div>}
      {items.length > 1 && <div className="tour-controls"><button onClick={() => go(-1)}>Previous</button><span>{slide + 1} / {items.length}</span><button onClick={() => go(1)}>Next</button></div>}
    </dialog>
  </section>;
}

export function Vision() {
  return <Cards id="vision-mission" label="Vision & Mission" title="Vehicle care owners can plan around" items={[
    ['Our Vision', 'Make workshop visits straightforward for drivers and riders.'],
    ['Our Mission', 'Help owners understand the condition of their vehicle and make informed service decisions.'],
  ]} />;
}

export function ContactBanner() {
  return <section className="section-pad workshop-cta" style={{ '--banner': `url(${exterior})` }}><div className="container" data-reveal>
    <div><div className="eyebrow">Contact DYNAMIC AUTOLAB</div><h2 className="display-heading">Need a service or help with a fault?</h2><p>Tell us what you’ve noticed and request a workshop visit.</p></div>
    <a href="/contact" className="auto-button">Request a Service ↗</a>
  </div></section>;
}

const questions = [
  ['Which vehicles can I bring in?', 'The station accepts cars, SUVs, vans, motorbikes and three-wheelers. Include your make and model in the request.'],
  ['Does submitting the form confirm my booking?', 'The form sends a request. The workshop contacts you to confirm the appointment.'],
  ['What if I do not know which service I need?', 'Choose Other / Not sure and describe the symptoms or any warning lights.'],
  ['What should I bring to the workshop?', 'Bring any service records you have and share your current mileage and the symptoms you noticed.'],
  ['Can I ask for a price before booking?', 'Include the work you have in mind. The workshop can discuss what can be estimated and what requires an inspection.'],
];

export function Faq() {
  return <section id="faqs" className="section-pad workshop-faq"><div className="container">
    <Heading label="Frequently Asked Questions" title="Before your workshop visit" />
    <div className="workshop-questions">{questions.map(([question, answer], index) => <details name="workshop-faq" key={question} open={index === 0} data-reveal>
      <summary>{question}</summary><div className="workshop-answer"><p>{answer}</p></div>
    </details>)}</div>
  </div></section>;
}

export function Guides({ preview }) {
  return <section className="section-pad workshop-guides"><div className="container">
    {preview && <Heading label="Latest Guides" title="Vehicle care advice" />}
    <div className="row g-4">{articles.map((article, index) => <article className="col-md-4" key={article.slug} data-reveal style={{ '--delay': index * 70 + 'ms' }}>
      <a className="service-card" href={'/blog/' + article.slug}><img src={article.image} alt="" loading="lazy" />
        <div className="service-card-copy"><h3>{article.title}</h3><p>{article.summary}</p><span>Read guide ↗</span></div>
      </a>
    </article>)}</div>
  </div></section>;
}

function readReviews() {
  try {
    const entries = JSON.parse(import.meta.env.VITE_STATION_REVIEWS || '[]');
    return Array.isArray(entries) ? entries.filter(entry => entry && typeof entry.name === 'string' && typeof entry.text === 'string') : [];
  } catch {
    return [];
  }
}

const legacyReviews = readReviews();

export function Reviews({ entries }) {
  const reviews = entries ?? legacyReviews;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const multiple = reviews.length > 1;

  useEffect(() => {
    if (!multiple || !playing || hovered) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % reviews.length), 5500);
    return () => window.clearTimeout(timer);
  }, [index, multiple, playing, hovered]);

  function move(step) {
    setPlaying(false);
    setIndex(current => (current + step + reviews.length) % reviews.length);
  }

  return <section className="section-pad workshop-reviews" aria-label="Customer reviews"><div className="container">
    <Heading label="Customer Reviews" title="What customers say" />
    {reviews.length ? <div className="review-card" data-reveal onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div aria-live={playing ? 'off' : 'polite'}>
        <figure key={index} className="tour-slide"><blockquote>{reviews[index].text}</blockquote><figcaption>{reviews[index].name}</figcaption></figure>
      </div>
      {multiple && <div className="review-controls">
        <button type="button" onClick={() => move(-1)} aria-label="Previous review">←</button>
        <span>{index + 1} / {reviews.length}</span>
        <button type="button" onClick={() => setPlaying(current => !current)}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" onClick={() => move(1)} aria-label="Next review">→</button>
      </div>}
    </div> : <p className="section-copy">Customer reviews will appear here once published.</p>}
  </div></section>;
}

export function WorkshopTeam() {
  return <Cards label="Workshop Team" title="Who helps during a workshop visit" items={[
    ['Service reception', 'Takes your appointment request and records the work you would like checked.'],
    ['Technicians', 'Inspect the vehicle, record findings and carry out agreed work.'],
    ['Handover', 'Explains the work completed and what to monitor after the visit.'],
  ]} />;
}

export function Pricing() {
  return <Cards label="Service Estimates" title="What affects the cost of a service" items={[
    ['Vehicle and mileage', 'Service specifications and parts vary by make, model and mileage.'],
    ['Inspection findings', 'The work required depends on the condition of the components and the symptoms reported.'],
    ['Estimate before work', 'Request an estimate with your vehicle details and describe any additional checks you need.'],
  ]} />;
}
