
export interface DivineThread {
  sourceRef: string;
  targetRef: string;
  type: 'prophecy' | 'fulfillment' | 'parallel';
}

// Map: Book -> Chapter -> VerseNumber -> Thread[]
// Note: Book names must match exactly with constants.ts BIBLE_DATA names
export const DIVINE_THREADS: Record<string, Record<number, Record<number, DivineThread[]>>> = {
  "Genesis": {
    3: {
      15: [{ sourceRef: "Genesis 3:15", targetRef: "Galatians 4:4", type: 'prophecy' }]
    },
    12: {
      3: [{ sourceRef: "Genesis 12:3", targetRef: "Acts 3:25", type: 'prophecy' }]
    },
    49: {
      10: [{ sourceRef: "Genesis 49:10", targetRef: "Revelation 5:5", type: 'prophecy' }]
    }
  },
  "Psalms": {
    22: {
      1: [{ sourceRef: "Psalm 22:1", targetRef: "Matthew 27:46", type: 'prophecy' }],
      16: [{ sourceRef: "Psalm 22:16", targetRef: "John 20:25", type: 'prophecy' }],
      18: [{ sourceRef: "Psalm 22:18", targetRef: "Matthew 27:35", type: 'prophecy' }]
    },
    110: {
      1: [{ sourceRef: "Psalm 110:1", targetRef: "Hebrews 1:13", type: 'prophecy' }]
    }
  },
  "Isaiah": {
    7: {
      14: [{ sourceRef: "Isaiah 7:14", targetRef: "Matthew 1:23", type: 'prophecy' }]
    },
    9: {
      6: [{ sourceRef: "Isaiah 9:6", targetRef: "Luke 2:11", type: 'prophecy' }]
    },
    53: {
      5: [{ sourceRef: "Isaiah 53:5", targetRef: "1 Peter 2:24", type: 'prophecy' }],
      7: [{ sourceRef: "Isaiah 53:7", targetRef: "Acts 8:32-33", type: 'prophecy' }]
    }
  },
  "Micah": {
    5: {
      2: [{ sourceRef: "Micah 5:2", targetRef: "Matthew 2:1", type: 'prophecy' }]
    }
  },
  "Zechariah": {
    9: {
      9: [{ sourceRef: "Zechariah 9:9", targetRef: "Matthew 21:5", type: 'prophecy' }]
    }
  },
  // New Testament Back-links (Fulfillment -> Prophecy)
  "Matthew": {
    1: {
      23: [{ sourceRef: "Matthew 1:23", targetRef: "Isaiah 7:14", type: 'fulfillment' }]
    },
    2: {
      1: [{ sourceRef: "Matthew 2:1", targetRef: "Micah 5:2", type: 'fulfillment' }]
    },
    27: {
      35: [{ sourceRef: "Matthew 27:35", targetRef: "Psalm 22:18", type: 'fulfillment' }],
      46: [{ sourceRef: "Matthew 27:46", targetRef: "Psalm 22:1", type: 'fulfillment' }]
    }
  },
  "1 Peter": {
    2: {
      24: [{ sourceRef: "1 Peter 2:24", targetRef: "Isaiah 53:5", type: 'fulfillment' }]
    }
  }
};
