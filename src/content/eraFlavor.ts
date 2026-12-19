// Era-specific media and campaign atmosphere profiles.
// Pure data with no DOM dependencies so web, setup, results, and future native
// clients can all show consistent historical framing for every election year.
export interface EraFlavor {
  id: "radio" | "early-tv" | "network-tv" | "cable" | "digital";
  label: string;
  span: string;
  mediaNote: string;
  atmosphere: string;
}

export function eraFlavorForYear(year: number): EraFlavor {
  if (year < 1952) {
    return {
      id: "radio",
      label: "Print & Radio Era",
      span: "1932 to 1951",
      mediaNote: "Newspaper extras, whistle-stop trains, and fireside radio addresses carry the campaign.",
      atmosphere: "News cycles move in days, not seconds. Ground organization and party machines decide turnout.",
    };
  }
  if (year < 1968) {
    return {
      id: "early-tv",
      label: "Early Television Era",
      span: "1952 to 1967",
      mediaNote: "Living-room broadcasts and the first televised debates turn image and poise into decisive assets.",
      atmosphere: "One memorable broadcast reaches half the country at once.",
    };
  }
  if (year < 1992) {
    return {
      id: "network-tv",
      label: "Network TV Era",
      span: "1968 to 1991",
      mediaNote: "Evening news anchors, 30-second spots, and national conventions set the narrative week by week.",
      atmosphere: "Discipline matters: a single viral clip on the nightly news can freeze a race.",
    };
  }
  if (year < 2008) {
    return {
      id: "cable",
      label: "Cable & 24-Hour News Era",
      span: "1992 to 2007",
      mediaNote: "Round-the-clock pundits, rapid-response war rooms, and targeted media markets drive every swing.",
      atmosphere: "Never leave an attack unanswered through the next morning show.",
    };
  }
  return {
    id: "digital",
    label: "Digital & Social Era",
    span: "2008 to present",
    mediaNote: "Micro-targeted ads, small-dollar online surges, and instant social clips reshape the map overnight.",
    atmosphere: "Base enthusiasm and viral moments rival traditional television buys.",
  };
}
