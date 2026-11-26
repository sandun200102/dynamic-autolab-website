import { useContext } from 'react';
import { businessName, defaultBusinessName, PublicSettings } from './public-settings.js';

export default function Metadata({ title, description, keywords, image = '/media/hero.webp', schema }) {
  const name = businessName(useContext(PublicSettings));
  const pageTitle = title.replaceAll(defaultBusinessName, () => name);
  const canonical = new URL(location.pathname, location.origin).href;
  const summary = (description || 'Vehicle servicing, diagnostics and repairs at DYNAMIC AUTOLAB.').replaceAll(defaultBusinessName, () => name).slice(0, 155);
  return <>
    <title>{pageTitle}</title>
    <meta name="description" content={summary} />
    {keywords && <meta name="keywords" content={keywords} />}
    <link rel="canonical" href={canonical} />
    <meta property="og:title" content={pageTitle} />
    <meta property="og:description" content={summary} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={new URL(image, location.origin).href} />
    {schema && <script type="application/ld+json">{JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>}
  </>;
}
