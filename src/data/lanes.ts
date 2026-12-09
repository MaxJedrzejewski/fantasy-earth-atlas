// Hand-authored ship lanes (artistic, along real routes). Ships ping-pong along them.
export const LANES: [number, number][][] = [
  // North Atlantic: New York to the Channel
  [[-71, 39.6], [-60, 41.2], [-45, 44.5], [-30, 47.2], [-17, 48.6], [-7, 49.2]],
  // Suez to the Indian Ocean
  [[34.2, 26.5], [38.6, 19.8], [43.0, 12.9], [51, 12.4], [60, 9.6], [70, 6.6], [79, 5.2], [88, 5.6], [94.5, 5.9]],
  // Malacca to the South China Sea
  [[97.5, 5.3], [101.3, 2.6], [104.4, 1.5], [107.5, 5.8], [111, 10.8], [115, 16.4], [119.6, 21.4], [124, 27]],
  // Trans-Pacific, from California westward
  [[-124, 36], [-133, 33.5], [-145, 30], [-157, 26], [-168, 22.5], [-177, 20]],
  // Gulf of Guinea round the Cape of Good Hope to the Indian Ocean
  [[-10, 2], [-2, -10], [5, -22], [12, -32], [18, -36.5], [26, -37], [34, -34], [42, -28], [55, -22]],
  // Mediterranean: Gibraltar to the Levant
  [[-4, 36.2], [2, 37.5], [8, 38.4], [11.8, 37.9], [13, 36.6], [16, 35.5], [22, 34.4], [28, 33.6], [32.5, 32.6]],
  // Caribbean to the Canaries
  [[-64, 21], [-55, 23], [-45, 25.5], [-35, 27.5], [-26, 28.8], [-19.8, 28.6]],
  // Tasman Sea: Sydney to New Zealand
  [[152.6, -34.2], [158, -35.6], [165, -37.6], [171.4, -39.4]],
];
