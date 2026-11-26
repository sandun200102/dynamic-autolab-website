export const resources = {
  categories: { label: 'Gallery Categories', text: ['name', 'slug'], required: 'name' },
  projects: {
    label: 'Workshop Gallery', required: 'title',
    text: ['title', 'slug', 'short_description', 'description'],
    numbers: ['category_id', 'sort_order'], flags: ['is_featured'],
    media: { cover_image: 'image' },
  },
  services: {
    label: 'Services', required: 'title',
    text: ['title', 'slug', 'number', 'card_text', 'intro', 'meta_description', 'keywords'],
    numbers: ['sort_order'], flags: ['is_active'],
    media: { image: 'image', hero_image: 'image' },
  },
  hero_videos: {
    label: 'Hero Video & Text',
    text: ['eyebrow', 'headline', 'description'],
    textLimits: { eyebrow: 48, headline: 110, description: 200 },
    numbers: ['sort_order'], flags: ['is_active'],
    media: { video: 'video' },
  },
  vehicle_strip_images: {
    label: 'Vehicle Strip Images', required: 'title',
    text: ['title'], textLimits: { title: 100 },
    numbers: ['sort_order'], flags: ['is_active'], media: { image: 'image' },
  },
  customer_reviews: {
    label: 'Customer Reviews', required: 'name',
    text: ['name', 'text'], textLimits: { name: 100, text: 2000 },
    numbers: ['sort_order'], flags: ['is_active'],
  },
  project_images: {
    label: 'Project Images', required: 'image',
    numbers: ['project_id', 'sort_order'], media: { image: 'image' },
  },
  project_videos: {
    label: 'Project Videos', required: 'video',
    numbers: ['project_id', 'sort_order'], media: { video: 'video' },
  },
};

export const siteSettings = {
  label: 'Website Settings',
  text: ['business_name', 'tagline', 'phone', 'email', 'address', 'hours', 'facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'],
  textLimits: { business_name: 80, tagline: 100, phone: 40, email: 254, address: 400, hours: 200,
    facebook: 500, instagram: 500, tiktok: 500, youtube: 500, whatsapp: 500 },
  media: { logo: 'image' },
};

export const bookingStatuses = { new: 'New', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };

export const publishedTables = Object.keys(resources);
