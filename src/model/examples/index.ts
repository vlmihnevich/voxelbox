import type { Example } from "./kit.ts";
import { guardian } from "./guardian.ts";
import { citadel } from "./citadel.ts";
import { falls } from "./falls.ts";
import { obelisk } from "./obelisk.ts";
import { caldera } from "./caldera.ts";
import { shipyard } from "./shipyard.ts";

export type { Example } from "./kit.ts";
export const examples: readonly Example[] = [guardian, citadel, falls, obelisk, caldera, shipyard];
