import type { Trip } from "./types";

const trip: Trip = {
  slug: "2015-nyc-miami",
  title: "NYC → Miami",
  year: 2015,
  bounds: [
    [-82.0, 25.0],
    [-73.0, 41.5],
  ],
  stops: [
    {
      name: "New York City",
      country: "United States",
      coords: [-74.006, 40.712],
      labelOffset: [10, -8],
      labelAnchor: "start",
    },
    {
      name: "Miami",
      country: "United States",
      coords: [-80.19, 25.77],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "New York City",
      to: "Miami",
      mode: "flight",
      date: "2015",
    },
  ],
};

export default trip;
