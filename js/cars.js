// Street cars: side-view SVG drawings of real Japanese and American performance cars for the "Street racers"
// theme, plus the Tune Shop catalog.
// Every car is drawn to scale from its real dimensions (length, height, wheelbase, overhangs, tyre size), in
// centimetres, nose to the right. Paths are written as "x,h" pairs: x from the rear bumper, h above the ground.
// W0 / W1 inside a body path cut the rear / front wheel arch. One renderer adds paint, gloss, glass, lights,
// model-specific wheels, and the Tune Shop parts (paint, rims, wing, neon, vinyl, stance), so prize cars and the
// child's own tuned ride look the same.
// Tokens like "car:coupe-orange" stand in for emoji in theme data; LGCars.art(token) turns one into an <svg>
// and leaves real emoji alone.
(function () {
  // ViewBox 240 x 90, ground at y = 86. Each car is scaled so its length fills 226 units (x 7..233).
  const SHAPES = {
    // Toyota Supra RZ (A80, 1993-2002): 452 x 127.5 cm, wheelbase 255. Long low nose, bubble roof, fastback hatch,
    // round tail lamps, the famous hoop wing, 17-inch 5-spoke wheels.
    coupe: { name: 'Supra', wing: 'hoop', L: 452, H: 127.5, axles: [97, 352], tire: [65, 65], rim: [45.7, 45.7], rimStyle: 'five', sill: 17,
      body: 'M10,24 C4,26 1,34 0.5,46 C0,60 1,74 3,84 C4,92 7,97 14,99 L58,102 C90,112 140,124 190,126.5 C212,127.5 236,127.5 252,125.5 C272,121 296,106 316,98 C350,95 392,90 420,82 C436,77 447,70 451,61 C453,54 452,44 450,36 C448,28 444,22 436,19 L392,18 W1 L132,17 W0 L40,19 C24,20 15,22 10,24 Z',
      glass: 'M309,100 C290,108 270,117 254,121.5 C236,124 210,124 192,122 C170,118 148,111 128,103 C180,101 250,100 309,100 Z',
      pillars: ['M219,124 L225,124 L229,100.5 L223,100.5 Z'],
      belt: 100, shoulder: 'M8,90 C80,96 200,97 300,95 C360,93 410,84 444,70',
      creases: ['M318,54 C250,55 180,57 134,60'],
      cuts: ['M309,99 C312,80 314,50 312,22', 'M193,101 C191,80 190,50 191,21', 'M416,83 C412,66 413,40 420,20'],
      dark: ['M443,34 L451,37 L450,28 L441,25 Z'],
      head: 'M414,85 C428,81 441,75 449,66 L447,62 C439,69 428,75 413,80 Z',
      tail: 'M1.5,88 C0.5,82 0.5,74 1.5,67 L10,68 C10,74 10,82 10,88 Z',
      markers: ['M432,60 L446,58 L446,62 L432,64 Z'],
      mirror: [302, 101], handles: [[206, 92]], exhaust: [12, 22],
      deck: [5, 60, 100], roof: [176, 206, 126.5], door: [193, 309] },
    // Nissan Skyline GT-R (R34, 1999-2002): 460 x 136 cm, wheelbase 266.5. Boxy and muscular, upright glass, flat roof,
    // angular headlights, front fender vent, big rear wing, 18-inch twin-spoke wheels.
    gt: { name: 'Skyline GT-R', wing: 'gt', L: 460, H: 136, axles: [97, 363], tire: [65, 65], rim: [46, 46], rimStyle: 'twin5', sill: 16, flare: 2.5,
      body: 'M8,24 C3,26 1,32 1,40 L1,80 C1,92 2,100 6,104 L76,107 C96,118 126,132 150,134.5 C180,136 228,136 252,135 C274,126 300,112 322,105 C370,102 420,99 446,96 C454,95 458,92 459,86 L460,44 C460,32 458,24 452,18 L400,17 W1 L132,16 W0 L30,19 C18,20 12,22 8,24 Z',
      glass: 'M318,107 C298,116 276,126 256,131.5 C225,132.5 190,132.5 160,131 C130,123 108,113 92,108 Z',
      pillars: ['M176,132 L183,132 L186,107.5 L179,107.5 Z'],
      belt: 106, shoulder: 'M4,100 C120,103 300,101 456,93',
      creases: ['M342,52 C260,53 180,53 134,55', 'M8,96 C120,99 300,97 456,90'],
      cuts: ['M318,106 C321,80 322,50 320,20', 'M186,107 C186,80 186,50 187,20', 'M432,96 C428,70 430,40 436,18', 'M76,107 L74,103'],
      dark: ['M452,52 L460,52 L460,32 L450,29 C449,38 449,46 452,52 Z', 'M321,72 L337,71 L339,63 L323,64 Z'],
      vents: ['M324,69.5 L337,69', 'M325,66.5 L338,66'],
      head: 'M428,97.5 L455,94.5 C458,92.5 459,89.5 459,86 L431,90 Z',
      tail: 'M1,95 L10,95 L10,82 L1,82 Z',
      markers: ['M440,80 L452,79 L452,82.5 L440,83.5 Z'],
      mirror: [314, 107], handles: [[214, 99]], exhaust: [10, 22],
      deck: [4, 72, 105.5], roof: [142, 170, 134.5], door: [186, 318] },
    // Mazda RX-7 (FD3S, 1992-2002): 428 x 123 cm, wheelbase 242.5. Low and all curves, double-bubble roof, raked glass,
    // swelling front fenders, pop-up headlights (closed), 17-inch 5-spoke wheels.
    rotary: { name: 'RX-7', wing: 'duck', L: 428, H: 123, axles: [90, 332], tire: [64, 64], rim: [45.7, 45.7], rimStyle: 'five', sill: 16,
      body: 'M10,26 C3,28 0,38 0,50 C0,64 2,78 5,86 C7,91 12,94 20,95 C40,98 62,104 90,112 C120,120 150,123 178,123 C196,123 210,121 222,117 C244,108 266,97 286,92 C302,90 318,88 334,88 C360,87 388,80 408,70 C420,64 427,56 428,48 C429,40 427,30 422,22 C418,19 412,18 406,18 L370,17 W1 L124,16 W0 L40,18 C26,19 16,22 10,26 Z',
      glass: 'M280,94 C262,101 244,110 226,116 C208,120 190,121 172,120 C150,118 130,112 114,104 C168,98 230,95 280,94 Z',
      glass2: 'M108,104 C86,104 56,100 26,95.5 C50,100 74,106 96,111.5 Z',
      pillars: ['M196,121 L201.5,121 L205,96 L199.5,96 Z'],
      belt: 95, shoulder: 'M10,92 C80,98 200,96 290,93 C320,91 360,86 410,70',
      creases: ['M290,60 C230,62 170,62 126,58'],
      cuts: ['M282,95 C286,76 288,50 286,20', 'M168,96 C166,76 166,50 168,20', 'M368,85 L403,73.5 L405.5,70.5 L370,81.5 Z'],
      dark: ['M417,33 L427,35 L426,26 L417,23 Z'],
      head: 'M410,45 L427,44 L427,49 L412,50 Z',
      tail: 'M1,80 C0.5,74 0.5,68 1.5,62 L10,63 L10,80 Z',
      markers: ['M412,53 L425,52 L425,55 L412,56 Z'],
      mirror: [276, 95], handles: [[184, 88]], exhaust: [14, 23],
      deck: [6, 40, 95.5], roof: [150, 172, 123], door: [168, 282] },
    // Honda NSX (NA1, 1990-2001): 443 x 117 cm, wheelbase 253. Mid-engine, cab-forward black canopy, long flat tail
    // with full-width lamp, big side air intake, pop-up headlights, staggered 15/16-inch 7-spoke wheels.
    exotic: { name: 'NSX', wing: 'lip', L: 443, H: 117, axles: [96, 349], tire: [64, 60], rim: [43, 40.6], rimStyle: 'seven', sill: 15,
      body: 'M8,26 C2,28 0,36 0,46 L0,82 C0,90 2,94 6,96 L22,97.5 C60,98 110,99 140,101 C160,104 182,112 200,116 C220,118 240,118 254,116 C276,110 302,96 326,90 C360,86 392,80 414,72 C430,66 440,60 442,54 C443,46 442,36 438,26 C436,21 432,19 426,18 L384,17 W1 L128,16 W0 L40,18 C26,19 15,22 8,26 Z',
      canopy: 'M326,90 C302,96 276,110 254,116 C240,118 220,118 200,116 C182,112 160,104 140,101 C160,99 180,97 196,96 L326,90 Z',
      glass: 'M318,92 C296,99 276,108 258,113 C240,115 222,115 210,113 L214,96 C250,94 290,92 318,92 Z',
      glass2: 'M205,112 C192,110 180,105 168,100 L207,97.5 Z',
      pillars: [], belt: 94, shoulder: 'M4,92 C100,96 250,94 330,89 C370,86 400,78 430,64',
      creases: ['M300,50 C240,50 200,52 160,56'],
      cuts: ['M318,92 C320,70 321,46 318,20', 'M194,96 C193,76 193,50 195,20', 'M390,80 L424,69 L426,66 L392,77 Z'],
      scoopSide: 'M191,78 L148,74 C142,67 142,55 149,46 L191,44 Z', dark: ['M433,30 L441,32 L440,24 L431,22 Z'],
      
      head: 'M423,57 L441,55 L441,59 L423,61 Z',
      tail: 'M0,86 L0,74 L10,74 L10,86 Z',
      markers: ['M426,51 L441,49.5 L441,52 L426,53.5 Z'],
      mirror: [320, 93], handles: [], exhaust: [12, 22],
      deck: [5, 60, 97], roof: [188, 210, 116], door: [194, 318] },
    // Mitsubishi Lancer Evolution IX (2005-2007): 449 x 145 cm, wheelbase 262.5. Tall 4-door rally sedan, vented hood,
    // huge front bumper intakes, tall rear wing, 17-inch thin 10-spoke wheels.
    rally: { name: 'Lancer Evolution', wing: 'gt', L: 449, H: 145, axles: [90, 352], tire: [65, 65], rim: [45.7, 45.7], rimStyle: 'ten', sill: 18,
      body: 'M8,28 C2,30 0,38 0,48 L0,86 C0,96 2,102 6,104 L70,106.5 C90,118 116,134 140,141 C170,144 220,145 250,143.5 C274,134 298,118 320,109 C360,106 410,102 436,98 C444,97 448,94 449,88 L449,42 C449,32 446,24 440,20 L396,19 W1 L126,18 W0 L30,21 C18,22 12,25 8,28 Z',
      glass: 'M316,111 C296,120 276,131 256,139.5 C220,141 180,141 146,139 C126,130 106,118 92,108.5 Z',
      pillars: ['M218,141 L225,141 L229,110 L222,110 Z', 'M136,136 L141,137 L131,109.5 L126,109.5 Z'],
      belt: 108, shoulder: 'M4,102 C120,106 300,104 446,96',
      creases: ['M330,56 C260,58 180,58 128,60'],
      cuts: ['M316,110 C319,84 320,50 318,22', 'M226,110 L225,22', 'M130,109 C128,90 127,72 130,58', 'M427,98 C424,70 426,44 432,20'],
      dark: ['M438,64 L449,64 L449,30 L437,27 C434,40 434,54 438,64 Z'],
      vents: ['M440,58 L449,58', 'M439,50 L449,50', 'M439,42 L449,42', 'M439,34 L449,34'],
      head: 'M416,101.5 L446,98 C448,96 449,94 449,90 L419,95 Z',
      tail: 'M0.5,99 L0.5,86 L10,86 L10,99 Z',
      markers: ['M390,82 L401,82 L401,84.5 L390,84.5 Z'],
      mirror: [312, 111], handles: [[274, 100], [180, 100]], exhaust: [12, 24],
      deck: [4, 66, 105.5], roof: [190, 216, 144], door: [226, 316] },
    // Subaru Impreza 22B STi (GC8, 1998): 436 x 139 cm, wheelbase 252. Compact 2-door with wide blister fenders,
    // hood scoop, fog lamps, tall adjustable wing, gold BBS mesh wheels.
    wrx: { name: 'Impreza 22B', wing: 'gt', L: 436, H: 139, axles: [86, 338], tire: [62, 62], rim: [43, 43], rimStyle: 'mesh', sill: 17, flare: 4.5,
      body: 'M8,26 C2,28 0,36 0,46 L0,84 C0,94 2,99 6,101 L70,103.5 C90,115 112,128 134,135 C160,138.5 200,139 230,138 C254,129 282,113 306,105 C340,103 380,100 412,96 C424,94 432,91 434,86 L436,42 C436,32 433,24 428,20 L384,18 W1 L120,17 W0 L30,20 C18,21 12,24 8,26 Z',
      glass: 'M302,107 C282,116 262,127 236,135 C205,136 170,136 140,133 C120,124 102,113 88,105.5 Z',
      pillars: ['M176,135 L183,135 L186,106 L179,106 Z'],
      belt: 104, shoulder: 'M4,98 C120,102 290,100 432,90',
      creases: ['M312,56 C240,58 170,58 122,60'],
      cuts: ['M302,106 C305,82 306,50 304,22', 'M186,106 C185,80 185,50 186,22', 'M410,96 C407,70 410,44 416,20'],
      scoop: 'M318,104.2 C324,110 342,111.5 358,110.5 L362,102.8 Z', scoopMouth: 'M355,110.6 L362,102.8 L357.5,103 Z',
      dark: ['M427,54 L436,54 L436,29 L425,27 C423,38 423,47 427,54 Z'],
      head: 'M408,97 L432,92.5 C434,90.5 435,88 435,85 L409,89.5 Z',
      fog: 'M427,46 L435,46 L435,39 L427,39 Z',
      tail: 'M0.5,97 L0.5,82 L10,82 L10,97 Z',
      markers: ['M416,79 L430,78 L430,81 L416,82 Z'],
      mirror: [298, 106], handles: [[200, 97]], exhaust: [12, 23],
      deck: [4, 66, 102], roof: [148, 172, 137.5], door: [186, 302] },
    // Nissan Silvia (S13, 1988-1994): 447 x 129 cm, wheelbase 247.5. Low wedge nose with slim projector lamps,
    // notchback coupe, side molding, Volk TE37-style 6-spoke wheels.
    drift: { name: 'Silvia S13', wing: 'lip', L: 447, H: 129, axles: [95, 342], tire: [63, 63], rim: [43, 43], rimStyle: 'six', sill: 16,
      body: 'M8,26 C2,28 0,36 0,46 L0,82 C0,90 2,95 6,97 L72,100.5 C94,112 124,124 150,127.5 C180,129 220,129 244,127.5 C266,118 290,104 312,98 C360,94 410,86 436,80 C442,78 446,76 447,72 L447,42 C447,32 444,24 438,20 L392,18 W1 L128,16 W0 L30,20 C18,21 12,23 8,26 Z',
      glass: 'M308,100 C290,108 270,118 248,124.5 C220,126 186,126 156,124.5 C134,116 114,107 98,102 Z',
      pillars: ['M182,126 L189,126 L192,101 L185,101 Z'],
      belt: 100, shoulder: 'M4,94 C120,98 300,96 444,76',
      trims: [['M14,58 L438,55.5 L438,52 L14,54.5 Z', 'rub']],
      creases: [], cuts: ['M308,99 C311,78 312,50 310,22', 'M192,101 C191,80 191,50 192,22', 'M420,82 C416,66 418,42 424,20'],
      dark: ['M435,36 L447,38 L447,28 L433,26 Z'],
      head: 'M418,84.5 L445,79 L447,73 L418,78.5 Z', projectors: [[426, 81, 2.2], [437, 79, 2.2]],
      tail: 'M0.5,93 L0.5,80 L10,80 L10,93 Z',
      markers: ['M434,63 L447,63 L447,67 L434,67 Z'],
      mirror: [302, 100], handles: [[206, 93]], exhaust: [12, 22],
      deck: [4, 68, 99], roof: [148, 172, 127.5], door: [192, 308] },
    // Toyota Sprinter Trueno GT-Apex (AE86, 1983-1987): 420 x 133.5 cm, wheelbase 240. Boxy liftback, pop-up headlights,
    // black lower half (panda), side molding, small 13-inch wheels with tall sidewalls.
    hatch: { name: 'AE86 Trueno', wing: 'roof', L: 420, H: 133.5, axles: [80, 320], tire: [59, 59], rim: [38, 38], rimStyle: 'dish8', sill: 17,
      body: 'M8,28 C2,30 0,38 0,48 L0,82 C0,88 1,91 4,92 L12,96 C40,108 80,124 110,130.5 C150,133 200,133 230,132 C252,122 278,108 298,101 C340,98 380,95 410,92 C416,91 419,89 420,86 L420,44 C420,34 418,26 412,22 L364,19 W1 L112,18 W0 L28,22 C18,23 12,25 8,28 Z',
      glass: 'M294,103 C278,110 258,121 236,129 C200,130 160,130 120,129 C100,122 84,112 70,104 Z',
      glass2: 'M14,96.5 C40,107.5 80,123 108,129.5 C84,124 64,114 46,105 C36,101 26,98.5 20,97 Z',
      pillars: ['M180,130 L187,130 L189,104 L182,104 Z'],
      belt: 103, shoulder: 'M6,92 C100,100 300,100 416,88', split: 58,
      trims: [['M8,60 L418,58 L418,55 L8,57 Z', 'rub']],
      creases: [], cuts: ['M294,102 C297,80 298,50 296,24', 'M189,104 L188,22', 'M370,95 L408,92 L410,89 L372,91.5 Z', 'M404,90 C400,70 402,44 406,22'],
      dark: ['M409,42 L420,42 L420,33 L409,33 Z'],
      vents: ['M410,39 L420,39', 'M410,36 L420,36'],
      head: 'M408,76 L420,76 L420,82 L408,82 Z',
      tail: 'M0.5,85 L0.5,68 L10,68 L10,85 Z',
      markers: ['M406,57 L420,56 L420,63 L406,64 Z'],
      mirror: [288, 103], handles: [[202, 96]], exhaust: [10, 24],
      deck: [4, 28, 95], roof: [112, 132, 131.5], door: [189, 294] },
    // American muscle car (1970 Chevelle SS profile): 510 x 134 cm, wheelbase 284.5. Very long flat hood, short deck,
    // hip line over the rear wheel, chrome bumpers, supercharger through the hood, 15-inch slotted mags.
    muscle: { name: 'muscle car', wing: 'none', L: 510, H: 134, axles: [105, 390], tire: [66, 66], rim: [38, 38], rimStyle: 'slot', sill: 20,
      body: 'M4,30 L0,32 L0,60 C0,76 1,86 4,90 L104,96 C124,110 154,126 180,131 C210,134 252,134 272,132.5 C296,122 322,108 344,100 L500,96 C506,95.5 509,94 510,90 L510,40 C510,34 508,30 504,28 L440,22 W1 L140,21 W0 L40,24 C20,26 10,28 4,30 Z',
      glass: 'M340,102 C320,111 300,122 276,129.5 C250,131 220,131 190,129 C168,120 146,108 128,99 Z',
      pillars: [], belt: 98, shoulder: 'M4,90 C200,94 400,95 506,93',
      creases: ['M10,80 C80,82 130,84 170,82 C260,80 400,82 506,84'],
      cuts: ['M340,100 C342,76 344,50 342,26', 'M212,100 L210,24'],
      trims: [['M0,58 L8,58 L8,30 L0,32 Z', 'chrome'], ['M500,58 L510,58 L510,31 L502,28 Z', 'chrome']],
      blower: [404, 456, 96],
      dark: [], head: 'M505,88 L510,88 L510,72 L505,72 Z',
      tail: 'M0,86 L0,66 L10,66 L10,86 Z',
      markers: ['M484,72 L497,72 L497,76 L484,76 Z'], redMarkers: ['M14,72 L25,72 L25,76 L14,76 Z'],
      mirror: [338, 100], mirrorChrome: true, handles: [[228, 92]], exhaust: [16, 26],
      deck: [6, 100, 95], roof: [188, 212, 133], door: [212, 340] },
    // Lowrider (1964 Impala hardtop profile): 532 cm long, lowered. Long flat body, chrome side spear and rocker,
    // pillarless hardtop, 13-inch wire wheels tucked in the arches.
    lowrider: { name: 'lowrider', wing: 'none', L: 532, H: 122, axles: [112, 414], tire: [57, 57], rim: [34, 34], rimStyle: 'wire', sill: 11, chrome: true,
      body: 'M2,22 L0,24 L0,74 C0,80 2,84 6,85 L112,88 C132,102 160,116 188,120 C220,122 270,122 300,121 C322,112 346,98 364,91 L522,87 C528,86.5 531,85 532,82 L532,28 C532,24 530,22 526,20 L450,12 W1 L150,11 W0 L40,14 C20,16 8,19 2,22 Z',
      glass: 'M358,93 C340,102 320,112 302,117.5 C270,119 230,119 196,117 C176,110 156,100 140,91 Z',
      pillars: [], belt: 90, shoulder: 'M4,84 L528,84',
      creases: [], cuts: ['M358,91 L360,20', 'M238,91 L236,18'],
      trims: [['M22,66 L512,63.5 L512,61 L22,63.5 Z', 'chrome'], ['M30,15.5 L500,13 L500,16.5 L30,19 Z', 'chrome'], ['M0,40 L9,40 L9,22 L0,24 Z', 'chrome'], ['M522,40 L532,40 L532,22 L524,20 Z', 'chrome']],
      dark: [], head: 'M527,80 L532,80 L532,66 L527,66 Z',
      tail: 'M0,73 L10,73 L10,62 L0,62 Z',
      markers: [], mirror: [355, 92], mirrorChrome: true, handles: [[252, 84]], exhaust: [16, 18],
      deck: [5, 110, 87.5], roof: [196, 222, 121], door: [238, 358] }
  };

  // ---------- Real 3D cars ----------
  // Studio renders of Joe's Sketchfab 3D models (CC BY 4.0, credits in img/cars/credits.html), made by
  // scripts/render-cars.mjs: img/cars/<file>-<paint>.webp, 640 x 240, nose to the right. Cars whose paint is part of
  // a livery texture have one "stock" picture. These shapes draw as pictures; the drawn shapes above stay for old saves.
  // looks = famous street-racer liveries with their own picture (<file>-<look>.webp); picking a paint drops the look.
  // stock = the colour the model came in (its livery, bare steel): that colour shows the "stock" picture, every other
  // colour has its own. fixedWing = the wing is part of the 3D model, so the Tune Shop can't swap it.
  const PHOTO = {
    coupe: { file: 'supra', name: 'Supra', wing: 'hoop', fixedWing: true, looks: { street: 'orange street racer' } },
    gt: { file: 'r34', name: 'Skyline GT-R', wing: 'gt', fixedWing: true, looks: { street: 'silver and blue street racer' } },
    rotary: { file: 'rx7', name: 'RX-7', wing: 'duck', fixedWing: true },
    z350: { file: 'z350', name: '350Z', wing: 'none' },
    charger: { file: 'charger', name: 'Charger', wing: 'none', looks: { movie: 'black Charger with a blower' } },
    eclipse: { file: 'eclipse', name: 'Eclipse', wing: 'gt', fixedWing: true, looks: { street: 'green and purple street racer' } },
    rally: { file: 'evo', name: 'Lancer Evolution', stock: 'red', wing: 'gt', fixedWing: true },
    hatch: { file: 'ae86', name: 'AE86 Trueno', stock: 'white', wing: 'none' },
    // Dec 2026 roster: more tuners, American muscle and supercars, electric cars and an army jeep.
    // race: false = no chase picture for the plain 2D road (live 3D has every car).
    r35: { file: 'r35', name: 'GT-R Nismo', wing: 'gt', fixedWing: true, race: false },
    c7: { file: 'c7', name: 'Corvette C7', wing: 'none', race: false },
    c8: { file: 'c8', name: 'Corvette C8', wing: 'none', race: false },
    model3: { file: 'model3', name: 'Tesla Model 3', wing: 'none', race: false },
    nsx: { file: 'nsx', name: 'NSX-R', wing: 'gt', fixedWing: true, race: false },
    sti: { file: 'sti', name: 'WRX STI', wing: 'roof', fixedWing: true, race: false },
    cyber: { file: 'cyber', name: 'Cybertruck', stock: 'silver', wing: 'none', race: false },
    civic: { file: 'civic', name: 'Civic Type R', stock: 'white', wing: 'gt', fixedWing: true, race: false },
    s15: { file: 's15', name: 'Silvia S15', stock: 'yellow', wing: 'gt', fixedWing: true, race: false },
    huracan: { file: 'huracan', name: 'Huracan race car', stock: 'lime', wing: 'gt', fixedWing: true, race: false },
    willys: { file: 'willys', name: 'army jeep', stock: 'army', wing: 'none', race: false },
    // Jan 2027 roster: classics, supercars, more tuners and police cars.
    miata: { file: 'miata', name: 'Miata', wing: 'none', race: false },
    integra: { file: 'integra', name: 'Integra Type R', wing: 'gt', fixedWing: true, race: false },
    e30: { file: 'e30', name: 'BMW M3', wing: 'lip', fixedWing: true, race: false },
    camaro: { file: 'camaro', name: 'Camaro', wing: 'none', race: false },
    evo6: { file: 'evo6', name: 'Lancer Evolution 6', wing: 'gt', fixedWing: true, race: false },
    malibu: { file: 'malibu', name: 'Chevy Malibu', wing: 'none', race: false },
    phoenix: { file: 'phoenix', name: 'Phoenix muscle car', wing: 'none', race: false },
    c4: { file: 'c4', name: 'Corvette C4', wing: 'none', race: false },
    mustang: { file: 'mustang', name: 'Mustang', wing: 'none', race: false },
    modelt: { file: 'modelt', name: 'Ford Model T', wing: 'none', race: false },
    gullwing: { file: 'gullwing', name: 'Mercedes Gullwing', wing: 'none', race: false },
    p930: { file: 'p930', name: 'Porsche 911 Turbo', wing: 'duck', fixedWing: true, race: false },
    police: { file: 'police', name: 'police car', stock: 'black', wing: 'none', race: false },
    sheriff: { file: 'sheriff', name: 'old police car', stock: 'black', wing: 'none', race: false },
    roadster: { file: 'roadster', name: 'Tesla Roadster', wing: 'none', race: false },
    gt40: { file: 'gt40', name: 'Ford GT40', wing: 'none', race: false },
    countach: { file: 'countach', name: 'Lamborghini Countach', wing: 'gt', fixedWing: true, race: false },
    f40: { file: 'f40', name: 'Ferrari F40', wing: 'gt', fixedWing: true, race: false },
    revuelto: { file: 'revuelto', name: 'Lamborghini Revuelto', wing: 'none', race: false },
    p918: { file: 'p918', name: 'Porsche 918', wing: 'none', race: false },
    laferrari: { file: 'laferrari', name: 'LaFerrari', wing: 'none', race: false }
  };
  const IMG_BASE = (document.currentScript && document.currentScript.src || '').replace(/js\/cars\.js(\?.*)?$/, '') || '';
  const photoSrc = s => { const ph = PHOTO[s.shape], pt = PAINT[s.paint] ? s.paint : ph.stock || 'orange';
    return IMG_BASE + 'img/cars/' + ph.file + '-' + (ph.looks && ph.looks[s.look] ? s.look : pt === ph.stock ? 'stock' : pt) + '.webp'; };

  // ---------- Tune Shop catalog. Prices are in street cash ($100 per star earned). ----------
  const PAINT = {
    orange: ['#ff7a00', 'Sunset orange', 0], black: ['#1c1d22', 'Midnight black', 600], blue: ['#1f5fd6', 'Bay blue', 600],
    red: ['#d81b2a', 'Racing red', 600], white: ['#eef1f5', 'Pearl white', 600], silver: ['#a9b2bd', 'Silver', 600],
    lime: ['#7cdb1e', 'Lime green', 900], yellow: ['#ffc400', 'Taxi yellow', 900], purple: ['#7b2ff0', 'Candy purple', 1200],
    pink: ['#ff3d9a', 'Hot pink', 1200], teal: ['#00b3a4', 'Teal', 1200], gold: ['#c9a227', 'Gold', 2000], army: ['#5a6332', 'Army green', 1500]
  };
  const RIMS = {
    silver: ['#c9d0d8', 'Silver rims', 0], black: ['#2a2c31', 'Black rims', 700], gold: ['#d4a72c', 'Gold rims', 1000],
    bronze: ['#a86b32', 'Bronze rims', 1000], red: ['#e0202e', 'Red rims', 1200], blue: ['#29b6f6', 'Blue rims', 1200], chrome: ['#f4f7fb', 'Chrome spinners', 1800]
  };
  const WINGS = { none: ['No wing', 0], lip: ['Lip spoiler', 500], duck: ['Ducktail', 700], roof: ['Roof spoiler', 700], gt: ['GT wing', 1200], hoop: ['Big hoop wing', 1500] };
  const NEON = {
    none: [null, 'No neon', 0], blue: ['#00e5ff', 'Blue neon', 1000], pink: ['#ff2d95', 'Pink neon', 1000], green: ['#39ff14', 'Green neon', 1000],
    purple: ['#b14cff', 'Purple neon', 1300], orange: ['#ff8c1a', 'Orange neon', 1300], red: ['#ff1744', 'Red neon', 1300]
  };
  const VINYL = { none: ['No vinyl', 0], stripes: ['Racing stripes', 800], side: ['Side stripe', 600], number: ['Race number', 900], panda: ['Two-tone', 1000], checker: ['Checkered flag', 1100], bolt: ['Lightning bolt', 1300] };
  const STANCE = { stock: ['Stock height', 0], low: ['Lowered', 1200] };

  // Prize cars (and counting pictures). Each preset is a full car spec and the name the app says out loud.
  const P = (shape, paint, rims, extra) => Object.assign({ shape, paint, rims, wing: (PHOTO[shape] || SHAPES[shape]).wing, neon: 'none', vinyl: 'none', stance: 'stock' }, extra || {});
  const PRESETS = {
    'coupe-orange': [P('coupe', 'orange', 'silver'), 'orange Supra'],
    'gt-blue': [P('gt', 'blue', 'silver'), 'Bayside blue Skyline GT-R'],
    'rotary-red': [P('rotary', 'red', 'silver'), 'red RX-7'],
    'drift-white': [P('z350', 'silver', 'silver'), 'silver 350Z drift car'],
    'hatch-panda': [P('hatch', 'white', 'silver'), 'black and white AE86'],
    'muscle-black': [P('charger', 'black', 'silver', { look: 'movie' }), 'black Charger with a blower'],
    'exotic-yellow': [P('eclipse', 'lime', 'silver', { look: 'street', neon: 'green' }), 'green street racer Eclipse'],
    'low-purple': [P('z350', 'purple', 'silver'), 'purple 350Z'],
    'rally-blue': [P('rally', 'red', 'silver'), 'Lancer Evolution rally car'],
    'gt-silver': [P('gt', 'silver', 'silver', { look: 'street', neon: 'blue' }), 'silver and blue Skyline GT-R'],
    'coupe-lime': [P('coupe', 'white', 'silver'), 'white Supra'],
    'rotary-yellow': [P('rotary', 'yellow', 'silver'), 'yellow RX-7'],
    'drift-pink': [P('eclipse', 'pink', 'silver', { neon: 'pink' }), 'pink Eclipse'],
    'muscle-red': [P('charger', 'red', 'black'), 'red Charger'],
    'low-teal': [P('z350', 'teal', 'silver'), 'teal 350Z'],
    'rally-white': [P('rotary', 'orange', 'silver'), 'orange RX-7'],
    'coupe-black': [P('coupe', 'black', 'silver', { neon: 'purple' }), 'midnight Supra with neon'],
    'exotic-red': [P('eclipse', 'red', 'silver'), 'red Eclipse'],
    'hatch-orange': [P('z350', 'orange', 'silver'), 'orange 350Z'],
    'gt-gold': [P('gt', 'gold', 'silver', { neon: 'orange' }), 'gold champion Skyline GT-R'],
    // Dec 2026: the bigger roster. Later in the list = more stars to win, so the dream cars take real effort.
    'coupe-street': [P('coupe', 'orange', 'silver', { look: 'street' }), 'orange street racer Supra'],
    'civic-white': [P('civic', 'white', 'silver'), 'white Civic Type R'],
    'sti-blue': [P('sti', 'blue', 'gold'), 'blue WRX STI'],
    's15-drift': [P('s15', 'yellow', 'silver'), 'yellow Silvia S15 drift car'],
    'model3-red': [P('model3', 'red', 'silver'), 'red Tesla Model 3'],
    'nsx-white': [P('nsx', 'white', 'silver'), 'white NSX-R'],
    'c7-blue': [P('c7', 'blue', 'black'), 'blue Corvette C7'],
    'r35-white': [P('r35', 'white', 'black'), 'white GT-R Nismo'],
    'cyber-steel': [P('cyber', 'silver', 'black'), 'Cybertruck'],
    'jeep-army': [P('willys', 'army', 'silver'), 'army jeep'],
    'c8-red': [P('c8', 'red', 'black'), 'red Corvette C8'],
    'huracan-gt3': [P('huracan', 'lime', 'black'), 'green Huracan race car'],
    'r35-black': [P('r35', 'black', 'black', { neon: 'red' }), 'black GT-R Nismo with neon'],
    // Jan 2027: 21 more cars and two special builds. The price in stars goes up as you go (CAR_PRICES in model.js).
    'miata-red': [P('miata', 'red', 'silver'), 'red Miata'],
    'police-car': [P('police', 'black', 'silver'), 'police car'],
    'integra-white': [P('integra', 'white', 'silver'), 'white Integra Type R'],
    'camaro-yellow': [P('camaro', 'yellow', 'silver', { vinyl: 'stripes' }), 'yellow Camaro with stripes'],
    'malibu-teal': [P('malibu', 'teal', 'silver'), 'teal Chevy Malibu'],
    'e30-red': [P('e30', 'red', 'silver'), 'red BMW M3'],
    'model-t': [P('modelt', 'black', 'silver'), 'old-time Ford Model T'],
    'evo6-red': [P('evo6', 'red', 'silver'), 'red Lancer Evolution 6'],
    'c4-purple': [P('c4', 'purple', 'silver'), 'purple Corvette C4'],
    'sheriff-car': [P('sheriff', 'black', 'silver'), 'old police car'],
    'mustang-blue': [P('mustang', 'blue', 'silver'), 'blue Mustang convertible'],
    'phoenix-gold': [P('phoenix', 'gold', 'silver', { vinyl: 'bolt' }), 'gold Phoenix muscle car'],
    'gullwing-silver': [P('gullwing', 'silver', 'silver'), 'silver Mercedes Gullwing'],
    'porsche-black': [P('p930', 'black', 'silver'), 'black Porsche 911 Turbo'],
    'roadster-white': [P('roadster', 'white', 'silver', { neon: 'blue' }), 'white Tesla Roadster'],
    'gt40-orange': [P('gt40', 'orange', 'silver'), 'orange Ford GT40'],
    'countach-white': [P('countach', 'white', 'gold'), 'white Lamborghini Countach'],
    'porsche-918': [P('p918', 'silver', 'silver'), 'silver Porsche 918'],
    'f40-red': [P('f40', 'red', 'silver'), 'red Ferrari F40'],
    'revuelto-orange': [P('revuelto', 'orange', 'silver'), 'orange Lamborghini Revuelto'],
    'laferrari-yellow': [P('laferrari', 'yellow', 'silver'), 'yellow LaFerrari'],
    'police-neon': [P('police', 'blue', 'chrome', { neon: 'blue' }), 'blue police chaser with neon'],
    'laferrari-gold': [P('laferrari', 'gold', 'black', { neon: 'orange' }), 'gold champion LaFerrari']
  };


  const STARTER = Object.assign({}, PRESETS['coupe-orange'][0]);
  let ride = Object.assign({}, STARTER);

  // Darker (f < 0) or lighter (f > 0) shade of a hex colour.
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = s => { const c = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f))); };
    return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
  }
  const f1 = n => (Math.round(n * 10) / 10).toString();
  const el = (tag, a, inner) => '<' + tag + ' ' + Object.keys(a).map(k => k + '="' + a[k] + '"').join(' ') + (inner == null ? '/>' : '>' + inner + '</' + tag + '>');

  // Scale helpers for one car: centimetres -> viewBox units.
  function frame(car) {
    const k = 226 / car.L, X = x => 7 + x * k;
    // The flank between the wheel centres and the window line is drawn 18% shorter (glass and roof keep their real
    // height): the low, sleek poster look. Wheels and arches stay true to size.
    const lo = 36, sq = 0.82, cut = (car.belt - lo) * (1 - sq);
    const Y = h => 86 - (h <= lo ? h : h <= car.belt ? lo + (h - lo) * sq : h - cut) * k;
    // Turns a "x,h" path (M L C Q Z, plus W0/W1 arch cuts) into viewBox coordinates.
    function path(str) {
      const t = str.match(/[A-Za-z]|-?\d*\.?\d+/g) || [];
      let o = '', i = 0;
      while (i < t.length) {
        const c = t[i];
        if (c === 'W') { o += arch(+t[i + 1]); i += 2; continue; }
        if (/[A-Za-z]/.test(c)) { o += c; i++; continue; }
        o += f1(X(+t[i])) + ',' + f1(Y(+t[i + 1])) + ' '; i += 2;
      }
      return o.trim();
    }
    // Arch around wheel i: the circle (tyre + 3 cm) cut through the sill line, going from front to rear over the top.
    function archPts(i) {
      const tr = car.tire[i] / 2, R = (tr + 3) * k, cx = X(car.axles[i]), cy = Y(tr), ys = Y(car.sill);
      const dx = Math.sqrt(Math.max(0, R * R - (ys - cy) * (ys - cy)));
      return { R, cx, cy, ys, x1: cx + dx, x2: cx - dx };
    }
    function arch(i) { const a = archPts(i); return 'L' + f1(a.x1) + ',' + f1(a.ys) + ' A' + f1(a.R) + ',' + f1(a.R) + ' 0 1 0 ' + f1(a.x2) + ',' + f1(a.ys) + ' '; }
    return { k, X, Y, path, archPts };
  }

  // ---------- Wheels: tyre, brake disc + caliper, and a rim design that matches the real car ----------
  function spoke(cx, cy, a, r0, r1, h0, h1) {
    const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    const p = (r, h) => f1(cx + u[0] * r + v[0] * h) + ',' + f1(cy + u[1] * r + v[1] * h);
    return 'M' + p(r0, -h0) + ' L' + p(r1, -h1) + ' L' + p(r1, h1) + ' L' + p(r0, h0) + ' Z ';
  }
  function rimFace(style, cx, cy, rr, fill, dark) {
    const T = Math.PI * 2;
    let d = '', s = '';
    const ring = (n, fn) => { for (let i = 0; i < n; i++) fn(i * T / n - Math.PI / 2); };
    switch (style) {
      case 'five': ring(5, a => { d += spoke(cx, cy, a, rr * 0.18, rr * 0.93, rr * 0.15, rr * 0.12); }); break;
      case 'twin5': ring(5, a => { d += spoke(cx, cy, a - 0.13, rr * 0.2, rr * 0.93, rr * 0.06, rr * 0.06) + spoke(cx, cy, a + 0.13, rr * 0.2, rr * 0.93, rr * 0.06, rr * 0.06); }); break;
      case 'six': ring(6, a => { d += spoke(cx, cy, a, rr * 0.18, rr * 0.9, rr * 0.11, rr * 0.17); }); break;
      case 'seven': ring(7, a => { d += spoke(cx, cy, a, rr * 0.18, rr * 0.93, rr * 0.09, rr * 0.09); }); break;
      case 'ten': ring(10, a => { d += spoke(cx, cy, a, rr * 0.18, rr * 0.94, rr * 0.05, rr * 0.045); }); break;
      case 'mesh': {
        ring(10, a => { d += spoke(cx, cy, a, rr * 0.18, rr * 0.6, rr * 0.05, rr * 0.04); });
        ring(10, a => { d += spoke(cx, cy, a, rr * 0.52, rr * 0.93, rr * 0.035, rr * 0.035).replace(/Z $/, '') ; });
        // the cross-laced outer mesh
        let m = '';
        ring(10, a => { const b = 0.31, p = (r, t) => f1(cx + Math.cos(t) * r) + ',' + f1(cy + Math.sin(t) * r);
          m += 'M' + p(rr * 0.56, a) + ' L' + p(rr * 0.93, a + b) + ' M' + p(rr * 0.56, a) + ' L' + p(rr * 0.93, a - b) + ' '; });
        s += el('path', { d: m, stroke: fill, 'stroke-width': f1(rr * 0.07), fill: 'none', 'stroke-linecap': 'round' });
        s += el('circle', { cx: f1(cx), cy: f1(cy), r: f1(rr * 0.56), fill: 'none', stroke: fill, 'stroke-width': f1(rr * 0.07) });
        break;
      }
      case 'dish8': ring(8, a => { d += spoke(cx, cy, a, rr * 0.18, rr * 0.72, rr * 0.07, rr * 0.07); });
        s += el('circle', { cx: f1(cx), cy: f1(cy), r: f1(rr * 0.85), fill: 'none', stroke: fill, 'stroke-width': f1(rr * 0.27) });
        s += el('circle', { cx: f1(cx), cy: f1(cy), r: f1(rr * 0.72), fill: 'none', stroke: dark, 'stroke-width': f1(rr * 0.03), opacity: '.6' });
        break;
      case 'slot': {
        s += el('circle', { cx: f1(cx), cy: f1(cy), r: f1(rr * 0.93), fill });
        ring(5, a => { const x = cx + Math.cos(a) * rr * 0.56, y = cy + Math.sin(a) * rr * 0.56;
          s += el('ellipse', { cx: f1(x), cy: f1(y), rx: f1(rr * 0.25), ry: f1(rr * 0.11), transform: 'rotate(' + f1(a * 180 / Math.PI) + ' ' + f1(x) + ' ' + f1(y) + ')', fill: '#15161a' }); });
        break;
      }
      case 'wire': {
        let m = '';
        ring(36, a => { const b = 0.42, p = (r, t) => f1(cx + Math.cos(t) * r) + ',' + f1(cy + Math.sin(t) * r);
          m += 'M' + p(rr * 0.24, a) + ' L' + p(rr * 0.93, a + b) + ' '; });
        s += el('path', { d: m, stroke: fill, 'stroke-width': f1(Math.max(0.18, rr * 0.03)), fill: 'none' });
        s += el('circle', { cx: f1(cx), cy: f1(cy), r: f1(rr * 0.27), fill });
        // two-ear knock-off spinner
        d += spoke(cx, cy, -Math.PI / 2 + 0.5, 0, rr * 0.42, rr * 0.08, rr * 0.05) + spoke(cx, cy, Math.PI / 2 + 0.5, 0, rr * 0.42, rr * 0.08, rr * 0.05);
        break;
      }
    }
    return s + (d ? el('path', { d, fill, stroke: dark, 'stroke-width': f1(rr * 0.02) }) : '');
  }
  function wheel(cx, cy, tr, rr, style, rim, id, front) {
    const C = (r, a) => el('circle', Object.assign({ cx: f1(cx), cy: f1(cy), r: f1(r) }, a));
    let s = C(tr, { fill: 'url(#' + id + 't)' });
    s += C(tr - tr * 0.06, { fill: 'none', stroke: '#33363d', 'stroke-width': f1(tr * 0.03) });
    s += C(rr + tr * 0.05, { fill: '#0c0d10' });
    s += C(rr, { fill: shade(rim, -0.6) });
    s += C(rr * 0.72, { fill: 'url(#' + id + 'd)' });                          // brake disc
    const a0 = front ? -1.25 : -1.9, a1 = a0 + 0.85, rc = rr * 0.62;            // caliper on the disc's upper edge
    const pc = (r, a) => f1(cx + Math.cos(a) * r) + ',' + f1(cy + Math.sin(a) * r);
    s += el('path', { d: 'M' + pc(rc, a0) + ' A' + f1(rc) + ',' + f1(rc) + ' 0 0 1 ' + pc(rc, a1), stroke: '#d71920', 'stroke-width': f1(rr * 0.2), fill: 'none', 'stroke-linecap': 'round' });
    s += rimFace(style, cx, cy, rr, 'url(#' + id + 'r)', shade(rim, -0.5));
    s += C(rr * 0.965, { fill: 'none', stroke: shade(rim, 0.35), 'stroke-width': f1(rr * 0.07) });   // polished lip
    s += C(rr * 0.2, { fill: 'url(#' + id + 'r)', stroke: shade(rim, -0.45), 'stroke-width': f1(rr * 0.03) });
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.5708; s += C(rr * 0.035, { cx: f1(cx + Math.cos(a) * rr * 0.12), cy: f1(cy + Math.sin(a) * rr * 0.12), fill: shade(rim, -0.5) }); }
    s += C(tr, { fill: 'url(#' + id + 'w)' });                                  // arch shadow across the top of the wheel
    return s;
  }

  // ---------- Rear wings, built on the car's deck [rear x, front x, deck h] (cm) ----------
  function wingSvg(kind, car, F, paint, id) {
    const [x1, x2, h] = car.deck, P = F.path, dark = shade(paint, -0.45), body = 'url(#' + id + 'b)';
    switch (kind) {
      case 'hoop': {
        // Supra-style: front legs rise off the hatch, a thick blade runs back and drops into the tail.
        const f = Math.min(x2, x1 + 58), t = h + 20;
        return el('path', { d: P(`M${f},${h - 1} C${f - 2},${h + 10} ${f - 7},${t} ${f - 16},${t} L${x1 + 6},${t + 1} C${x1 + 1},${t + 1} ${x1 - 2},${t - 4} ${x1 - 2},${t - 9} L${x1 - 1},${h + 2} L${x1 + 6},${h + 2} L${x1 + 6},${t - 8} C${x1 + 6},${t - 6} ${x1 + 8},${t - 5.5} ${x1 + 11},${t - 5.5} L${f - 18},${t - 6.5} C${f - 13},${t - 6.5} ${f - 9},${h + 6} ${f - 8},${h - 1} Z`), fill: body, stroke: dark, 'stroke-width': '.5' }) +
          el('path', { d: P(`M${x1 + 8},${t - 0.6} L${f - 17},${t - 1.2}`), stroke: '#fff', 'stroke-width': '.7', opacity: '.5', fill: 'none' });
      }
      case 'gt': {
        // Tall twin-upright wing seen from the side: two uprights and a raked airfoil blade with a small end plate.
        const c0 = x1 - 4, c1 = Math.min(x2 + 4, x1 + 40), up = h + 22;
        const post = (x) => el('path', { d: P(`M${x},${h} L${x + 1},${up + 4} L${x + 7},${up + 3.5} L${x + 7},${h} Z`), fill: '#16171b' });
        return post(x1 + 8) + post(x1 + 22) +
          el('path', { d: P(`M${c0},${up + 8} C${c0 + 10},${up + 8.5} ${c1 - 10},${up + 6} ${c1},${up + 3} C${c1 + 1.5},${up + 2.5} ${c1 + 1.5},${up + 0.5} ${c1},${up + 0.5} C${c1 - 12},${up + 1.5} ${c0 + 8},${up + 3} ${c0},${up + 4} Z`), fill: body, stroke: dark, 'stroke-width': '.5' }) +
          el('path', { d: P(`M${c0 - 2},${up + 1} L${c0 + 6},${up + 0.5} L${c0 + 7},${up + 11} L${c0 - 1},${up + 11.5} Z`), fill: '#16171b' }) +
          el('path', { d: P(`M${c0 + 8},${up + 7.2} C${c0 + 16},${up + 7.2} ${c1 - 10},${up + 5.2} ${c1 - 1},${up + 2.6}`), stroke: '#fff', 'stroke-width': '.5', opacity: '.5', fill: 'none' });
      }
      case 'duck': return el('path', { d: P('M' + (x1 - 1) + ',' + (h - 1) + ' L' + (x1 - 3) + ',' + (h + 6) + ' C' + (x1 + 6) + ',' + (h + 5) + ' ' + (x1 + 22) + ',' + (h + 2) + ' ' + (x1 + 34) + ',' + h + ' Z'), fill: body, stroke: dark, 'stroke-width': '.4' });
      case 'lip': return el('path', { d: P('M' + (x1 + 1) + ',' + (h - 0.5) + ' L' + (x1) + ',' + (h + 3.5) + ' C' + (x1 + 6) + ',' + (h + 3) + ' ' + (x1 + 14) + ',' + (h + 1) + ' ' + (x1 + 22) + ',' + h + ' Z'), fill: body, stroke: dark, 'stroke-width': '.4' });
      case 'roof': { const [r1, r2, rh] = car.roof; return el('path', { d: P('M' + r2 + ',' + (rh - 1) + ' L' + (r1 - 10) + ',' + (rh + 2.5) + ' L' + (r1 - 11) + ',' + (rh - 2) + ' L' + (r1 + 2) + ',' + (rh - 6) + ' Z'), fill: body, stroke: dark, 'stroke-width': '.4' }); }
      default: return '';
    }
  }

  // ---------- Vinyl, drawn inside the body outline ----------
  function vinylSvg(kind, car, F, paint) {
    const light = ['white', 'yellow', 'silver', 'lime', 'gold'].includes(paint), ink = light ? '#1c1d22' : '#ffffff';
    const P = F.path, b = car.belt, s = car.sill, [d0, d1] = car.door, L = car.L, mid = (d0 + d1) / 2, cy = (b + s) / 2 + 4;
    switch (kind) {
      case 'stripes': return el('path', { d: P('M0,' + (b - 8) + ' L' + L + ',' + (b - 8) + ' L' + L + ',' + (b - 13) + ' L0,' + (b - 13) + ' Z M0,' + (b - 16) + ' L' + L + ',' + (b - 16) + ' L' + L + ',' + (b - 18.5) + ' L0,' + (b - 18.5) + ' Z'), fill: ink, opacity: '.92' });
      case 'side': return el('path', { d: P('M0,' + (s + 16) + ' L' + L + ',' + (s + 26) + ' L' + L + ',' + (s + 33) + ' L0,' + (s + 22) + ' Z'), fill: ink, opacity: '.88' });
      case 'number': {
        const r = 15 * F.k;
        return el('circle', { cx: f1(F.X(mid)), cy: f1(F.Y(cy)), r: f1(r), fill: '#fff', stroke: '#1c1d22', 'stroke-width': '.8' }) +
          el('text', { x: f1(F.X(mid)), y: f1(F.Y(cy) + r * 0.42), 'font-size': f1(r * 1.25), 'font-weight': '900', 'text-anchor': 'middle', fill: '#1c1d22', 'font-family': 'Arial,sans-serif' }, '86');
      }
      case 'panda': { const sp = car.split || Math.round((b + s) / 2); return el('path', { d: P('M-10,' + sp + ' L' + (L + 10) + ',' + sp + ' L' + (L + 10) + ',-5 L-10,-5 Z'), fill: '#15161a' }); }
      case 'checker': {
        let d = ''; const sq = 7, x0 = d0 - 120 < 10 ? 10 : d0 - 120, h0 = cy - 10;
        for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) { const x = x0 + i * sq, h = h0 + j * sq; d += 'M' + x + ',' + h + ' L' + (x + sq) + ',' + h + ' L' + (x + sq) + ',' + (h + sq) + ' L' + x + ',' + (h + sq) + ' Z '; }
        return el('path', { d: P(d), fill: ink, opacity: '.9' });
      }
      case 'bolt': {
        const a = d0 - 70, z = (d1 - a) / 6;
        return el('path', { d: P('M' + a + ',' + (cy + 4) + ' L' + (a + 3 * z) + ',' + (cy + 9) + ' L' + (a + 2.6 * z) + ',' + (cy + 3) + ' L' + (d1 + 10) + ',' + (cy + 8) + ' L' + (a + 2.8 * z) + ',' + (cy - 10) + ' L' + (a + 3.2 * z) + ',' + (cy - 3) + ' Z'), fill: '#ffd400', stroke: '#1c1d22', 'stroke-width': '.6' });
      }
      default: return '';
    }
  }

  // Draws wheels, wings and vinyl on 3D photo cars (paint is baked into the WebP; neon and stance are separate).
  // Wheels, vinyl and wings on a car picture: see-through layers made from the same 3D model with the same camera
  // (scripts/render-cars.mjs), so they sit exactly on the car. White layers take their colour here.
  function photoTuneLayer(s, id, drop) {
    const ph = PHOTO[s.shape], pt = PAINT[s.paint] ? s.paint : 'orange', paint = (PAINT[pt] || PAINT.orange)[0], light = pt === 'white' || pt === 'silver';
    const layer = (kind, tint, n) => '<image href="' + IMG_BASE + 'img/cars/parts/' + ph.file + '-' + kind + '.webp" x="0" y="' + (drop - 22.5) + '" width="240" height="112.5"' + (tint ? ' data-tint="' + tint + '" filter="url(#' + id + n + ')"' : '') + '/>';
    const tintDef = (hex, n) => { const v = parseInt(hex.slice(1), 16), c = [16, 8, 0].map(b => f1000(((v >> b) & 255) / 255));
      return '<filter id="' + id + n + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="' + c[0] + ' 0 0 0 0 0 ' + c[1] + ' 0 0 0 0 0 ' + c[2] + ' 0 0 0 0 0 1 0"/></filter>'; };
    let defs = '', o = '';
    if (s.vinyl && s.vinyl !== 'none') {
      const dark = light && (s.vinyl === 'stripes' || s.vinyl === 'side') ? '#1c1d22' : null;   // white stripes would vanish on a white car
      if (dark) defs += tintDef(dark, 'v');
      o += layer(s.vinyl, dark, 'v');
    }
    if (s.rims && s.rims !== 'silver' && RIMS[s.rims]) { defs += tintDef(RIMS[s.rims][0], 'r'); o += layer('rims', RIMS[s.rims][0], 'r'); }
    if (!ph.fixedWing && s.wing && s.wing !== 'none' && WINGS[s.wing]) { defs += tintDef(paint, 'w'); o += layer(s.wing, paint, 'w'); }
    return o && (defs ? '<defs>' + defs + '</defs>' : '') + o;
  }
  const f1000 = n => (Math.round(n * 1000) / 1000).toString();

  let uidN = 0;
  // Draws one car. spec = { shape, paint, rims, wing, neon, vinyl, stance }.
  function render(spec, cls) {
    const s0 = Object.assign({}, STARTER, spec || {});
    if (PHOTO[s0.shape]) {
      // Real 3D car picture, with neon glowing under it and "Lowered" sitting it a little lower.
      const neon = (NEON[s0.neon] || NEON.none)[0], drop = s0.stance === 'low' ? 2 : 0;
      const id = 'lgc' + (++uidN);
      return '<svg class="' + (cls || 'art') + ' photo" overflow="visible" viewBox="0 0 240 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false">' +
        (neon ? el('ellipse', { cx: '120', cy: '84', rx: '112', ry: '7', fill: neon, opacity: '.35' }) + el('ellipse', { cx: '120', cy: '83', rx: '94', ry: '2.8', fill: neon, opacity: '.9' }) : '') +
        '<image href="' + photoSrc(s0) + '" x="0" y="' + drop + '" width="240" height="90" preserveAspectRatio="xMidYMax meet"/>' +
        photoTuneLayer(s0, id, drop) + '</svg>';
    }
    const s = s0, car = SHAPES[s.shape] || SHAPES.coupe, F = frame(car), P = F.path;
    const paint = (PAINT[s.paint] || PAINT.orange)[0], rim = (RIMS[s.rims] || RIMS.silver)[0];
    const neon = (NEON[s.neon] || NEON.none)[0], drop = s.stance === 'low' ? 2.6 : 0;
    const id = 'lgc' + (++uidN), H = car.H, b = car.belt, off = h => f1(Math.min(1, Math.max(0, (F.Y(h) - F.Y(H)) / (86 - F.Y(H)))));
    const stop = (h, c) => '<stop offset="' + off(h) + '" stop-color="' + c + '"/>';
    const horizon = Math.round(b * 0.56);
    const glassTop = F.Y(H), glassBot = F.Y(b - 2);
    let o = '<svg class="' + (cls || 'art') + '" viewBox="0 0 240 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false"><defs>' +
      // Glossy paint: bright roof and shoulder, sharp "horizon" reflection, dark tucked-under sills.
      '<linearGradient id="' + id + 'b" gradientUnits="userSpaceOnUse" x1="0" y1="' + f1(F.Y(H)) + '" x2="0" y2="86">' +
        stop(H, shade(paint, 0.5)) + stop(b + 2, shade(paint, 0.22)) + stop(b - 3, shade(paint, 0.42)) + stop(b - 9, shade(paint, 0.1)) +
        stop(horizon + 1, shade(paint, -0.02)) + stop(horizon - 1, shade(paint, -0.24)) + stop(car.sill + 8, shade(paint, -0.42)) + stop(0, shade(paint, -0.62)) +
      '</linearGradient>' +
      '<linearGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="' + f1(glassTop) + '" x2="0" y2="' + f1(glassBot) + '"><stop offset="0" stop-color="#6f86a6"/><stop offset=".45" stop-color="#2b3a52"/><stop offset="1" stop-color="#0c121c"/></linearGradient>' +
      '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + shade(rim, 0.55) + '"/><stop offset=".5" stop-color="' + rim + '"/><stop offset="1" stop-color="' + shade(rim, -0.35) + '"/></linearGradient>' +
      '<radialGradient id="' + id + 't"><stop offset=".6" stop-color="#2a2c32"/><stop offset=".9" stop-color="#16171b"/><stop offset="1" stop-color="#08090b"/></radialGradient>' +
      '<radialGradient id="' + id + 'd"><stop offset=".3" stop-color="#5c6168"/><stop offset=".75" stop-color="#a3a9b1"/><stop offset="1" stop-color="#70757d"/></radialGradient>' +
      '<linearGradient id="' + id + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".45" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9cde6"/></linearGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a68"/><stop offset="1" stop-color="#9c0016"/></linearGradient>' +
      '<linearGradient id="' + id + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b9c2cc"/><stop offset="1" stop-color="#eef2f6"/></linearGradient>' +
      '<linearGradient id="' + id + 'x" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></linearGradient>' +
      '<linearGradient id="' + id + 'i" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#050507"/><stop offset=".55" stop-color="#1a1b20"/><stop offset="1" stop-color="' + shade(paint, -0.55) + '"/></linearGradient>' +
      '<clipPath id="' + id + 'k"><path d="' + P(car.body) + '"/></clipPath>' +
      '<clipPath id="' + id + 'q"><path d="' + P(car.glass) + '"/></clipPath></defs>';
    // Ground: neon glow and contact shadow.
    if (neon) o += el('ellipse', { cx: '120', cy: '84.5', rx: '114', ry: '6.5', fill: neon, opacity: '.3' }) + el('ellipse', { cx: '120', cy: '83', rx: '96', ry: '2.6', fill: neon, opacity: '.9' });
    o += el('ellipse', { cx: '120', cy: '86.4', rx: '112', ry: '3.2', fill: '#000', opacity: '.4' });
    // Wheel wells, then wheels (drawn under the body so a lowered car tucks its tyres).
    [0, 1].forEach(i => { const a = F.archPts(i); o += el('circle', { cx: f1(a.cx), cy: f1(a.cy + drop * 0.4), r: f1(a.R), fill: '#07080a' }); });
    [0, 1].forEach(i => {
      const tr = car.tire[i] / 2 * F.k, rr = car.rim[i] / 2 * F.k;
      o += el('ellipse', { cx: f1(F.X(car.axles[i])), cy: '86', rx: f1(tr * 0.95), ry: '1.4', fill: '#000', opacity: '.6' });
      o += wheel(F.X(car.axles[i]), 86 - tr, tr, rr, car.rimStyle, rim, id, i === 1);
    });
    o += '<g transform="translate(0,' + drop + ')">';
    o += wingSvg(s.wing, car, F, paint, id);
    o += el('path', { d: P(car.body), fill: 'url(#' + id + 'b)' });
    // Everything painted on the body is clipped to it.
    o += '<g clip-path="url(#' + id + 'k)">';
    o += vinylSvg(s.vinyl, car, F, s.paint);
    (car.trims || []).forEach(t => { o += el('path', { d: P(t[0]), fill: t[1] === 'chrome' ? 'url(#' + id + 'c)' : '#1b1c21', stroke: t[1] === 'chrome' ? '#8a939d' : 'none', 'stroke-width': '.3' }); });
    o += el('path', { d: P(car.shoulder), stroke: '#fff', 'stroke-width': '1', fill: 'none', opacity: '.55' });
    (car.creases || []).forEach(c => { o += el('path', { d: P(c), stroke: '#fff', 'stroke-width': '.7', fill: 'none', opacity: '.35' }) + el('path', { d: P(c), stroke: '#000', 'stroke-width': '.7', fill: 'none', opacity: '.22', transform: 'translate(0,.8)' }); });
    (car.cuts || []).forEach(c => { o += el('path', { d: P(c), stroke: '#000', 'stroke-width': '.55', fill: 'none', opacity: '.5' }) + el('path', { d: P(c), stroke: '#fff', 'stroke-width': '.4', fill: 'none', opacity: '.22', transform: 'translate(.6,0)' }); });
    // Volume: light falls from the front, fenders swell over each wheel.
    o += el('rect', { x: '0', y: '0', width: '240', height: '90', fill: 'url(#' + id + 'x)' });
    [0, 1].forEach(i => { const a = F.archPts(i), R = a.R + 5 * F.k;
      o += el('path', { d: 'M' + f1(a.cx + R) + ',' + f1(a.cy) + ' A' + f1(R) + ',' + f1(R) + ' 0 0 0 ' + f1(a.cx - R) + ',' + f1(a.cy), stroke: '#fff', 'stroke-width': f1(3 * F.k), fill: 'none', opacity: '.07' }); });
    o += el('path', { d: P('M-10,' + (car.sill + 9) + ' L' + (car.L + 10) + ',' + (car.sill + 9) + ' L' + (car.L + 10) + ',-5 L-10,-5 Z'), fill: '#000', opacity: '.28' });   // side skirt in shadow
    o += '</g>';
    // Fender lips (and the wide blister flares on the GT-R and 22B).
    [0, 1].forEach(i => {
      const a = F.archPts(i), fl = (car.flare || 0) * F.k, R = a.R + fl / 2;
      const dx = Math.sqrt(Math.max(0, R * R - (a.ys - a.cy) * (a.ys - a.cy)));
      const d = 'M' + f1(a.cx + dx) + ',' + f1(a.ys) + ' A' + f1(R) + ',' + f1(R) + ' 0 1 0 ' + f1(a.cx - dx) + ',' + f1(a.ys);
      if (fl) o += el('path', { d, stroke: 'url(#' + id + 'b)', 'stroke-width': f1(fl), fill: 'none' });
      o += el('path', { d: 'M' + f1(a.cx + Math.sqrt(Math.max(0, (R + fl / 2) ** 2 - (a.ys - a.cy) ** 2))) + ',' + f1(a.ys) + ' A' + f1(R + fl / 2) + ',' + f1(R + fl / 2) + ' 0 1 0 ' + f1(a.cx - Math.sqrt(Math.max(0, (R + fl / 2) ** 2 - (a.ys - a.cy) ** 2))) + ',' + f1(a.ys), stroke: shade(paint, -0.5), 'stroke-width': '.6', fill: 'none' });
    });
    if (car.scoopSide) o += el('path', { d: P(car.scoopSide), fill: 'url(#' + id + 'i)', stroke: shade(paint, -0.5), 'stroke-width': '.5' });
    if (car.scoop) o += el('path', { d: P(car.scoop), fill: 'url(#' + id + 'b)', stroke: shade(paint, -0.45), 'stroke-width': '.4' }) + el('path', { d: P(car.scoopMouth), fill: '#0b0c0f' });
    (car.dark || []).forEach(d => { o += el('path', { d: P(d), fill: '#0d0e12', opacity: '.92' }); });
    (car.vents || []).forEach(d => { o += el('path', { d: P(d), stroke: shade(paint, -0.2), 'stroke-width': '.5', fill: 'none' }); });
    // Glass: black canopy (NSX), side windows with sky reflection, pillars.
    if (car.canopy) o += el('path', { d: P(car.canopy), fill: '#111216' });
    o += el('path', { d: P(car.glass), fill: 'url(#' + id + 'g)', stroke: car.chrome ? '#e8eef4' : '#0a0b0e', 'stroke-width': car.chrome ? '.9' : '.7' });
    if (car.glass2) o += el('path', { d: P(car.glass2), fill: 'url(#' + id + 'g)', stroke: '#0a0b0e', 'stroke-width': '.5' });
    const gx = F.X(car.door[0] + (car.door[1] - car.door[0]) * 0.55), gw = 14, sl = (glassBot - glassTop) * 0.55;
    o += '<g clip-path="url(#' + id + 'q)">' +
      el('path', { d: 'M' + f1(gx) + ',' + f1(glassTop) + ' L' + f1(gx + gw) + ',' + f1(glassTop) + ' L' + f1(gx + gw - sl) + ',' + f1(glassBot) + ' L' + f1(gx - sl) + ',' + f1(glassBot) + ' Z', fill: '#d8ecff', opacity: '.22' }) +
      el('path', { d: 'M' + f1(gx + gw + 4) + ',' + f1(glassTop) + ' L' + f1(gx + gw + 7) + ',' + f1(glassTop) + ' L' + f1(gx + gw + 7 - sl) + ',' + f1(glassBot) + ' L' + f1(gx + gw + 4 - sl) + ',' + f1(glassBot) + ' Z', fill: '#d8ecff', opacity: '.18' }) + '</g>';
    (car.pillars || []).forEach(p => { o += el('path', { d: P(p), fill: '#101115' }); });
    // Mirror, door handles, blower, lights.
    { // Door mirror: a teardrop housing on a short stalk at the foot of the A-pillar.
      const [mx, mh] = car.mirror;
      o += el('path', { d: P(`M${mx + 4},${mh} L${mx + 6},${mh + 3} L${mx + 2},${mh + 3} Z`), fill: '#15161a' });
      o += el('path', { d: P(`M${mx - 8},${mh + 5} C${mx - 8},${mh + 8} ${mx - 4},${mh + 9.5} ${mx + 1},${mh + 9.5} C${mx + 5},${mh + 9.5} ${mx + 7},${mh + 7} ${mx + 7},${mh + 4.5} C${mx + 7},${mh + 2.5} ${mx + 5},${mh + 2} ${mx + 1},${mh + 2} C${mx - 4},${mh + 2} ${mx - 8},${mh + 3} ${mx - 8},${mh + 5} Z`),
        fill: car.mirrorChrome ? 'url(#' + id + 'c)' : shade(paint, -0.08), stroke: '#0a0b0e', 'stroke-width': '.4' });
    }
    (car.handles || []).forEach(([x, h]) => { o += el('path', { d: P('M' + (x - 7) + ',' + h + ' L' + (x + 7) + ',' + h), stroke: '#0a0b0e', 'stroke-width': '1.3', 'stroke-linecap': 'round', opacity: '.6' }); });
    if (car.blower) {
      // Supercharger through the hood: chrome case, belt drive, black bug-catcher scoop.
      const [x1, x2, h] = car.blower;
      o += el('path', { d: P(`M${x1},${h} L${x1 + 2},${h + 12} L${x2 - 2},${h + 12} L${x2},${h} Z`), fill: 'url(#' + id + 'c)', stroke: '#5f6872', 'stroke-width': '.4' }) +
        el('path', { d: P(`M${x1 + 4},${h + 3} L${x2 - 4},${h + 3} M${x1 + 4},${h + 6} L${x2 - 4},${h + 6} M${x1 + 4},${h + 9} L${x2 - 4},${h + 9}`), stroke: '#7a828c', 'stroke-width': '.5' }) +
        el('path', { d: P(`M${x1 + 8},${h + 12} L${x1 + 9},${h + 16} L${x2 - 8},${h + 16} L${x2 - 7},${h + 12} Z`), fill: 'url(#' + id + 'c)', stroke: '#5f6872', 'stroke-width': '.4' }) +
        el('path', { d: P(`M${x1 + 10},${h + 16} L${x1 + 6},${h + 30} L${x2 - 4},${h + 30} L${x2 - 10},${h + 16} Z`), fill: '#1d1f24', stroke: '#45484f', 'stroke-width': '.4' }) +
        el('path', { d: P(`M${x2 - 4},${h + 30} L${x2 - 10},${h + 16} L${x2 - 7},${h + 16} L${x2 - 1},${h + 30} Z`), fill: '#0b0c0f' });
    }
    o += el('path', { d: P(car.head), fill: 'url(#' + id + 'h)', stroke: '#23262c', 'stroke-width': '.5' });
    (car.projectors || []).forEach(([x, h, r]) => { o += el('circle', { cx: f1(F.X(x)), cy: f1(F.Y(h)), r: f1(r * F.k), fill: '#ffffff', stroke: '#8fa3bd', 'stroke-width': '.3' }); });
    if (car.fog) o += el('path', { d: P(car.fog), fill: '#fff4c2', stroke: '#23262c', 'stroke-width': '.4' });
    o += el('path', { d: P(car.tail), fill: 'url(#' + id + 'l)', stroke: '#3a0008', 'stroke-width': '.4' });
    (car.markers || []).forEach(m => { o += el('path', { d: P(m), fill: '#ffa21a', stroke: '#5a3200', 'stroke-width': '.3' }); });
    (car.redMarkers || []).forEach(m => { o += el('path', { d: P(m), fill: '#e0202e', stroke: '#3a0008', 'stroke-width': '.3' }); });
    if (car.exhaust) { const [x, h] = car.exhaust; o += el('ellipse', { cx: f1(F.X(x)), cy: f1(F.Y(h)), rx: f1(5 * F.k), ry: f1(2.6 * F.k), fill: '#2b2d33', stroke: '#c9d0d8', 'stroke-width': '.5' }); }
    o += '</g>';
    return o + '</svg>';
  }

  // Token -> picture. "car:<preset>" draws a prize car, "car:ride" draws the child's own car; anything else is an emoji.
  function art(x, cls) {
    if (typeof x !== 'string' || x.slice(0, 4) !== 'car:') return x;
    const k = x.slice(4);
    if (k === 'ride') return render(ride, cls);
    return PRESETS[k] ? render(PRESETS[k][0], cls) : x;
  }
  const isCar = x => typeof x === 'string' && x.slice(0, 4) === 'car:';

  // ---------- Tune Shop data: what each kind of part is, its price, its spoken name ----------
  const SHOP = [
    { id: 'paint', label: 'Paint', ico: '🎨', list: PAINT, name: v => v[1], price: v => v[2], swatch: v => v[0] },
    { id: 'rims', label: 'Wheels', ico: '⚙️', list: RIMS, name: v => v[1], price: v => v[2], swatch: v => v[0] },
    { id: 'wing', label: 'Wings', ico: '🏁', list: WINGS, name: v => v[0], price: v => v[1] },
    { id: 'neon', label: 'Neon', ico: '💡', list: NEON, name: v => v[1], price: v => v[2], swatch: v => v[0] || '#333' },
    { id: 'vinyl', label: 'Vinyl', ico: '⚡', list: VINYL, name: v => v[0], price: v => v[1] },
    { id: 'stance', label: 'Stance', ico: '⬇️', list: STANCE, name: v => v[0], price: v => v[1] }
  ];
  const CASH_PER_STAR = 100;

  window.LGCars = { SHAPES, PHOTO, photoSrc, PAINT, RIMS, WINGS, NEON, VINYL, STANCE, PRESETS, SHOP, STARTER, CASH_PER_STAR, render, art, isCar,
    setRide(spec) { ride = Object.assign({}, STARTER, spec || {}); }, getRide: () => Object.assign({}, ride) };
})();
