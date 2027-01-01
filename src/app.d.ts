import type { Player } from '#lib/server/auth.ts';

declare global {
  namespace App {
    interface Locals {
      player: Player | null;
    }
  }
}

export {};
