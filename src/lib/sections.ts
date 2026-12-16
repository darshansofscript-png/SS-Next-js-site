import { ROUTES } from './routes';

/** The top-level section a path belongs to (drives the header's active state). */
export function sectionForPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const route = ROUTES.find((r) => r.path === clean);
  return route ? route.top : '';
}
