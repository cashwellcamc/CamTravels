import type { Trip } from "./types";

const trip: Trip = {
  slug: "2009-winnipeg",
  title: "Winnipeg",
  year: 2009,
  departureFrom: "DC",
  bounds: [
    [-98.5, 44.0],
    [-91.5, 51.0],
  ],
  stops: [
    {
      name: "Minneapolis",
      country: "United States",
      coords: [-93.265, 44.978],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
    {
      name: "Winnipeg",
      country: "Canada",
      coords: [-97.138, 49.899],
      labelOffset: [-10, -8],
      labelAnchor: "end",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Washington DC",
      to: "Minneapolis",
      mode: "flight",
      date: "2009",
    },
    {
      number: 2,
      from: "Minneapolis",
      to: "Winnipeg",
      mode: "car",
      date: "2009",
    },
    {
      number: 3,
      from: "Winnipeg",
      to: "Minneapolis",
      mode: "car",
      date: "2009",
    },
    {
      number: 4,
      from: "Minneapolis",
      to: "Washington DC",
      mode: "flight",
      date: "2009",
    },
  ],
};

export default trip;
