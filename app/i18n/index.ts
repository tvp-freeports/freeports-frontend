// Every user-visible string lives in one messages module per language, so that a translation is
// a new file and never a change to the components. One language today.

import { en } from "./en";

export type Messages = typeof en;

export const locale = "en";
export const t: Messages = en;
