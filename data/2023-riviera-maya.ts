import type { Trip } from "./types";

const trip: Trip = {
  slug: "2023-riviera-maya",
  title: "Playa del Carmen & Tulum",
  year: 2023,
  departureFrom: "San Diego",
  bounds: [
    [-87.6, 19.9],
    [-86.7, 21.2],
  ],
  stops: [
    {
      name: "Playa del Carmen",
      country: "Mexico",
      coords: [-87.08, 20.63],
      labelOffset: [-10, -10],
      labelAnchor: "end",
    },
    {
      name: "Tulum",
      country: "Mexico",
      coords: [-87.46, 20.21],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Washington DC",
      to: "Playa del Carmen",
      mode: "flight",
      date: "2023",
    },
    {
      number: 2,
      from: "Playa del Carmen",
      to: "Tulum",
      mode: "car",
      date: "2023",
    },
  ],
};

export default trip;
