import type { Trip } from "./types";

const trip: Trip = {
  slug: "2023-yosemite",
  title: "Yosemite Drive",
  year: 2023,
  bounds: [
    [-121.0, 32.0],
    [-116.5, 38.5],
  ],
  mapWidth: 440,
  mapHeight: 680,
  stops: [
    {
      name: "Point Loma",
      country: "United States",
      coords: [-117.237, 32.674],
      labelOffset: [10, 8],
      labelAnchor: "start",
    },
    {
      name: "Fresno",
      country: "United States",
      coords: [-119.772, 36.737],
      labelOffset: [10, -8],
      labelAnchor: "start",
    },
    {
      name: "Yosemite",
      country: "United States",
      coords: [-119.538, 37.746],
      labelOffset: [-10, -8],
      labelAnchor: "end",
    },
  ],
  legs: [
    {
      number: 1,
      from: "Point Loma",
      to: "Fresno",
      mode: "car",
      date: "2023",
    },
    {
      number: 2,
      from: "Fresno",
      to: "Yosemite",
      mode: "car",
      date: "2023",
    },
    {
      number: 3,
      from: "Yosemite",
      to: "Fresno",
      mode: "car",
      date: "2023",
    },
    {
      number: 4,
      from: "Fresno",
      to: "Point Loma",
      mode: "car",
      date: "2023",
    },
  ],
};

export default trip;
