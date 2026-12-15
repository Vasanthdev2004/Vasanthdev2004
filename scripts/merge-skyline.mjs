// The skyline is a chart. One building represents a UTC month, one lit window a merge.
const palettes = {
  dark: {
    sky: ['#030a24', '#0b276f', '#1663d9', '#84d8ff', '#fcb264'],
    moon: '#fff8d7',
    halo: '#91d9ff',
    cloud: '#133f9d',
    rim: '#78c6ff',
    hill: '#1b59ab',
    far: '#133779',
    block: '#0b215a',
    light: '#4388e2',
    wall: '#061334',
    edge: '#071d46',
    shade: '#030b23',
    roof: '#416cba',
    ground: '#03081c',
    glass: '#0d2652',
    ink: '#f7fbff',
    secondary: '#accbff',
    legend: '#bfd8ff',
    key: '#ffca70',
    ear: '#75c9ff',
  },
  light: {
    sky: ['#a9dcff', '#d3e9fd', '#ffdaac', '#ff946a', '#ff8755'],
    moon: '#fffde0',
    halo: '#fff7ac',
    cloud: '#fff5db',
    rim: '#ffffff',
    hill: '#978290',
    far: '#526e9c',
    block: '#314e81',
    light: '#c6dded',
    wall: '#12315b',
    edge: '#264875',
    shade: '#101f41',
    roof: '#648ac0',
    ground: '#091731',
    glass: '#204170',
    ink: '#091a39',
    secondary: '#b5d1f9',
    legend: '#213f65',
    key: '#e85c18',
    ear: '#ffc792',
  },
};

const W = 480;
const floorHeight = 6;
const maxFloors = 14;
const base = 156;
const bottom = 201;
const rect = (x, y, w, h, color, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"${extra}/>`;
const path = (d, color, extra = '') => `<path d="${d}" fill="${color}"${extra}/>`;
const pixel = (x, y, w = 1, h = 1) => `M${x} ${y}h${w}v${h}h-${w}Z`;
const text = (x, y, label, size, color, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}"${extra}>${label}</text>`;

function random(seed) {
  return (max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * max);
  };
}

// The latest nine months fit across the narrowest profile. The linked table keeps the full history.
export function chartMonths(summary) {
  return summary.months.slice(-9);
}

