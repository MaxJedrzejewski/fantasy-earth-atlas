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
];
