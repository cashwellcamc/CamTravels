import type { Trip } from "./types";

const trip: Trip = {
  slug: "2023-san-francisco",
  title: "San Francisco",
  year: 2023,
  departureFrom: "San Diego",
  bounds: [
    [-123.5, 37.0],
    [-121.5, 38.5],
  ],
  stops: [
    {
      name: "San Francisco",
      country: "United States",
      coords: [-122.419, 37.775],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Washington DC",
      to: "San Francisco",
      mode: "flight",
      date: "2023",
    },
    {
      number: 2,
      from: "San Francisco",
      to: "Washington DC",
      mode: "flight",
      date: "2023",
    },
  ],
};

export default trip;
