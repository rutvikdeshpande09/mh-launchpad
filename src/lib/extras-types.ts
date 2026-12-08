// Types that client components can import (extras.ts itself is server-only).
export interface Stats {
  available: boolean;
  views: number;
  shareKit: number;
  copies: number;
  messages: number;
  daily: { day: string; views: number }[];
}
