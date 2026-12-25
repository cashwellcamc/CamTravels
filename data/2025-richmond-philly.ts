import type { Trip } from "./types";

const trip: Trip = {
  slug: "2025-richmond-philly",
  title: "Richmond → Philadelphia",
  year: 2025,
  bounds: [
    [-78.5, 37.0],
    [-74.0, 40.5],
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
      name: "Wilmington",
      country: "United States",
      coords: [-75.55, 39.75],
      labelOffset: [10, -8],
      labelAnchor: "start",
    },
    {
      name: "Philadelphia",
      country: "United States",
      coords: [-75.16, 39.95],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Richmond",
      to: "Wilmington",
      mode: "car",
      date: "2025",
    },
    {
      number: 2,
      from: "Wilmington",
      to: "Philadelphia",
      mode: "car",
      date: "2025",
    },
  ],
};

export default trip;