function atmosphere(c, day, offset, mobile) {
  const rng = random(513);
  const parts = [];
  const stars = ['', '', ''];
  const sunX = mobile ? 370 : 322,
    sunY = mobile ? 25 : 38;
  parts.push(rect(0, -offset, W, base + offset, 'url(#sky)'));
  if (!day) {
    for (let i = 0; i < 214; i++) {
      const x = rng(480),
        y = rng(93 + offset) - offset;
      if ((x < (mobile ? 350 : 254) && y < 48) || Math.hypot(x - sunX, y - sunY) < 24) continue;
      stars[i % 3] += pixel(x, y);
      if (i % 17 === 0) stars[i % 3] += pixel(x - 1, y, 3) + pixel(x, y - 2, 1, 5);
    }
    stars.forEach((d, i) => parts.push(path(d, ['#60a7fa', '#f8feff', '#9ae4ff'][i], ` class="stars s${i}"`)));
  }
  parts.push(`<circle cx="${sunX}" cy="${sunY}" r="76" fill="url(#halo)"/>`);
  // A stepped edge keeps the moon at the same resolution as the windows.
  const radius = day ? 20 : 15;
  let disk = '';
  for (let y = -radius; y < radius; y++) {
    const dx = Math.round(Math.sqrt(radius ** 2 - (y + 0.5) ** 2));
    const cut = day ? -dx : -Math.round(Math.sqrt(Math.max(0, radius ** 2 - (y + 6.5) ** 2))) + 7;
    const end = !day && y < radius - 6 ? Math.min(dx, cut) : dx;
    if (end > -dx) disk += pixel(sunX - dx, sunY + y, end + dx);
  }
  parts.push(path(disk, c.moon));
  if (day) {
    const birds = [pixel(0, 1, 2), pixel(2, 2, 2), pixel(4, 1, 2), pixel(6, 0, 2)].join('');
    parts.push('<g class="birds">');
    for (const [x, y] of [
      [sunX + 35, sunY - 10],
      [sunX + 48, sunY - 14],
      [sunX + 47, sunY - 4],
    ]) {
      parts.push(path(birds, c.edge, ` transform="translate(${x} ${y})"`));
    }
    parts.push('</g>');
  } else {
    parts.push(`<g transform="translate(${sunX + 128} ${sunY - 37})">
      <g class="meteor" opacity="0">
        <path d="M0 0L51 -19L5 0H0Z" fill="url(#trail)"/>
        <path fill="#fff9d6" d="M0 -1h3v2h-3Z"/>
      </g>
    </g>`);
  }
  for (const [x, y, length, height] of [
    [-18, 74, 105, 8],
    [188, 65, 96, 9],
    [215, 78, 128, 7],
    [340, 57, 166, 11],
    [382, 77, 111, 6],
    [112, 90, 108, 8],
  ]) {
    let d = `M${x} ${y}`;
    let h = 0;
    for (let j = 0; j < length; j += 3) {
      const next = Math.round(
        Math.sin((j / length) * Math.PI) *
          (height * 0.63 + rng(3) + Math.sin(j / 10) * 3 + Math.cos(j / 4) * 1.5),
      );
      if (next !== h) d += 'V' + (y - next);
      d += 'h3';
      h = next;
    }
    parts.push(
      path(d + 'V' + (y + 1) + 'H' + x + 'Z', c.cloud, ' opacity=".67"'),
      `<path d="${d}" stroke="${c.rim}" stroke-width=".8" fill="none" opacity=".82"/>`,
      path(
        pixel(x + 7, y + 3, Math.floor(length * 0.4)) + pixel(x + length - 12, y + 2, 16),
        c.rim,
        ' opacity=".54"',
      ),
    );
  }
  const streamers = [
    [3, 89, 31],
    [49, 82, 8],
    [185, 68, 23],
    [230, 73, 60],
    [281, 69, 20],
    [322, 70, 39],
    [337, 67, 61],
    [372, 49, 22],
    [424, 64, 42],
  ];
  parts.push(path(streamers.map(([x, y, w]) => pixel(x, y, w)).join(''), c.rim, ' opacity=".55"'));
  let hills = 'M0 149';
  for (let x = 0; x <= W; x += 2) {
    const y = Math.round(104 + Math.cos(x / 29) * 11 + Math.sin(x / 14) * 4 + rng(3));
    hills += 'V' + y + 'h2';
  }
  parts.push(path(hills + 'V156H0Z', c.hill));
  for (const [layer, color] of [c.far, c.block].entries()) {
    let blocks = '',
      cuts = '';
    for (let x = -4; x < W;) {
      const height = (layer ? 17 : 37) + rng(27),
        w = 5 + rng(11),
        y = base - height;
      blocks += pixel(x, y, w, height) + pixel(x + 2, y - 2, w - 4, 2);
      if (!rng(4)) blocks += pixel(x + 2, y - 9, 1, 9);
      for (let j = 0; j < 11; j++) cuts += pixel(x + rng(w - 2), y + rng(height), 1 + rng(2));
      x += w + rng(3);
    }
    parts.push(path(blocks, color), path(cuts, c.light, ' opacity=".44"'));
  }
  return parts.join('\n');
}

