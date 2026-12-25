import type { Trip } from "./types";
import southeastAsia2026 from "./2026-southeast-asia";
import iberianPeninsula2024 from "./2024-iberian-peninsula";
import crossCountry2021 from "./2021-cross-country";
import puertoRico2017 from "./2017-puerto-rico";
import colombia2018 from "./2018-colombia";
import westernEurope2018 from "./2018-western-europe";
import southeastAsia2016 from "./2016-southeast-asia";
import dominicanRepublic2016 from "./2016-dominican-republic";
import centralNorthAmerica2013 from "./2013-central-north-america";
import bulgariaTurkey2007 from "./2007-bulgaria-turkey";
import grandCayman2008 from "./2008-grand-cayman";
import winnipeg2009 from "./2009-winnipeg";
import chicagoMontrealQuebec2025 from "./2025-chicago-montreal-quebec";
import mexico2021 from "./2021-mexico";
import peru2012 from "./2012-peru";
import costaRica2012 from "./2012-costa-rica";
import oahu2022 from "./2023-oahu";
import rivieraMaya2023 from "./2023-riviera-maya";
import sanFrancisco2023 from "./2023-san-francisco";
import yosemite2023 from "./2023-yosemite";
import nicaragua2017 from "./2017-nicaragua";
import oaxacoCoast2017 from "./2017-oaxaca-coast";
import costaRica2018 from "./2018-costa-rica";
import bostonMontreal2018 from "./2018-boston-montreal";
import mexico2015 from "./2015-mexico";
import paris2019 from "./2019-paris";
import deerfieldBeach2025 from "./2025-deerfield-beach";
import nycMiami2015 from "./2015-nyc-miami";
import pompanoBeach2026 from "./2026-pompano-beach";
import richmondPhilly2025 from "./2025-richmond-philly";
import richmondPhilly2011 from "./2011-richmond-philly";
import roadTripSdRichmond2025 from "./2025-road-trip-sd-richmond";

// Add new trips here — they'll automatically appear on the index page
export const trips: Trip[] = [
  southeastAsia2026,
  pompanoBeach2026,
  chicagoMontrealQuebec2025,
  deerfieldBeach2025,
  richmondPhilly2025,
  roadTripSdRichmond2025,
  iberianPeninsula2024,
  rivieraMaya2023,
  sanFrancisco2023,
  yosemite2023,
  oahu2022,
  crossCountry2021,
  mexico2021,
  paris2019,
  colombia2018,
  westernEurope2018,
  costaRica2018,
  bostonMontreal2018,
  southeastAsia2016,
  dominicanRepublic2016,
  nycMiami2015,
  mexico2015,
  nicaragua2017,
  oaxacoCoast2017,
  puertoRico2017,
  centralNorthAmerica2013,
  peru2012,
  costaRica2012,
  richmondPhilly2011,
  grandCayman2008,
  winnipeg2009,
  bulgariaTurkey2007,
];

export function getTripBySlug(slug: string): Trip | undefined {
  return trips.find((t) => t.slug === slug);
}
