export type AirportRegion = "Europe" | "Middle East" | "North America" | "Asia" | "Other";

export type AirportInfo = {
  code: string;
  name: string;
  city: string;
  country: string;
  region: AirportRegion;
  lowCostHub?: boolean;
};

export const AIRPORTS: Record<string, AirportInfo> = {
  AMS: {
    code: "AMS",
    name: "Amsterdam Schiphol",
    city: "Amsterdam",
    country: "Netherlands",
    region: "Europe"
  },
  ATH: {
    code: "ATH",
    name: "Athens International",
    city: "Athens",
    country: "Greece",
    region: "Europe",
    lowCostHub: true
  },
  BCN: {
    code: "BCN",
    name: "Barcelona El Prat",
    city: "Barcelona",
    country: "Spain",
    region: "Europe",
    lowCostHub: true
  },
  BER: {
    code: "BER",
    name: "Berlin Brandenburg",
    city: "Berlin",
    country: "Germany",
    region: "Europe",
    lowCostHub: true
  },
  BGY: {
    code: "BGY",
    name: "Milan Bergamo",
    city: "Milan",
    country: "Italy",
    region: "Europe",
    lowCostHub: true
  },
  BOD: {
    code: "BOD",
    name: "Bordeaux Merignac",
    city: "Bordeaux",
    country: "France",
    region: "Europe",
    lowCostHub: true
  },
  BRU: {
    code: "BRU",
    name: "Brussels Airport",
    city: "Brussels",
    country: "Belgium",
    region: "Europe"
  },
  BUD: {
    code: "BUD",
    name: "Budapest Ferenc Liszt",
    city: "Budapest",
    country: "Hungary",
    region: "Europe",
    lowCostHub: true
  },
  BVA: {
    code: "BVA",
    name: "Paris Beauvais",
    city: "Paris",
    country: "France",
    region: "Europe",
    lowCostHub: true
  },
  CDG: {
    code: "CDG",
    name: "Paris Charles de Gaulle",
    city: "Paris",
    country: "France",
    region: "Europe"
  },
  CIA: {
    code: "CIA",
    name: "Rome Ciampino",
    city: "Rome",
    country: "Italy",
    region: "Europe",
    lowCostHub: true
  },
  CPH: {
    code: "CPH",
    name: "Copenhagen",
    city: "Copenhagen",
    country: "Denmark",
    region: "Europe"
  },
  CRL: {
    code: "CRL",
    name: "Brussels Charleroi",
    city: "Brussels",
    country: "Belgium",
    region: "Europe",
    lowCostHub: true
  },
  DOH: {
    code: "DOH",
    name: "Doha Hamad",
    city: "Doha",
    country: "Qatar",
    region: "Middle East"
  },
  DUB: {
    code: "DUB",
    name: "Dublin",
    city: "Dublin",
    country: "Ireland",
    region: "Europe",
    lowCostHub: true
  },
  DXB: {
    code: "DXB",
    name: "Dubai International",
    city: "Dubai",
    country: "United Arab Emirates",
    region: "Middle East"
  },
  FCO: {
    code: "FCO",
    name: "Rome Fiumicino",
    city: "Rome",
    country: "Italy",
    region: "Europe"
  },
  FRA: {
    code: "FRA",
    name: "Frankfurt",
    city: "Frankfurt",
    country: "Germany",
    region: "Europe"
  },
  HEL: {
    code: "HEL",
    name: "Helsinki Vantaa",
    city: "Helsinki",
    country: "Finland",
    region: "Europe"
  },
  IST: {
    code: "IST",
    name: "Istanbul",
    city: "Istanbul",
    country: "Turkiye",
    region: "Europe"
  },
  JFK: {
    code: "JFK",
    name: "John F. Kennedy",
    city: "New York",
    country: "United States",
    region: "North America"
  },
  KRK: {
    code: "KRK",
    name: "Krakow",
    city: "Krakow",
    country: "Poland",
    region: "Europe",
    lowCostHub: true
  },
  KUN: {
    code: "KUN",
    name: "Kaunas",
    city: "Kaunas",
    country: "Lithuania",
    region: "Europe",
    lowCostHub: true
  },
  LIS: {
    code: "LIS",
    name: "Lisbon",
    city: "Lisbon",
    country: "Portugal",
    region: "Europe",
    lowCostHub: true
  },
  LTN: {
    code: "LTN",
    name: "London Luton",
    city: "London",
    country: "United Kingdom",
    region: "Europe",
    lowCostHub: true
  },
  MAD: {
    code: "MAD",
    name: "Madrid Barajas",
    city: "Madrid",
    country: "Spain",
    region: "Europe",
    lowCostHub: true
  },
  MRS: {
    code: "MRS",
    name: "Marseille Provence",
    city: "Marseille",
    country: "France",
    region: "Europe",
    lowCostHub: true
  },
  MUC: {
    code: "MUC",
    name: "Munich",
    city: "Munich",
    country: "Germany",
    region: "Europe"
  },
  MXP: {
    code: "MXP",
    name: "Milan Malpensa",
    city: "Milan",
    country: "Italy",
    region: "Europe",
    lowCostHub: true
  },
  NCE: {
    code: "NCE",
    name: "Nice Cote d'Azur",
    city: "Nice",
    country: "France",
    region: "Europe",
    lowCostHub: true
  },
  OPO: {
    code: "OPO",
    name: "Porto",
    city: "Porto",
    country: "Portugal",
    region: "Europe",
    lowCostHub: true
  },
  OSL: {
    code: "OSL",
    name: "Oslo",
    city: "Oslo",
    country: "Norway",
    region: "Europe"
  },
  PRG: {
    code: "PRG",
    name: "Prague",
    city: "Prague",
    country: "Czechia",
    region: "Europe",
    lowCostHub: true
  },
  RIX: {
    code: "RIX",
    name: "Riga International",
    city: "Riga",
    country: "Latvia",
    region: "Europe",
    lowCostHub: true
  },
  SIN: {
    code: "SIN",
    name: "Singapore Changi",
    city: "Singapore",
    country: "Singapore",
    region: "Asia"
  },
  STN: {
    code: "STN",
    name: "London Stansted",
    city: "London",
    country: "United Kingdom",
    region: "Europe",
    lowCostHub: true
  },
  TLL: {
    code: "TLL",
    name: "Tallinn",
    city: "Tallinn",
    country: "Estonia",
    region: "Europe",
    lowCostHub: true
  },
  TLS: {
    code: "TLS",
    name: "Toulouse Blagnac",
    city: "Toulouse",
    country: "France",
    region: "Europe",
    lowCostHub: true
  },
  VIE: {
    code: "VIE",
    name: "Vienna",
    city: "Vienna",
    country: "Austria",
    region: "Europe",
    lowCostHub: true
  },
  VNO: {
    code: "VNO",
    name: "Vilnius",
    city: "Vilnius",
    country: "Lithuania",
    region: "Europe",
    lowCostHub: true
  },
  WAW: {
    code: "WAW",
    name: "Warsaw Chopin",
    city: "Warsaw",
    country: "Poland",
    region: "Europe"
  },
  WMI: {
    code: "WMI",
    name: "Warsaw Modlin",
    city: "Warsaw",
    country: "Poland",
    region: "Europe",
    lowCostHub: true
  },
  ZRH: {
    code: "ZRH",
    name: "Zurich",
    city: "Zurich",
    country: "Switzerland",
    region: "Europe"
  }
};

export const DEFAULT_EUROPEAN_TRANSFER_AIRPORTS = [
  "VIE",
  "WAW",
  "BER",
  "CPH",
  "AMS",
  "FRA",
  "MUC",
  "MXP",
  "BGY",
  "BCN",
  "STN",
  "LTN",
  "CRL",
  "BVA",
  "FCO",
  "BUD",
  "PRG"
] as const;

export function getAirportInfo(code: string) {
  return AIRPORTS[code.toUpperCase()];
}