function rooftop(index, x, y, w, c) {
  let dark = pixel(x - 1, y, w + 2, 2) + pixel(x + 1, y - 2, w - 2, 2);
  let rim = pixel(x - 1, y, w + 2) + pixel(x + 1, y - 2, w - 2);
  const pos = x + 5;
  switch (index % 6) {
    case 0:
      dark += pixel(pos, y - 8, 13, 6) + pixel(pos + 2, y - 11, 5, 4) + pixel(pos + 9, y - 23, 1, 17);
      rim +=
        pixel(pos, y - 8, 13) +
        pixel(pos + 2, y - 11, 5) +
        pixel(pos + 5, y - 20, 10) +
        pixel(pos + 7, y - 17, 8);
      break;
    case 1:
      dark += pixel(pos + 7, y - 7, w - 16, 6) + pixel(pos + 12, y - 9, 5, 2);
      rim += pixel(pos + 7, y - 7, w - 16) + pixel(pos + 12, y - 9, 5);
      for (let j = 9; j < w - 12; j += 2) rim += pixel(pos + j, y - 5, 1, 2);
      break;
    case 2:
      dark += pixel(x + 4, y - 6, w - 8, 6) + pixel(x + 8, y - 10, w - 16, 4) + pixel(x + 11, y - 13, 7, 4);
      rim += pixel(x + 4, y - 6, w - 8) + pixel(x + 8, y - 10, w - 16) + pixel(x + 11, y - 13, 7);
      break;
    case 3:
      dark +=
        pixel(pos + 7, y - 16, 13, 11) +
        pixel(pos + 6, y - 15, 15, 1) +
        pixel(pos + 10, y - 18, 7, 2) +
        pixel(pos + 8, y - 6, 2, 5) +
        pixel(pos + 17, y - 6, 2, 5);
      rim +=
        pixel(pos + 10, y - 18, 7) +
        pixel(pos + 8, y - 15, 1, 9) +
        pixel(pos + 6, y - 13, 15) +
        pixel(pos + 6, y - 8, 15);
      break;
    case 4:
      for (let j = 1; j < w; j += 5) dark += pixel(x + j, y - 7, 1, 6);
      dark += pixel(x, y - 7, w, 1) + pixel(pos + 3, y - 12, 10, 11);
      rim += pixel(pos + 3, y - 12, 10) + pixel(x, y - 7, w);
      break;
    case 5:
      dark += pixel(x + 4, y - 5, w - 10, 4) + pixel(x + w - 14, y - 11, 6, 6) + pixel(x + 6, y - 22, 1, 18);
      rim += pixel(x + 4, y - 5, w - 10) + pixel(x + w - 14, y - 11, 6) + pixel(x + 2, y - 19, 10);
      break;
  }
  return path(dark, c.shade) + path(rim, c.roof);
}

// The facade style varies by street address. The six-pixel floor pitch and
// three-by-four windows stay constant, so one merge has the same weight everywhere.
function layout(months) {
  const pitch = 450 / months.length;
  return months.map((item, i) => {
    const center = Math.round(15 + pitch * (i + 0.5));
    const cols = Math.max(Math.min(8, Math.ceil(item.count / 13)), [6, 5, 8, 7, 6, 5, 6, 5, 6][i]);
    const minimum = [5, 4, 5, 4, 5, 6, 5, 4, 3][i];
    // Let a particularly busy month expand the canvas rather than losing windows.
    const floors = Math.max(
      minimum,
      Math.ceil(item.count / cols),
      Math.min(maxFloors, Math.ceil(item.count / (cols * 0.76))),
    );
    const dx = Math.min(i % 2 ? 6 : 7, Math.floor(42 / cols));
    const w = cols * dx + 2,
      x = center - Math.round(w / 2),
      y = base - floors * floorHeight - 7;
    return { item, cols, floors, dx, w, x, y, center };
  });
}

function building(c, facade, i, last) {
  const rng = random(240 + 100 * i);
  const { item, cols, floors, dx, w, x, y } = facade;
  const dy = floorHeight;
  const edge = 4,
    left = i < 6;
  const side = left ? x + w : x - edge;
  const wall =
    rect(x, y, w, base - y, c.wall) +
    rect(side, y + 1, edge, base - y - 1, c.edge) +
    rect(side + (left ? 0 : edge - 1), y + 1, 1, base - y - 1, c.roof);
  // Seed each facade separately so a new merge only changes its own building.
  const order = Array.from({ length: cols * floors }, (_, j) => j);
  for (let j = order.length - 1; j > 0; j--) {
    const k = rng(j + 1);
    [order[j], order[k]] = [order[k], order[j]];
  }
  let trim = '',
    relief = '';
  for (let r = 0; r < floors; r++) {
    trim += pixel(side, y + 3 + r * dy, edge, 1);
    if (i % 2 === 0) trim += pixel(x, y + 2 + r * dy, w, 1);
    if (i % 3 === 1 && (r + 1) % 2 === 0) relief += pixel(x - 1, y + 7 + r * dy, w + 2, 1);
  }
  for (let j = 1; j < cols; j++) {
    if (i % 2 === 0) relief += pixel(x + j * dx, y + 2, 1, floors * dy);
  }
  let glass = '',
    lights = '';
  order.forEach((cell, j) => {
    const wx = x + Math.floor(dx / 2) + (cell % cols) * dx,
      wy = y + 3 + Math.floor(cell / cols) * dy;
    if (j >= item.count) glass += pixel(wx, wy, 3, 4);
    else lights += `<use href="#lamp${rng(3)}" x="${wx}" y="${wy}"/>`;
  });
  const roof = rooftop(last ? 1 : i, x, y, w, c);
  const ambient = rect(
    x,
    y + 2,
    w,
    base - y - 2,
    'url(#warmth)',
    ` opacity="${Math.min(0.14, item.count * 0.0025)}"`,
  );
  return (
    `<g data-month="${item.label}" data-merges="${item.count}">` +
    wall +
    roof +
    path(trim, c.shade) +
    (relief ? path(relief, c.edge) : '') +
    (glass ? path(glass, c.glass) : '') +
    ambient +
    '<g class="windows">' +
    lights +
    '</g></g>'
  );
}

