// Wash corner art (FUN-05, docs/FUN-UPGRADES.md): one crisp flat drawing per theme instead of a stretched emoji,
// plus mud splats. Every drawing shares a 200 x 160 viewBox, a dark outline and big friendly eyes.
// zone = where mud may land, in percent of the picture [x0, y0, x1, y1], so the mud sits on the body, not in the air.
(function () {
  const O = '#2b2340';
  const st = (w = 3) => ' stroke="' + O + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"';
  const eye = (x, y, s = 1) => '<circle cx="' + x + '" cy="' + y + '" r="' + 7 * s + '" fill="#fff"' + st(2) + '/><circle cx="' + (x + 1.5 * s) + '" cy="' + (y + 1 * s) + '" r="' + 4.2 * s + '" fill="#1b1530"/><circle cx="' + (x + 3 * s) + '" cy="' + (y - 1 * s) + '" r="' + 1.6 * s + '" fill="#fff"/>';
  const smile = (x, y, w = 7) => '<path d="M' + (x - w) + ',' + y + ' Q' + x + ',' + (y + w) + ' ' + (x + w) + ',' + y + '" fill="none"' + st(3) + '/>';
  const cheek = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="6" ry="4" fill="#ff8a80" opacity=".55"/>';
  const shadow = (cx = 100, rx = 70) => '<ellipse cx="' + cx + '" cy="151" rx="' + rx + '" ry="7" fill="#000" opacity=".25"/>';
  const leg = (x, y, h, fill, hoof) => '<rect x="' + x + '" y="' + y + '" width="13" height="' + h + '" rx="6" fill="' + fill + '"' + st() + '/>' + (hoof ? '<rect x="' + x + '" y="' + (y + h - 8) + '" width="13" height="8" rx="3" fill="' + hoof + '"' + st(2) + '/>' : '');

  const ART = {
    rocket: { zone: [32, 38, 88, 62], svg:
      shadow(105, 75) +
      '<path d="M44,80 C28,68 14,72 2,80 C14,88 28,92 44,80Z" fill="#ffb300"/><path d="M44,80 C34,74 24,76 16,80 C24,84 34,86 44,80Z" fill="#fff59d"/>' +
      '<path d="M66,56 L46,32 Q42,27 49,28 L88,52Z" fill="#e53935"' + st() + '/><path d="M66,104 L46,128 Q42,133 49,132 L88,108Z" fill="#e53935"' + st() + '/>' +
      '<rect x="40" y="66" width="16" height="28" rx="4" fill="#5c6bc0"' + st() + '/>' +
      '<path d="M54,64 Q54,52 66,52 L132,52 Q172,52 194,80 Q172,108 132,108 L66,108 Q54,108 54,96Z" fill="#f5f5f5"' + st() + '/>' +
      '<path d="M62,58 L130,58" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M154,55 Q178,62 194,80 Q178,98 154,105 Q164,80 154,55Z" fill="#e53935"' + st() + '/>' +
      '<rect x="72" y="52" width="10" height="56" fill="#e53935" stroke="' + O + '" stroke-width="2"/>' +
      '<circle cx="120" cy="80" r="17" fill="#90caf9" stroke="#5c6bc0" stroke-width="6"/><circle cx="120" cy="80" r="17" fill="none"' + st(2) + '/>' +
      eye(115, 78, .8) + eye(127, 78, .8) + '<path d="M115,88 Q121,92 127,88" fill="none"' + st(2) + '/>' +
      '<path d="M88,80 L106,80" stroke="#cfd8dc" stroke-width="4" stroke-linecap="round"/>' },
    pony: { zone: [28, 44, 70, 66], svg:
      shadow(100, 66) +
      '<path d="M50,80 Q20,78 22,110 Q30,96 44,98 Q30,112 40,126 Q46,104 56,96Z" fill="#f06292"' + st() + '/>' +
      leg(58, 100, 42, '#fff', '#8d6e63') + leg(78, 102, 40, '#fff', '#8d6e63') + leg(112, 102, 40, '#fff', '#8d6e63') + leg(132, 100, 42, '#fff', '#8d6e63') +
      '<ellipse cx="96" cy="88" rx="52" ry="28" fill="#fff"' + st() + '/>' +
      '<path d="M124,80 L140,38 L166,40 L150,96Z" fill="#fff"' + st() + '/>' +
      '<ellipse cx="160" cy="44" rx="24" ry="17" transform="rotate(18 160 44)" fill="#fff"' + st() + '/>' +
      '<ellipse cx="178" cy="54" rx="11" ry="10" fill="#f8bbd0"' + st(2.5) + '/><circle cx="181" cy="53" r="2" fill="' + O + '"/>' +
      '<path d="M150,30 L152,12 L162,27Z" fill="#fff"' + st() + '/>' +
      '<path d="M146,28 Q130,30 134,46 Q122,50 128,64 Q116,70 124,84 Q136,74 136,62 Q146,58 142,46 Q152,40 146,28Z" fill="#f06292"' + st() + '/>' +
      '<path d="M156,24 Q168,18 170,30" fill="#f06292"' + st(2.5) + '/>' +
      eye(161, 42, .9) + smile(172, 62, 4) + cheek(166, 54) },
    lion: { zone: [30, 28, 70, 86], svg:
      shadow() +
      '<path d="M140,118 Q168,112 170,90" fill="none"' + st(5) + '/><circle cx="171" cy="86" r="7" fill="#e65100"' + st(2) + '/>' +
      '<ellipse cx="100" cy="118" rx="42" ry="30" fill="#ffb74d"' + st() + '/>' +
      '<ellipse cx="80" cy="144" rx="14" ry="9" fill="#ffcc80"' + st() + '/><ellipse cx="120" cy="144" rx="14" ry="9" fill="#ffcc80"' + st() + '/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i / 12 * Math.PI * 2; return '<circle cx="' + (100 + Math.cos(a) * 36).toFixed(1) + '" cy="' + (62 + Math.sin(a) * 36).toFixed(1) + '" r="16" fill="#e65100"' + st(2.5) + '/>'; }).join('') +
      '<circle cx="100" cy="62" r="38" fill="#e65100"/>' +
      '<circle cx="76" cy="36" r="9" fill="#ffb74d"' + st(2.5) + '/><circle cx="124" cy="36" r="9" fill="#ffb74d"' + st(2.5) + '/>' +
      '<circle cx="100" cy="64" r="30" fill="#ffb74d"' + st() + '/>' +
      '<ellipse cx="100" cy="80" rx="16" ry="11" fill="#ffe0b2"/>' +
      eye(89, 58) + eye(111, 58) + '<path d="M94,71 L106,71 L100,78Z" fill="#6d4c41"' + st(2) + '/>' +
      '<path d="M100,78 L100,82 M92,82 Q96,87 100,82 Q104,87 108,82" fill="none"' + st(2.5) + '/>' + cheek(80, 72) + cheek(120, 72) },
    dino: { zone: [26, 50, 68, 70], svg:
      shadow(95, 72) +
      '<path d="M50,90 Q18,96 4,124 Q30,112 52,110Z" fill="#66bb6a"' + st() + '/>' +
      leg(58, 104, 40, '#66bb6a') + leg(76, 106, 38, '#66bb6a') + leg(108, 106, 38, '#66bb6a') + leg(126, 104, 40, '#66bb6a') +
      '<ellipse cx="92" cy="94" rx="50" ry="30" fill="#81c784"' + st() + '/>' +
      '<path d="M120,82 Q138,44 146,28 L168,34 Q156,62 140,104Z" fill="#81c784"' + st() + '/>' +
      '<ellipse cx="164" cy="30" rx="22" ry="15" fill="#81c784"' + st() + '/>' +
      '<path d="M60,104 Q92,122 124,104" fill="none" stroke="#c5e1a5" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="78" cy="78" r="6" fill="#4caf50"/><circle cx="96" cy="72" r="5" fill="#4caf50"/><circle cx="112" cy="80" r="6" fill="#4caf50"/>' +
      eye(166, 25, .9) + smile(176, 34, 5) + cheek(158, 36) },
    fish: { zone: [32, 34, 80, 66], svg:
      shadow(110, 60) +
      '<path d="M54,80 L14,46 Q26,80 14,114Z" fill="#ff9800"' + st() + '/>' +
      '<path d="M86,44 Q100,14 130,30 L124,46Z" fill="#ffb74d"' + st() + '/>' +
      '<ellipse cx="108" cy="80" rx="62" ry="40" fill="#ff9800"' + st() + '/>' +
      '<path d="M88,42 Q78,80 88,118" fill="none" stroke="#fff" stroke-width="10"/><path d="M128,44 Q120,80 128,116" fill="none" stroke="#fff" stroke-width="9"/>' +
      '<path d="M88,42 Q78,80 88,118 M128,44 Q120,80 128,116" fill="none" stroke="' + O + '" stroke-width="1.5" opacity=".35"/>' +
      '<path d="M104,98 Q114,112 100,116" fill="#ffb74d"' + st(2.5) + '/>' +
      eye(146, 70, 1.1) + '<path d="M160,92 Q166,96 170,90" fill="none"' + st(3) + '/>' + cheek(150, 88) },
    cow: { zone: [26, 42, 70, 68], svg:
      shadow(98, 70) +
      '<path d="M42,74 Q26,80 28,104" fill="none"' + st(4) + '/><circle cx="28" cy="108" r="6" fill="#3e2723"/>' +
      leg(52, 104, 40, '#fff', '#5d4037') + leg(70, 106, 38, '#fff', '#5d4037') + leg(112, 106, 38, '#fff', '#5d4037') + leg(130, 104, 40, '#fff', '#5d4037') +
      '<rect x="40" y="62" width="114" height="54" rx="27" fill="#fff"' + st() + '/>' +
      '<path d="M60,64 Q76,60 82,74 Q78,90 62,86 Q52,76 60,64Z" fill="#3e2723"/><path d="M104,88 Q122,84 126,100 Q114,114 100,106 Q96,94 104,88Z" fill="#3e2723"/>' +
      '<ellipse cx="96" cy="118" rx="12" ry="6" fill="#f8bbd0"' + st(2) + '/>' +
      '<path d="M144,40 Q138,26 148,22 M176,40 Q182,26 172,22" fill="none" stroke="#ffe0b2" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="136" cy="50" rx="10" ry="6" transform="rotate(-25 136 50)" fill="#fff"' + st(2.5) + '/><ellipse cx="184" cy="50" rx="10" ry="6" transform="rotate(25 184 50)" fill="#fff"' + st(2.5) + '/>' +
      '<ellipse cx="160" cy="60" rx="25" ry="24" fill="#fff"' + st() + '/>' +
      '<ellipse cx="160" cy="76" rx="21" ry="13" fill="#f8bbd0"' + st(2.5) + '/><circle cx="153" cy="76" r="2.6" fill="' + O + '"/><circle cx="167" cy="76" r="2.6" fill="' + O + '"/>' +
      eye(151, 56, .9) + eye(169, 56, .9) },
    crane: { zone: [18, 58, 88, 74], svg:
      shadow(100, 80) +
      '<path d="M62,92 L80,92 L52,16 L40,20Z" fill="#f9a825"' + st() + '/>' +
      '<path d="M58,82 L72,84 M54,70 L68,72 M50,58 L64,60 M46,46 L60,48 M42,34 L56,36 M60,88 L50,58 M54,70 L46,40" stroke="' + O + '" stroke-width="2" opacity=".6"/>' +
      '<path d="M46,18 L46,58" stroke="' + O + '" stroke-width="2.5"/><path d="M46,58 Q46,68 40,68 Q34,68 36,62" fill="none"' + st(3) + '/>' +
      '<rect x="26" y="90" width="150" height="30" rx="8" fill="#fbc02d"' + st() + '/>' +
      '<rect x="128" y="56" width="46" height="38" rx="8" fill="#fbc02d"' + st() + '/>' +
      '<rect x="136" y="62" width="30" height="20" rx="5" fill="#b3e5fc"' + st(2.5) + '/>' + eye(145, 72, .7) + eye(158, 72, .7) +
      '<path d="M30,104 L172,104" stroke="#f57f17" stroke-width="4" opacity=".6"/>' +
      [52, 96, 148].map(x => '<circle cx="' + x + '" cy="124" r="15" fill="#37474f"' + st() + '/><circle cx="' + x + '" cy="124" r="6" fill="#b0bec5"/>').join('') +
      smile(151, 88, 5) },
    cupcake: { zone: [28, 32, 72, 84], svg:
      shadow(100, 52) +
      '<path d="M50,96 L150,96 L136,148 L64,148Z" fill="#4fc3f7"' + st() + '/>' +
      '<path d="M70,98 L76,146 M90,98 L92,146 M110,98 L108,146 M130,98 L124,146" stroke="#0288d1" stroke-width="3"/>' +
      '<path d="M44,98 Q36,72 66,70 Q66,42 100,40 Q134,42 134,70 Q164,72 156,98Z" fill="#f8bbd0"' + st() + '/>' +
      '<path d="M70,70 Q100,80 130,70" fill="none" stroke="#f48fb1" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="68" y="54" width="9" height="4" rx="2" fill="#7e57c2" transform="rotate(30 72 56)"/><rect x="120" y="58" width="9" height="4" rx="2" fill="#26a69a" transform="rotate(-20 124 60)"/><rect x="96" y="50" width="9" height="4" rx="2" fill="#ffca28"/><rect x="82" y="80" width="9" height="4" rx="2" fill="#26a69a" transform="rotate(-30 86 82)"/><rect x="126" y="84" width="9" height="4" rx="2" fill="#7e57c2" transform="rotate(40 130 86)"/>' +
      '<path d="M100,32 Q104,16 114,12" fill="none"' + st(3) + '/><circle cx="100" cy="32" r="11" fill="#e53935"' + st() + '/><circle cx="96" cy="28" r="3" fill="#fff" opacity=".8"/>' +
      eye(86, 116, .9) + eye(114, 116, .9) + smile(100, 128, 7) + cheek(76, 128) + cheek(124, 128) },
    ball: { zone: [26, 16, 74, 82], svg:
      shadow(100, 56) +
      '<circle cx="100" cy="80" r="62" fill="#fff"' + st() + '/>' +
      '<path d="M100,58 L121,73 L113,98 L87,98 L79,73Z" fill="#263238"/>' +
      '<path d="M100,58 L100,30 M121,73 L148,64 M113,98 L130,120 M87,98 L70,120 M79,73 L52,64" stroke="' + O + '" stroke-width="3"/>' +
      '<path d="M88,22 L100,30 L112,22 Q100,18 88,22Z M150,52 L148,64 L158,78 Q160,62 150,52Z M140,126 L130,120 L114,136 Q130,134 140,126Z M60,126 L70,120 L86,136 Q70,134 60,126Z M50,52 L52,64 L42,78 Q40,62 50,52Z" fill="#263238"/>' +
      '<path d="M66,40 Q80,28 96,26" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>' },
    hero: { zone: [37, 50, 63, 78], svg:
      shadow(100, 50) +
      '<path d="M72,62 L128,62 L156,142 Q100,132 44,142Z" fill="#e53935"' + st() + '/>' +
      '<rect x="80" y="108" width="17" height="34" rx="7" fill="#3949ab"' + st() + '/><rect x="103" y="108" width="17" height="34" rx="7" fill="#3949ab"' + st() + '/>' +
      '<rect x="78" y="130" width="21" height="14" rx="6" fill="#e53935"' + st(2.5) + '/><rect x="101" y="130" width="21" height="14" rx="6" fill="#e53935"' + st(2.5) + '/>' +
      '<path d="M126,70 Q146,52 150,30" fill="none" stroke="#3949ab" stroke-width="13" stroke-linecap="round"/><path d="M126,70 Q146,52 150,30" fill="none"' + st(2) + ' opacity=".4"/><circle cx="151" cy="26" r="9" fill="#ffcc80"' + st(2.5) + '/>' +
      '<path d="M74,72 Q62,90 66,106" fill="none" stroke="#3949ab" stroke-width="13" stroke-linecap="round"/><circle cx="66" cy="108" r="8" fill="#ffcc80"' + st(2.5) + '/>' +
      '<rect x="74" y="60" width="52" height="56" rx="16" fill="#3949ab"' + st() + '/>' +
      '<rect x="74" y="104" width="52" height="8" fill="#ffca28"' + st(2) + '/>' +
      '<path d="M100,70 L105,81 L117,81 L107,88 L111,100 L100,92 L89,100 L93,88 L83,81 L95,81Z" fill="#ffca28"' + st(2) + '/>' +
      '<circle cx="100" cy="38" r="24" fill="#ffcc80"' + st() + '/>' +
      '<path d="M76,36 Q76,12 100,12 Q124,12 124,36 Q114,24 100,26 Q88,22 76,36Z" fill="#5d4037"' + st(2.5) + '/>' +
      '<path d="M78,34 Q100,28 122,34 L120,46 Q100,40 80,46Z" fill="#3949ab"' + st(2) + '/>' +
      eye(91, 39, .75) + eye(109, 39, .75) + smile(100, 52, 6) },
    parrot: { zone: [36, 34, 64, 76], svg:
      shadow(100, 56) +
      '<rect x="30" y="128" width="140" height="10" rx="5" fill="#8d6e63"' + st() + '/>' +
      '<path d="M88,112 L60,150 L78,150 L96,116Z" fill="#1e88e5"' + st() + '/><path d="M98,114 L86,154 L102,152 L106,116Z" fill="#fdd835"' + st() + '/>' +
      '<ellipse cx="102" cy="82" rx="32" ry="44" fill="#e53935"' + st() + '/>' +
      '<ellipse cx="108" cy="92" rx="16" ry="26" fill="#ef9a9a" opacity=".7"/>' +
      '<path d="M80,70 Q60,96 78,122 Q92,112 96,84Z" fill="#1e88e5"' + st() + '/><path d="M78,104 Q76,116 82,120 L90,104Z" fill="#fdd835"/>' +
      '<circle cx="116" cy="40" r="26" fill="#e53935"' + st() + '/>' +
      '<ellipse cx="124" cy="40" rx="13" ry="12" fill="#fff"' + st(2) + '/>' +
      '<path d="M134,34 Q156,30 152,52 Q146,46 138,48Z" fill="#ffcc80"' + st() + '/><path d="M138,48 Q146,48 146,54 Q138,56 136,50Z" fill="#455a64"' + st(2) + '/>' +
      eye(123, 38, .85) + '<path d="M90,126 L90,134 M100,126 L100,134 M112,126 L112,134" stroke="#ffb74d" stroke-width="4" stroke-linecap="round"/>' },
    ladybug: { zone: [26, 22, 70, 78], svg:
      shadow(100, 64) +
      '<path d="M60,50 L40,36 M60,110 L40,124 M92,42 L88,20 M92,118 L88,140 M124,48 L136,30 M124,112 L136,130" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M156,62 Q168,40 180,40 M156,98 Q168,120 180,120" fill="none"' + st(3) + '/><circle cx="181" cy="40" r="4" fill="' + O + '"/><circle cx="181" cy="120" r="4" fill="' + O + '"/>' +
      '<circle cx="148" cy="80" r="26" fill="#263238"' + st() + '/>' +
      '<ellipse cx="94" cy="80" rx="58" ry="54" fill="#e53935"' + st() + '/>' +
      '<path d="M36,80 L152,80" stroke="' + O + '" stroke-width="3"/>' +
      '<circle cx="70" cy="54" r="10" fill="#263238"/><circle cx="112" cy="52" r="9" fill="#263238"/><circle cx="66" cy="106" r="9" fill="#263238"/><circle cx="110" cy="108" r="10" fill="#263238"/><circle cx="46" cy="80" r="6" fill="#263238"/>' +
      '<path d="M62,36 Q80,28 98,30" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>' +
      eye(154, 70, .75) + eye(154, 90, .75) + '<path d="M166,74 Q172,80 166,86" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' },
    dove: { zone: [30, 42, 70, 64], svg:
      shadow(100, 60) +
      '<path d="M54,82 L14,64 L20,84 L10,98 L52,94Z" fill="#fafafa"' + st() + '/>' +
      '<ellipse cx="98" cy="86" rx="52" ry="28" fill="#fafafa"' + st() + '/>' +
      '<path d="M76,74 Q70,26 118,14 Q106,40 116,72Z" fill="#eceff1"' + st() + '/><path d="M90,64 Q92,40 108,28" fill="none" stroke="#b0bec5" stroke-width="3"/>' +
      '<circle cx="148" cy="66" r="20" fill="#fafafa"' + st() + '/>' +
      '<path d="M166,64 L184,70 L166,74Z" fill="#ffa726"' + st(2.5) + '/>' +
      '<path d="M178,72 Q186,88 178,100" fill="none" stroke="#558b2f" stroke-width="3"/><ellipse cx="186" cy="84" rx="7" ry="3.5" transform="rotate(50 186 84)" fill="#8bc34a"' + st(1.5) + '/><ellipse cx="172" cy="92" rx="7" ry="3.5" transform="rotate(-40 172 92)" fill="#8bc34a"' + st(1.5) + '/><ellipse cx="184" cy="100" rx="7" ry="3.5" transform="rotate(30 184 100)" fill="#8bc34a"' + st(1.5) + '/>' +
      eye(150, 62, .85) + cheek(146, 76) +
      '<path d="M90,112 L88,126 M108,112 L108,126" stroke="#ef9a9a" stroke-width="4" stroke-linecap="round"/>' },
    sheep: { zone: [24, 40, 66, 70], svg:
      shadow(96, 66) +
      leg(58, 106, 38, '#4e342e') + leg(76, 108, 36, '#4e342e') + leg(108, 108, 36, '#4e342e') + leg(126, 106, 38, '#4e342e') +
      [[60, 72], [82, 62], [106, 62], [128, 72], [140, 92], [124, 112], [100, 116], [76, 114], [52, 104], [44, 86]].map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="20" fill="#fff8e1"' + st(2.5) + '/>').join('') +
      '<ellipse cx="94" cy="88" rx="48" ry="30" fill="#fff8e1"/>' +
      '<ellipse cx="134" cy="66" rx="10" ry="6" transform="rotate(-30 134 66)" fill="#4e342e"' + st(2) + '/><ellipse cx="178" cy="66" rx="10" ry="6" transform="rotate(30 178 66)" fill="#4e342e"' + st(2) + '/>' +
      '<ellipse cx="156" cy="78" rx="20" ry="24" fill="#4e342e"' + st() + '/>' +
      '<circle cx="148" cy="56" r="9" fill="#fff8e1"' + st(2) + '/><circle cx="160" cy="53" r="9" fill="#fff8e1"' + st(2) + '/><circle cx="170" cy="58" r="8" fill="#fff8e1"' + st(2) + '/>' +
      eye(149, 76, .8) + eye(164, 76, .8) + '<path d="M150,90 Q156,95 162,90" fill="none" stroke="#fff8e1" stroke-width="2.5" stroke-linecap="round"/>' },
    chick: { zone: [30, 28, 70, 68], svg:
      shadow(100, 54) +
      '<path d="M86,132 L80,146 M92,132 L92,146 M108,132 L108,146 M114,132 L120,146" stroke="#ff9800" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="100" cy="80" r="50" fill="#ffeb3b"' + st() + '/>' +
      '<path d="M92,32 Q88,16 100,20 Q104,10 110,24 Q118,18 108,34" fill="#ffeb3b"' + st(2.5) + '/>' +
      '<ellipse cx="52" cy="90" rx="12" ry="20" transform="rotate(25 52 90)" fill="#fdd835"' + st() + '/><ellipse cx="148" cy="90" rx="12" ry="20" transform="rotate(-25 148 90)" fill="#fdd835"' + st() + '/>' +
      '<path d="M50,104 L62,96 L72,108 L84,96 L96,108 L108,96 L120,108 L132,96 L142,106 L150,104 Q146,138 100,138 Q54,138 50,104Z" fill="#fafafa"' + st() + '/>' +
      eye(86, 70) + eye(114, 70) + '<path d="M92,82 L108,82 L100,92Z" fill="#ff9800"' + st(2.5) + '/>' + cheek(74, 86) + cheek(126, 86) },
    whale: { zone: [24, 38, 78, 70], svg:
      shadow(100, 78) +
      '<path d="M112,22 Q112,10 106,4 M112,22 Q114,8 122,4 M112,22 Q120,14 130,14" fill="none" stroke="#81d4fa" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M34,92 L8,64 Q20,66 30,74 Q32,60 26,50 Q44,64 46,90Z" fill="#1e88e5"' + st() + '/>' +
      '<path d="M26,96 Q30,40 104,38 Q178,40 186,92 Q188,128 124,128 L64,128 Q30,126 26,96Z" fill="#42a5f5"' + st() + '/>' +
      '<path d="M44,110 Q100,130 178,104 Q176,124 124,126 L64,126 Q48,124 44,110Z" fill="#e3f2fd"' + st(2) + '/>' +
      '<path d="M80,116 L82,126 M100,118 L100,128 M120,118 L118,128 M140,114 L138,124" stroke="#90caf9" stroke-width="2.5"/>' +
      '<path d="M96,100 Q84,118 104,118 Q110,108 108,100Z" fill="#1e88e5"' + st(2.5) + '/>' +
      eye(150, 78, 1.1) + '<path d="M158,98 Q170,104 180,96" fill="none"' + st(3) + '/>' + cheek(160, 92) +
      '<path d="M60,56 Q78,46 96,46" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>' }
  };

  // Mud splat: a lumpy blob with a couple of drips, a little different each time (seeded).
  function mud(seed) {
    let s = (seed * 9301 + 49297) % 233280;
    const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = 30 + r() * 14; pts.push([Math.cos(a) * d, Math.sin(a) * d * .8]); }
    let d = 'M' + ((pts[0][0] + pts[n - 1][0]) / 2).toFixed(1) + ',' + ((pts[0][1] + pts[n - 1][1]) / 2).toFixed(1);
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; d += ' Q' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ' ' + ((p[0] + q[0]) / 2).toFixed(1) + ',' + ((p[1] + q[1]) / 2).toFixed(1); }
    const drops = [0, 1, 2].map(() => { const a = r() * Math.PI * 2, rad = 40 + r() * 8; return '<circle cx="' + (Math.cos(a) * rad).toFixed(1) + '" cy="' + (Math.sin(a) * rad * .85).toFixed(1) + '" r="' + (4 + r() * 5).toFixed(1) + '" fill="#6d4c41"/>'; }).join('');
    return '<svg viewBox="-55 -50 110 100" aria-hidden="true"><path d="' + d + 'Z" fill="#6d4c41" stroke="#3e2723" stroke-width="3"/>' + drops +
      '<path d="' + d + 'Z" fill="#8d6e63" transform="translate(-4 -5) scale(.62)"/><ellipse cx="-12" cy="-12" rx="8" ry="5" fill="#bcaaa4" opacity=".55"/></svg>';
  }

  // Picture for a wash subject (the third word of LGFun.washFor). Cars use the Street racers renderer.
  function draw(subject, carToken) {
    if (subject === 'car' && window.LGCars) {
      return { svg: LGCars.art(carToken || 'car:gt-blue', 'art washart'), ar: 240 / 90, zone: [12, 28, 88, 70] };
    }
    const a = ART[subject] || ART.rocket;
    return { svg: '<svg class="art washart" viewBox="0 0 200 160" role="img" aria-label="' + subject + '">' + a.svg + '</svg>', ar: 200 / 160, zone: a.zone };
  }

  window.LGWashArt = { ART, draw, mud };
})();
