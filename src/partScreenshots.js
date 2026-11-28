import {loadLocales} from './loadLocales';
// Positions use original image coordinates, never mirrored for RTL.
export const partScreenshots = [
  {id: 'perfect-ak190', section: 'perfect', file: 'perfect-ak190.webp', width: 1920, height: 1080, marks: [[18, 40], [78.7, 48.5], [44, 63]]},
  {
    "id": "base-workshop",
    "section": "materials",
    "file": "base-workshop.jpg",
    "marks": [
      [
        52,
        54
      ],
      [
        39,
        29
      ]
    ]
  },
  {
    "id": "campaign-auto-disassembly",
    "section": "campaign",
    "file": "campaign-auto-disassembly.jpg",
    "marks": [
      [
        7.3,
        94
      ],
      [
        64,
        82
      ]
    ]
  },
  {
    "id": "conversion-selection",
    "section": "blueprints",
    "file": "conversion-selection.jpg",
    "marks": [
      [
        10,
        14
      ],
      [
        55,
        27
      ],
      [
        87,
        13
      ],
      [
        80,
        91
      ]
    ]
  },
  {
    "id": "conversion-filter",
    "section": "blueprints",
    "file": "conversion-filter.jpg",
    "marks": [
      [
        88,
        12
      ],
      [
        18,
        32
      ],
      [
        18,
        54
      ],
      [
        60,
        85
      ]
    ]
  },
  {
    "id": "conversion-store",
    "section": "blueprints",
    "file": "conversion-store.jpg",
    "marks": [
      [
        8,
        28
      ],
      [
        74,
        5
      ],
      [
        43,
        31
      ],
      [
        86,
        53
      ]
    ]
  },
  {
    "id": "dismantling",
    "section": "dismantle",
    "file": "dismantling.jpg",
    "marks": [
      [
        8,
        36
      ],
      [
        21,
        47
      ],
      [
        58,
        19
      ],
      [
        79,
        88
      ]
    ]
  },
  {
    "id": "alliance-store",
    "section": "sources",
    "file": "alliance-store.jpg",
    "marks": [
      [
        91,
        13
      ],
      [
        91,
        32
      ],
      [
        60,
        58
      ]
    ]
  },
  {
    "id": "arena-store",
    "section": "sources",
    "file": "arena-store.jpg",
    "marks": [
      [
        15,
        50
      ],
      [
        53,
        25
      ],
      [
        10,
        12
      ]
    ]
  }
];

export const screenshotCopy = loadLocales(import.meta.glob('./features/part-screenshots/locales/*.json', {eager:true, import:'default'}));