function powerLines(c) {
  return `<g fill="${c.ground}">
    <path d="M64 147V74H66V147ZM62 76h6v1h-6ZM6 156V65H9V156ZM0 70h15v2H0ZM0 79h15v2H0ZM2 68h2v3H2ZM11 67h2v4h-2ZM2 76h2v3H2ZM11 75h2v4h-2Z"/>
    <path d="M7 70Q26 85 65 76M7 79Q32 89 65 76M7 71Q31 98 65 76M7 71L-12 82M7 79L-13 87" stroke="${c.ground}" fill="none" stroke-width=".85"/>
    <path d="M471 156V52H474V156ZM466 67h14v2h-14ZM464 59h16v2h-16Z"/>
    <path d="M466 56h2v4h-2ZM476 56h2v4h-2ZM392 126V69H394V126ZM390 71h6v2h-6Z"/>
    <path d="M393 72Q447 84 473 58L485 56M393 72Q434 93 473 66L485 67M393 72Q447 91 473 68L485 69" stroke="${c.ground}" fill="none" stroke-width=".85"/>
  </g>`;
}

function cat(c, last) {
  // On the ventilation unit, above the last row of windows.
  return `<g fill="${c.ground}" transform="translate(${last.center + 10} ${last.y - 42}) scale(-1.4 1.4)">
      <path d="M1 25v-4h1v-4h1v-2h1v-2h1v-2h-1V8H3V2h1v1h1v1h2v1h4V4h1V3h1V2h1v7h1v1h-1v2h-2v1h-1v2h1v2h1v4h1v3h2v1Z"/>
      <path d="M12 3h1v1h-1ZM13 2h1v5h-1ZM14 8h1v2h-1ZM13 10h1v1h-1ZM12 11h1v1h-1ZM11 12h1v3h-1ZM12 15h1v2h-1ZM13 17h1v4h-1ZM14 21h1v3h-1Z" fill="${c.ear}"/>
      <path fill="#f6985d" d="M5 13h6v1h-6Z"/>
      <path class="tail" d="M3 23v2H-6v1H-8v1H-12v-1H-14v-2H-15v-2H-16v-3h2v1h1v2h1v2h3v-1z"/>
    </g>`;
}

