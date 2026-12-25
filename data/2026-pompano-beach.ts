import type { Trip } from "./types";

const trip: Trip = {
  slug: "2026-pompano-beach",
  title: "Pompano Beach",
  year: 2026,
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
      name: "Pompano Beach",
      country: "United States",
      coords: [-80.12, 26.24],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Richmond",
      to: "Pompano Beach",
      mode: "car",
      date: "2026",
    },
  ],
};

export default trip;
