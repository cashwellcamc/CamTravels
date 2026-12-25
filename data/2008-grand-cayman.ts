import type { Trip } from "./types";

const trip: Trip = {
  slug: "2008-grand-cayman",
  title: "Grand Cayman",
  year: 2008,
  departureFrom: "DC",
  bounds: [
    [-82.0, 19.0],
    [-79.5, 26.5],
  ],
  stops: [
    {
      name: "Grand Cayman",
      country: "Cayman Islands",
      coords: [-81.37, 19.31],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Washington DC",
      to: "Miami",
      mode: "flight",
      date: "2008",
    },
    {
      number: 2,
      from: "Miami",
      to: "Grand Cayman",
      mode: "cruise",
      date: "2008",
    },
    {
      number: 3,
      from: "Grand Cayman",
      to: "Miami",
      mode: "cruise",
      date: "2008",
    },
  ],
};

export default trip;
