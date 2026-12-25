import type { Trip } from "./types";

const trip: Trip = {
  slug: "2025-deerfield-beach",
  title: "Deerfield Beach",
  year: 2025,
  bounds: [
    [-81.5, 25.5],
    [-76.5, 38.5],
  ],
  stops: [
    {
      name: "Richmond",
      country: "United States",
      coords: [-77.46, 37.54],
      labelOffset: [-10, -8],
      labelAnchor: "end",
    },
    {
      name: "Deerfield Beach",
      country: "United States",
      coords: [-80.10, 26.32],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Richmond",
      to: "Deerfield Beach",
      mode: "car",
      date: "2025",
    },
  ],
};

export default trip;