export function renderSvg(summary, theme, mobile = false) {
  const c = palettes[theme];
  if (!Object.hasOwn(palettes, theme)) throw new Error('Unknown theme.');
  const months = chartMonths(summary);
  const count = months.reduce((total, month) => total + month.count, 0);
  const facades = layout(months);
  const peak = Math.max(...facades.map((f) => f.floors));
  const offset = (mobile ? 38 : 7) + Math.max(0, peak - maxFloors) * floorHeight;
  const height = bottom + offset + (mobile ? 17 : 0);
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${height * 3}" viewBox="0 0 ${W} ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">${count} public Twigpine pull requests merged</title>`,
    `<desc id="description">One lit window for each of my public pull requests merged at Twigpine through ${summary.snapshot}. ${months.map((m) => m.label + ' ' + m.count).join(', ')}.</desc>`,
    `<defs>
      <clipPath id="bounds"><rect width="${W}" height="${height}" rx="8"/></clipPath>
      <linearGradient id="sky" x2="0" y2="1">${c.sky.map((color, i) => `<stop offset="${[0, 0.31, 0.52, 0.68, 0.86][i]}" stop-color="${color}"/>`).join('')}</linearGradient>
      <radialGradient id="halo"><stop stop-color="${c.halo}" stop-opacity=".7"/><stop offset=".4" stop-color="${c.halo}" stop-opacity=".22"/><stop offset="1" stop-color="${c.halo}" stop-opacity="0"/></radialGradient>
      ${['#fffed2', '#ffe298', '#ffc668']
        .map(
          (color, i) => `<g id="lamp${i}">
        <rect x="-1" y="-1" width="5" height="6" fill="#ff9d32" opacity=".19"/>
        <rect width="3" height="4" fill="${color}"/>
        <rect width="3" height="1" y="3" fill="${['#ffda6b', '#ffae44', '#ff8139'][i]}"/>
      </g>`,
        )
        .join('')}
      <linearGradient id="warmth" x2="0" y2="1"><stop stop-color="#ffac31" stop-opacity=".1"/><stop offset=".65" stop-color="#ff7930"/><stop offset="1" stop-color="#fe5c21" stop-opacity=".4"/></linearGradient>
      <linearGradient id="trail"><stop stop-color="#fff6bc"/><stop offset="1" stop-color="#9fcfff" stop-opacity="0"/></linearGradient>
    </defs>
    <style>
      text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
      .s0{opacity:.75}.s2{opacity:.63}
      @media (prefers-reduced-motion:no-preference){
        .birds{animation:glide 7s ease-in-out infinite alternate}
        .meteor{animation:fall 11s ease-out -3s infinite}
        .stars{animation:glint 3.8s ease-in-out infinite alternate}
        .s1{animation-delay:-1.3s}.s2{animation-delay:-2.7s}
        .tail{transform-origin:0 24px;animation:sway 4s steps(6) infinite}
      }
      @keyframes glide{from{transform:translate(7px,-1px)}to{transform:translate(-12px,2px)}}
      @keyframes fall{0%,41%{opacity:0;transform:translate(15px,-6px)}43%{opacity:1}51%,100%{opacity:0;transform:translate(-90px,34px)}}
      @keyframes glint{from{opacity:.43}to{opacity:1}}
      @keyframes sway{0%,25%,75%,100%{transform:rotate(0deg)}47%,56%{transform:rotate(25deg)}}
    </style>
    <g clip-path="url(#bounds)">`,
    rect(0, 0, W, height, c.ground),
    `<g shape-rendering="crispEdges" transform="translate(0 ${offset})">`,
    atmosphere(c, theme === 'light', offset, mobile),
    powerLines(c),
  ];
  facades.forEach((facade, i) => parts.push(building(c, facade, i, i === facades.length - 1)));
  parts.push(cat(c, facades.at(-1)), rect(0, base - 4, W, 4, c.ground), '</g>');
  parts.push(`<g transform="${mobile ? 'translate(-6 3) scale(1.5)' : 'translate(0 2)'}">`);
  parts.push(
    text(
      17,
      44,
      count,
      Math.min(39, Math.floor(117 / String(count).length)),
      c.ink,
      ' font-weight="700" letter-spacing="-2"',
    ),
  );
  parts.push(text(89, 28, 'pull requests merged', 14.6, c.ink, ' font-weight="650"'));
  parts.push(rect(89, 35, 8, 10, c.shade), rect(90, 36, 6, 8, c.key), rect(90, 36, 6, 3, '#fff2b6'));
  parts.push(text(101, 44, 'One lit window per PR', 11.5, c.legend), '</g>');
  facades.forEach(({ center, item: { label, count } }) => {
    parts.push(
      text(
        center,
        base + offset + (mobile ? 19 : 14),
        label,
        mobile ? 18 : 10.5,
        c.secondary,
        ' text-anchor="middle"',
      ),
    );
    parts.push(
      text(
        center,
        base + offset + (mobile ? 44 : 32),
        count,
        mobile ? 22 : 13.5,
        '#fff',
        ' font-weight="600" text-anchor="middle"',
      ),
    );
  });
  parts.push('</g></svg>');
  return parts.join('\n') + '\n';
}
