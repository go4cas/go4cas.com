// The values' icons: one outline set on a 48x48 grid, coloured by the text
// around them. Each `id` in content/<world>/values.md picks one, and its opening
// animation (assets/css/values.css). Parts that move on their own carry a class.

const LOOP = "M39 24a15 15 0 1 1-4.4-10.6M35 5v8.6h-8.6";
const RIGHT_PAGE = "M24 14c4-3.5 9.5-4.5 17-4.5v26c-7.5 0-13 1-17 4.5z";

const PARTS = {
  "move-fast": `<path d="M11 10l14 14-14 14M23 10l14 14-14 14"/>`,
  // Two wobbly attempts, hidden at rest, then the clean loop.
  "iterate-often": `<path class="try try--1" pathLength="1" d="M41 25c2 8-6 16-15 13-5-2-9 0-13-5C7 26 6 16 14 11c5-3 7 0 12-3 4-1 8 2 11 5M38 3l-1 11-11-4"/><path class="try try--2" pathLength="1" d="M38 23c2 8-5 16-14 16S8 32 9 23 17 8 25 9s8 3 10 6M34 6l1 8-8 1"/><path class="clean" pathLength="1" d="${LOOP}"/>`,
  "innovate-early": `<path d="M16 32L36 12M13 28.8l5-12M19.2 35l12-5M9.3 29l.4-9M19 38.7l9-.4M21 9h.01M39 27h.01M42 6h.01"/>`,
  "stay-simple": `<path d="M24 7v34"/>`,
  "spend-smart": `<circle cx="24" cy="24" r="17"/><path d="M29.5 19.6c-.8-2.1-2.9-3.4-5.5-3.4-3.1 0-5.5 1.6-5.5 3.9s2.1 3.4 5.5 3.9 5.5 1.7 5.5 3.9-2.4 3.9-5.5 3.9c-2.6 0-4.7-1.3-5.5-3.4M24 12.8v22.4"/>`,
  "show-proof": `<circle cx="21" cy="21" r="14"/><path d="M31 31l11 11M15 21.5l4.2 4.2 7.8-8.4"/>`,
  "serve-users": `<g class="figure"><circle cx="24" cy="11" r="5"/><path d="M24 16v14M13 22h22M24 30l-8 12M24 30l8 12"/></g>`,
  "automate-chores": `<g class="gear"><path d="M20.5 11.3L21.0 6.3L27.0 6.3L27.5 11.3A13.2 13.2 0 0 1 30.5 12.5L34.4 9.3L38.7 13.6L35.5 17.5A13.2 13.2 0 0 1 36.7 20.5L41.7 21.0L41.7 27.0L36.7 27.5A13.2 13.2 0 0 1 35.5 30.5L38.7 34.4L34.4 38.7L30.5 35.5A13.2 13.2 0 0 1 27.5 36.7L27.0 41.7L21.0 41.7L20.5 36.7A13.2 13.2 0 0 1 17.5 35.5L13.6 38.7L9.3 34.4L12.5 30.5A13.2 13.2 0 0 1 11.3 27.5L6.3 27.0L6.3 21.0L11.3 20.5A13.2 13.2 0 0 1 12.5 17.5L9.3 13.6L13.6 9.3L17.5 12.5A13.2 13.2 0 0 1 20.5 11.3Z"/><circle cx="24" cy="24" r="5.5"/></g>`,
  "sweat-details": `<path d="M14 9h20l8 11-18 20L6 20zM6 20h36M24 9l-7 11 7 20 7-20z"/>`,
  // Two loose pages lie on the right-hand one and turn over the spine.
  "keep-learning": `<path d="M24 14c-4-3.5-9.5-4.5-17-4.5v26c7.5 0 13 1 17 4.5 4-3.5 9.5-4.5 17-4.5v-26c-7.5 0-13 1-17 4.5zM24 14v26"/><path class="leaf leaf--1" d="${RIGHT_PAGE}"/><path class="leaf leaf--2" d="${RIGHT_PAGE}"/>`,
};

export type ValueId = keyof typeof PARTS;
export const VALUE_IDS = Object.keys(PARTS) as ValueId[];

/** The easter egg, in the same style: a cracked egg whose top lifts off. */
const CRACK = "M10.2 25l5.6 4 5.5-4.5 5.4 4.5 5.5-4.5 5.6.5";
export const EGG_ICON = `<svg class="egg__icon" viewBox="0 0 48 48" aria-hidden="true"><g class="egg__top"><path d="M10.2 25C11 16 17 6 24 6s13 10 13.8 19"/><path d="${CRACK}"/></g><path d="M10.2 25c-1 10 5 17 13.8 17s14.8-7 13.8-17"/><path d="${CRACK}"/></svg>`;

export const valueIcon = (id: ValueId) => `<svg class="value__icon" viewBox="0 0 48 48" aria-hidden="true">${PARTS[id]}</svg>`;
