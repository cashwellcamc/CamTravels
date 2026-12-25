import type { Trip } from "./types";

const trip: Trip = {
  slug: "2019-paris",
  title: "Paris",
  year: 2019,
  departureFrom: "NYC",
  bounds: [
    [0.5, 47.5],
    [4.5, 50.0],
  ],
  stops: [
    {
      name: "Paris",
      country: "France",
      coords: [2.349, 48.864],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Washington DC",
      to: "Paris",
      mode: "flight",
      date: "2019",
    },
    {
      number: 2,
      from: "Paris",
      to: "Washington DC",
      mode: "flight",
      date: "2019",
    },
  ],
};

export default trip;
