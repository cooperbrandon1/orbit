/** The day it is where this runs. In UTC, an evening west of London would already be tomorrow. */
export const today = (now = new Date()): string => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
