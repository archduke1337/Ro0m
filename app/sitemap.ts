import type { MetadataRoute } from 'next';

const getBaseUrl = () => {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (!configuredBaseUrl) return 'http://localhost:3000';

  return configuredBaseUrl.replace(/\/$/, '');
};

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const routes = [
    { path: '/sign-in', priority: 0.6 },
    { path: '/sign-up', priority: 0.6 },
  ];

  return routes.map(({ path, priority }) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority,
  }));
}
