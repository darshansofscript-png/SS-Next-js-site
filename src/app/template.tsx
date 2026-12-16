import type { ReactNode } from 'react';
import RouteTransition from '@/components/effects/RouteTransition';

/* Templates re-mount on every navigation, which replays the page-in transition. */
export default function Template({ children }: { children: ReactNode }) {
  return <RouteTransition>{children}</RouteTransition>;
}
