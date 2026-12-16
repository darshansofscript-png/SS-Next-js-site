import 'react';

declare module 'react' {
  /* Allow CSS custom properties (e.g. --ar, --i, --d) in style objects. */
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}

declare module '*.css';
