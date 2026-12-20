// 24-unit line icons share the same geometry in the toolbar and keyboard guide.
const paths = {
  explore: '<circle cx="12" cy="12" r="8.8"/><path d="m16 8-2.3 5.7L8 16l2.3-5.7Z"/>',
  well: '<path d="M2 5q5 0 7.5 11.5Q12 23 14.5 16.5 17 5 22 5M3 8q9 4 18 0M7 12q5 3 10 0M9 16q3 2 6 0M12 19V6"/><ellipse cx="12" cy="5" rx="10" ry="2.6"/>',
  tour: '<circle cx="5" cy="17" r="2.5"/><circle cx="19" cy="7" r="2.5"/><path d="M7.5 17H15a2.5 2.5 0 0 0 0-5H8a2.5 2.5 0 0 1 0-5h8.5"/>',
  lab: '<path d="M8 3h8M10 3v6L4 19q-.8 2 1.8 2h12.4q2.6 0 1.8-2L14 9V3M7 14h10"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4.1"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3ZM16.5 10l4.5 4.5M21 10l-4.5 4.5"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m2.7-9q6 6 0 12"/>',
  clean: '<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  enter: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  exit: '<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>',
  home: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  play: '<path d="M7 4.5 19 12 7 19.5Z" fill="currentColor"/>',
  pause: '<path stroke-width="3.6" d="M8.4 5.6v12.8m7.2-12.8v12.8"/>',
  reverse: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v5l3 2"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  next: '<path d="M4 5.5 14 12 4 18.5ZM18 5v14"/>',
  prev: '<path d="M20 5.5 10 12l10 6.5ZM6 5v14"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M7 14h2m3 0h2m-7 3h2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4.1 2.5Q12 12.2 12 14m0 2.8h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 7.5h.01"/>',
  orbit: '<circle cx="12" cy="12" r="5.5"/><ellipse cx="12" cy="12" rx="11" ry="3.5" transform="rotate(-35 12 12)"/>',
  chart: '<path d="M4 19V9m5 10V4m6 15v-7m5 7V6"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  launch: '<path d="M9 15 6 12l6-6q4-4 9-3 1 5-3 9l-6 6ZM6 12l-4-1 4-4h5m1 11 1 4 4-4v-5M3 21l4-4"/><circle cx="15.5" cy="8.5" r="1.4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  measure: '<path d="m3 15 12-12 6 6-12 12ZM7 11l3 3m0-6 2 2m1-5 3 3"/>',
};

export type Icon = keyof typeof paths;
export function icon(name: Icon): string {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
}

export function tool(id: string, glyph: Icon, title: string, cls = ''): string {
  return '<button type="button" class="tool ' + cls + '" id="' + id + '" title="' + title + '" aria-label="' + title + '">' + icon(glyph) + '</button>';
}
