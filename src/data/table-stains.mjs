/** Stain and paint choices for the See It in My Space wood step.
 *  Color notes come from official OCS chips, Spectrum PCL chips labeled with FC codes,
 *  and builder sheets in Koffeekinggamer/faf-pricing-3.0. Do not guess a color from the name.
 *  Chip files live in public/stains. Natural uses the species swatch in the UI. */

export const NATURAL_STAIN_ID = 'natural';

export const STAIN_ORDER = [
  'natural',
  'michaels',
  'almond',
  'antique-mahogany',
  'weatherwood',
  'onyx',
  'provincial',
  'manchester',
  'black',
  'cappuccino',
];

const UNVERIFIED_SPECIES = 'No official chip was found for this visualizer species. Do not invent a tone from the stain name. Keep the species grain, and do not shift the color beyond the verified chips for other species.';

export const TABLE_STAINS = [
  {
    id: 'natural',
    label: 'Natural',
    code: 'OCS-100',
    type: 'stain',
    chip: 'stains/natural.webp',
    avgHex: '#cdaf97',
    chipKind: 'ocs',
    verified: true,
    color: 'Clear coat. The wood keeps its own species color.',
    undertone: 'No added stain undertone. Brown maple reads pale cream tan. Cherry reads medium warm tan with a soft pink cast.',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-100-NATURAL-BROWN-MAPLE.jpg',
    sources: [
      'https://www.barkmanfurniture.com/styles-options/ocs-finishes/',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-100-NATURAL-BROWN-MAPLE.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-100-NATURAL-CHERRY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-100-NATURAL-HICKORY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-100-NATURAL-QSWO.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-100-NATURAL-RED-OAK.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Natural.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Hickory-PCL-Natural.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Walnut-PCL-Natural.jpg',
      'https://www.shipshewanafurniture.com/images/stains/hickory-natural.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Woodside Woodworks PCL Color List names Natural. Country View Oak lists OCS100 Natural. Weavers Custom Finishing lists OCS100 Natural.',
    ],
    speciesNotes: {
      'brown-maple': 'OCS-100 Natural on Brown Maple is a pale cream tan. Fine grain and soft cathedral figure stay fully visible. No red or dark stain is added.',
      cherry: 'OCS-100 Natural on Cherry is a medium warm tan with a soft pink undertone. Smooth cherry grain stays visible.',
      hickory: 'OCS-100 Natural on Hickory is pale cream to light honey, about #a48060, on the Barkman chip. The PCL Natural Hickory chip shows pale cream sapwood with tan and brown heartwood streaks. Grain stays visible. This is not a dark brown stain. Sources: Barkman OCS-100 Natural Hickory and Preferred Color List Spectrum Finishing Hickory PCL Natural.',
      'quarter-sawn-white-oak': 'OCS-100 Natural on Quarter Sawn White Oak is a medium gray brown on the Barkman chip. Ray fleck is present and muted under the clear coat. The visualizer Natural swatch for this species is a lighter golden tan.',
      oak: 'OCS-100 Natural on Red Oak is a pale tan. Open oak grain stays visible.',
      'natural-walnut': 'PCL Natural on Walnut is a medium golden brown. Straight walnut grain stays visible under a clear coat.',
      'rustic-walnut': 'Natural rustic walnut stays a clear coat. Knots, mineral streaks, and sapwood stay visible. No tinted stain is added.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Natural clear coat, OCS-100. Keep the species own color and open grain. Do not add a tinted stain.',
  },
  {
    id: 'michaels',
    label: 'Michaels',
    code: 'OCS-113',
    type: 'stain',
    chip: 'stains/michaels.webp',
    avgHex: '#5c300e',
    chipKind: 'ocs',
    verified: true,
    color: 'Medium dark warm brown. Darker and redder than Provincial or Cappuccino on the same species.',
    undertone: 'Warm red brown. The red is clearer on cherry and red oak than on brown maple.',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-BROWN-MAPLE.jpg',
    sources: [
      'https://www.barkmanfurniture.com/styles-options/ocs-finishes/',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-BROWN-MAPLE.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-CHERRY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-HICKORY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-QSWO.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-113-MICHAELS-CHERRY-RED-OAK.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Salt Creek Tables lists OCS-113. Country View Oak lists Michaels Cherry. Troyer Ridge shows OCS 113 Michael\'s Cherry. Barkman sheet shows pieces in OCS-113. Barkman names this finish Michaels Cherry.',
    ],
    speciesNotes: {
      'brown-maple': 'OCS-113 Michaels on Brown Maple is a medium dark warm brown with a red brown undertone. Maple grain and mineral streaks stay visible. It is redder and darker than Cappuccino on Brown Maple.',
      cherry: 'OCS-113 Michaels on Cherry is a deep warm reddish brown, darker than Michaels on Brown Maple. Cherry grain stays visible. This is clearly redder than Cappuccino on Brown Maple. On rustic cherry, small marks stay visible through the stain.',
      hickory: 'OCS-113 Michaels on Hickory is a medium reddish brown. Straight hickory grain stays visible.',
      'quarter-sawn-white-oak': 'OCS-113 Michaels on Quarter Sawn White Oak is a medium warm brown. Ray fleck stays visible through the stain.',
      oak: 'OCS-113 Michaels on Red Oak is a medium golden brown. Open oak pores read darker than the field. The red is milder than Michaels on Cherry.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Michaels OCS-113, also called Michaels Cherry. Medium dark warm brown with a red brown undertone. Grain stays visible through the translucent stain.',
  },
  {
    id: 'almond',
    label: 'Almond',
    code: 'FC-42000',
    type: 'stain',
    chip: 'stains/almond.webp',
    avgHex: '#816040',
    chipKind: 'fc',
    verified: true,
    color: 'Medium tan brown. Lighter than Manchester and less red than Michaels.',
    undertone: 'Warm tan brown, not a cherry red.',
    chipSource: 'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Almond-D22N11670.jpg',
    sources: [
      'https://www.preferredcolorlist.com/pcl-stain-colors/',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Almond-D22N11670.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Cherry-PCL-Almond-D22N11670.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Hickory-PCL-Almond-D22N11670.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Oak-PCL-Almond-D22N11670.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Quarter-Sawn-White-Oak-PCL-Almond-D22N11670.jpg',
      'https://cdn.lsfhome.com/wp-content/uploads/2021/11/Spectrum-Quarter-Sawn-White-Oak-Almond-FC-42000.jpg',
      'https://lsfhome.com/color-options/quarter-sawn-white-oak/',
      'https://www.shipshewanafurniture.com/stains-paints.php',
      'https://www.shipshewanafurniture.com/images/stains/brown-maple-almond-fc-42000.jpg',
      'https://www.shipshewanafurniture.com/images/stains/cherry-almond-fc-42000.jpg',
      'https://www.shipshewanafurniture.com/images/stains/hickory-almond-fc-42000.jpg',
      'https://www.shipshewanafurniture.com/images/stains/oak-almond-fc-42000.jpg',
      'https://www.shipshewanafurniture.com/images/stains/quarter-sawn-white-oak-almond-fc-42000.jpg',
      'https://farmsteadamishfurniture.com/stains-on-brown-maple/',
      'https://farmsteadamishfurniture.com/wp-content/uploads/2023/12/Spectrum-Finishing-PCL-Brown-Maple-Almond-FC-42000.jpg',
      'https://sawyerandthegrove.com/finishworks-stains/',
      'https://sawyerandthegrove.com/wp-content/uploads/2026/05/Hickory-Almond-FC-42000.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Woodside Woodworks PCL Color List names Almond (FC 42000). Salt Creek Tables lists FC-42000 beside OCS-104 and does not print the name Almond. Troyer Ridge Furniture shows FC 42000 Almond. Weavers Custom Finishing lists FC 42,000 Almond.',
      'https://shop.finishworks.com/store/individual-premier-samples/brown-maple-samples/',
      'https://shop.finishworks.com/store/individual-premier-samples/cherry-samples/',
      'https://shop.finishworks.com/store/individual-premier-samples/red-oak-samples/',
      'https://shop.finishworks.com/store/individual-premier-samples/quarter-sawn-white-oak-samples/',
      'FinishWorks is the FC maker. Public FinishWorks sample pages for Brown Maple, Cherry, Red Oak, and Quarter Sawn White Oak do not list Almond FC-42000. No official FinishWorks chip image was readable. Farmstead publishes the Spectrum Brown Maple Almond image under the filename Almond-FC-42000, and that file matches the Spectrum PCL Almond chip. Shipshewana and Sawyer publish chips labeled FC-42000. Those FC-labeled chips are the same medium tan brown as the Spectrum chip used here.',
    ],
    speciesNotes: {
      'brown-maple': 'FC-42000 Almond on Brown Maple is a medium tan brown. Fine grain and mineral streaks stay visible. It is lighter than Manchester and less red than Michaels.',
      cherry: 'FC-42000 Almond on Cherry is a medium brown, warmer than Almond on Brown Maple, and less red than Michaels on Cherry.',
      hickory: 'FC-42000 Almond on Hickory is a light to medium tan. Hickory contrast stays visible.',
      'quarter-sawn-white-oak': 'FC-42000 Almond on Quarter Sawn White Oak is a medium tan. Ray fleck stays visible.',
      oak: 'FC-42000 Almond on Oak is a medium tan. Open oak grain stays visible.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Almond FC-42000. Medium tan brown, lighter than Manchester and less red than Michaels. Grain stays visible.',
  },
  {
    id: 'antique-mahogany',
    label: 'Antique Mahogany',
    code: '',
    type: 'stain',
    chip: '',
    avgHex: '',
    chipKind: 'none',
    verified: false,
    color: 'Unverified as a hardwood stain. Builder sheets name Antique Mahogany only as a poly color, with no chip image.',
    undertone: 'Unverified. Do not assume a red mahogany tone from the name.',
    chipSource: 'No official hardwood stain chip was found. Koffeekinggamer/faf-pricing-3.0 PatioKraft, Outdoor Retreat, Walnut Lane Poly, and Lehman sheets list Antique Mahogany as a poly color and do not show a chip.',
    sources: [
      'Koffeekinggamer/faf-pricing-3.0 sheets/PatioKraft.pdf lists Antique Mahogany under Woodgrain Colors, with no chip.',
      'Koffeekinggamer/faf-pricing-3.0 sheets/Outdoor_Retreat.pdf lists Antique Mahogany, with no chip.',
      'Koffeekinggamer/faf-pricing-3.0 sheets/Walnut_Lane_Poly.pdf lists Antique Mahogany as a premium woodgrain poly color.',
      'Koffeekinggamer/faf-pricing-3.0 sheets/Lehman_s_Lawn_Furniture.pdf lists Antique Mahogany.',
      'A scan of all 180 builder PDFs in Koffeekinggamer/faf-pricing-3.0 found Antique Mahogany only on those four poly and lawn sheets.',
      'https://www.shipshewanafurniture.com/images/polyvinyl/polyvinyl-antique-mahogany.jpg',
      'Shipshewana publishes a poly sample named Antique Mahogany. That sample is embossed poly, not a hardwood stain chip, so it is not used here.',
    ],
    speciesNotes: {
      'brown-maple': 'Unverified. No official Antique Mahogany hardwood chip was found for Brown Maple.',
      cherry: 'Unverified. No official Antique Mahogany hardwood chip was found for Cherry.',
      hickory: 'Unverified. No official Antique Mahogany hardwood chip was found for Hickory.',
      'quarter-sawn-white-oak': 'Unverified. No official Antique Mahogany hardwood chip was found for Quarter Sawn White Oak.',
      oak: 'Unverified. No official Antique Mahogany hardwood chip was found for Oak.',
      'spalted-maple': 'Unverified. No official Antique Mahogany hardwood chip was found for Spalted Maple.',
      'rustic-reclaimed': 'Unverified. No official Antique Mahogany hardwood chip was found for Rustic / Reclaimed.',
      'painted-two-tone': 'Unverified. No official Antique Mahogany hardwood chip was found for Painted / Two-Tone.',
    },
    prompt: 'Antique Mahogany is unverified as a hardwood stain. No official hardwood chip was found. Do not invent a red mahogany color from the name. Keep the species natural color and visible grain.',
  },
  {
    id: 'weatherwood',
    label: 'Weatherwood',
    code: '',
    type: 'stain',
    chip: '',
    avgHex: '',
    chipKind: 'none',
    verified: false,
    color: 'Unverified as a hardwood stain. Builder sheets name Weatherwood only as a poly color, with no chip image.',
    undertone: 'Unverified. Do not assume a grey driftwood tone from the name.',
    chipSource: 'No official hardwood stain chip was found. Koffeekinggamer/faf-pricing-3.0 PatioKraft, Outdoor Retreat, and Siesta Outdoors sheets list Weatherwood as a poly color and do not show a chip.',
    sources: [
      'Koffeekinggamer/faf-pricing-3.0 sheets/PatioKraft.pdf lists Weatherwood under Standard Colors, with no chip.',
      'Koffeekinggamer/faf-pricing-3.0 sheets/Outdoor_Retreat.pdf lists Weatherwood and Weather Wood, with no chip.',
      'Koffeekinggamer/faf-pricing-3.0 sheets/Siesta_Outdoors.pdf lists Weatherwood as a poly stock color.',
      'Koffeekinggamer/faf-pricing-3.0 sheets/Hershy_Way_LTD.pdf lists Weatherwood/Black as a poly color pair.',
      'A scan of all 180 builder PDFs in Koffeekinggamer/faf-pricing-3.0 found Weatherwood only on those poly and outdoor sheets. Hochstetler and Lehman list Weathered Wood, which is a different poly name.',
      'https://www.shipshewanafurniture.com/images/polyvinyl/polyvinyl-weathered-wood.jpg',
      'Shipshewana publishes a poly sample named Weathered Wood, not Weatherwood. That sample is embossed poly, not a hardwood stain chip, so it is not used here.',
    ],
    speciesNotes: {
      'brown-maple': 'Unverified. No official Weatherwood hardwood chip was found for Brown Maple.',
      cherry: 'Unverified. No official Weatherwood hardwood chip was found for Cherry.',
      hickory: 'Unverified. No official Weatherwood hardwood chip was found for Hickory.',
      'quarter-sawn-white-oak': 'Unverified. No official Weatherwood hardwood chip was found for Quarter Sawn White Oak.',
      oak: 'Unverified. No official Weatherwood hardwood chip was found for Oak.',
      'spalted-maple': 'Unverified. No official Weatherwood hardwood chip was found for Spalted Maple.',
      'rustic-reclaimed': 'Unverified. No official Weatherwood hardwood chip was found for Rustic / Reclaimed.',
      'painted-two-tone': 'Unverified. No official Weatherwood hardwood chip was found for Painted / Two-Tone.',
    },
    prompt: 'Weatherwood is unverified as a hardwood stain. No official hardwood chip was found. Do not invent a grey driftwood color from the name. Keep the species natural color and visible grain.',
  },
  {
    id: 'onyx',
    label: 'Onyx',
    code: 'OCS-230',
    type: 'stain',
    chip: 'stains/onyx.webp',
    avgHex: '#171006',
    chipKind: 'ocs',
    verified: true,
    color: 'Near black translucent stain. Darker than Manchester, and not a flat painted black.',
    undertone: 'Very dark brown black. A faint warm brown shows where the grain catches light.',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-BROWN-MAPLE.jpg',
    sources: [
      'https://www.barkmanfurniture.com/styles-options/ocs-finishes/',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-BROWN-MAPLE.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-CHERRY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-HICKORY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-QSWO.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-230-ONYX-RED-OAK.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Salt Creek Tables lists OCS-230. Barkman sheet shows Brown Maple in OCS-230. Woodside lists Onyx (FC 230).',
    ],
    speciesNotes: {
      'brown-maple': 'OCS-230 Onyx on Brown Maple is near black. Fine maple grain stays faintly visible. This is not opaque paint.',
      cherry: 'OCS-230 Onyx on Cherry is near black. Cherry grain stays faintly visible through the dark stain.',
      hickory: 'OCS-230 Onyx on Hickory is near black. Hickory grain still reads faintly.',
      'quarter-sawn-white-oak': 'OCS-230 Onyx on Quarter Sawn White Oak is near black. Ray fleck stays faintly visible.',
      oak: 'OCS-230 Onyx on Red Oak is near black. Open oak pores still read as darker lines.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Onyx OCS-230. Near black translucent stain. The wood looks almost black, but the grain stays faintly visible. This is not opaque paint.',
  },
  {
    id: 'provincial',
    label: 'Provincial',
    code: 'OCS-112',
    type: 'stain',
    chip: 'stains/provincial.webp',
    avgHex: '#70523b',
    chipKind: 'ocs',
    verified: true,
    color: 'Medium brown. On Brown Maple it reads muted gray brown. On cherry and white oak it reads warmer. Lighter than Michaels.',
    undertone: 'Muted brown, less red than Michaels. Brown Maple has a gray brown cast.',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-BROWN-MAPLE.jpg',
    sources: [
      'https://www.barkmanfurniture.com/styles-options/ocs-finishes/',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-BROWN-MAPLE.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-CHERRY-e1719328844724.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-HICKORY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-QSWO.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-112-PROVINCIAL-RED-OAK.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Salt Creek Tables lists OCS-112. The Barkman price sheet uses Provincial as a collection name, not as a stain chip. Color notes come from the Barkman OCS-112 chips.',
    ],
    speciesNotes: {
      'brown-maple': 'OCS-112 Provincial on Brown Maple is a medium gray brown. Grain and mineral streaks stay visible. It is lighter than Michaels.',
      cherry: 'OCS-112 Provincial on Cherry is a medium brown, less red and lighter than Michaels on Cherry. Cathedral grain stays visible.',
      hickory: 'OCS-112 Provincial on Hickory is a light tan. Hickory grain stays visible. It is lighter than Provincial on Brown Maple.',
      'quarter-sawn-white-oak': 'OCS-112 Provincial on Quarter Sawn White Oak is a light to medium tan. Ray fleck stays visible.',
      oak: 'OCS-112 Provincial on Red Oak is a light to medium tan brown. Open oak grain stays very visible.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Provincial OCS-112. Medium brown, muted gray brown on Brown Maple, lighter than Michaels and less red. Grain stays visible.',
  },
  {
    id: 'manchester',
    label: 'Manchester',
    code: 'FC-42633',
    type: 'stain',
    chip: 'stains/manchester.webp',
    avgHex: '#492e1b',
    chipKind: 'fc',
    verified: true,
    color: 'Deep brown. Darker than Almond and Cappuccino, and less red than Michaels.',
    undertone: 'Deep warm brown, not a cherry red.',
    chipSource: 'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Manchester-D22N11686.jpg',
    sources: [
      'https://www.preferredcolorlist.com/pcl-stain-colors/',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Brown-Maple-PCL-Manchester-D22N11686.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Cherry-PCL-Manchester-D22N11686.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Hickory-PCL-Manchester-D22N11686.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Oak-PCL-Manchester-D22N11686.jpg',
      'https://www.preferredcolorlist.com/images/stain-colors/Spectrum-Finishing-Quarter-Sawn-White-Oak-PCL-Manchester-D22N11686.jpg',
      'https://cdn.lsfhome.com/wp-content/uploads/2021/11/Spectrum-Quarter-Sawn-White-Oak-Manchester-FC-42633.jpg',
      'https://lsfhome.com/color-options/quarter-sawn-white-oak/',
      'https://www.shipshewanafurniture.com/stains-paints.php',
      'https://www.shipshewanafurniture.com/images/stains/brown-maple-manchester-fc-42633.jpg',
      'https://www.shipshewanafurniture.com/images/stains/cherry-manchester-fc-42633.jpg',
      'https://www.shipshewanafurniture.com/images/stains/hickory-manchester-fc-42633.jpg',
      'https://www.shipshewanafurniture.com/images/stains/oak-manchester-fc-42633.jpg',
      'https://www.shipshewanafurniture.com/images/stains/quarter-sawn-white-oak-manchester-fc-42633.jpg',
      'https://farmsteadamishfurniture.com/stains-on-brown-maple/',
      'https://farmsteadamishfurniture.com/wp-content/uploads/2023/12/Spectrum-Finishing-PCL-Brown-Maple-Manchester-FC-42633.jpg',
      'https://sawyerandthegrove.com/finishworks-stains/',
      'https://sawyerandthegrove.com/wp-content/uploads/2026/05/Hickory-Manchester-FC-42633.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Woodside Woodworks PCL Color List names Manchester (FC 42633). Other builder sheets use Manchester as a collection or product name, not as a stain chip.',
      'https://shop.finishworks.com/store/individual-premier-samples/brown-maple-samples/',
      'https://shop.finishworks.com/store/individual-premier-samples/cherry-samples/',
      'https://shop.finishworks.com/store/individual-premier-samples/red-oak-samples/',
      'https://shop.finishworks.com/store/individual-premier-samples/quarter-sawn-white-oak-samples/',
      'FinishWorks is the FC maker. Public FinishWorks sample pages for Brown Maple, Cherry, Red Oak, and Quarter Sawn White Oak do not list Manchester FC-42633. No official FinishWorks chip image was readable. Farmstead publishes the Spectrum Brown Maple Manchester image under the filename Manchester-FC-42633, and that file matches the Spectrum PCL Manchester chip. Shipshewana and Sawyer publish chips labeled FC-42633. Those FC-labeled chips are the same deep brown as the Spectrum chip used here.',
    ],
    speciesNotes: {
      'brown-maple': 'FC-42633 Manchester on Brown Maple is a deep brown. Grain stays visible. It is darker than Almond and less red than Michaels.',
      cherry: 'FC-42633 Manchester on Cherry is a deep brown with darker streaks. It is less red than Michaels on Cherry.',
      hickory: 'FC-42633 Manchester on Hickory is a deep brown. Hickory grain stays visible.',
      'quarter-sawn-white-oak': 'FC-42633 Manchester on Quarter Sawn White Oak is a deep brown. Ray fleck stays strong and visible.',
      oak: 'FC-42633 Manchester on Oak is a deep brown. Open oak grain stays visible.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Manchester FC-42633. Deep brown, darker than Almond and less red than Michaels. Grain stays visible.',
  },
  {
    id: 'black',
    label: 'Black (paint)',
    code: 'OCS-343',
    type: 'paint',
    chip: 'stains/black.webp',
    avgHex: '#010101',
    chipKind: 'ocs',
    verified: true,
    color: 'Opaque black paint. The chip is a flat black with no wood grain.',
    undertone: 'Neutral black. No wood undertone shows through.',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2023/04/OCS-343-BLACK-Painted.jpg',
    sources: [
      'https://www.barkmanfurniture.com/styles-options/ocs-finishes/',
      'https://www.barkmanfurniture.com/wp-content/uploads/2023/04/OCS-343-BLACK-Painted.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Salt Creek Tables lists OCS-343 Black. Barkman OCS finishes page lists OCS-343 BLACK under Paints. The builder PDFs name Black and do not include a black paint chip image.',
      'https://www.shipshewanafurniture.com/images/paints/brown-maple-black.jpg',
    ],
    speciesNotes: {
      'brown-maple': 'OCS-343 Black paint covers Brown Maple. The official chip is opaque black and hides the grain.',
      cherry: 'OCS-343 Black paint covers Cherry. The official chip is opaque black and hides the grain.',
      hickory: 'OCS-343 Black paint covers Hickory. The official chip is opaque black and hides the grain.',
      'quarter-sawn-white-oak': 'OCS-343 Black paint covers Quarter Sawn White Oak. The official chip is opaque black and hides the ray fleck.',
      oak: 'OCS-343 Black paint covers Oak. The official chip is opaque black and hides the grain.',
      'spalted-maple': 'OCS-343 Black paint is opaque. Grain is hidden on any species.',
      'rustic-reclaimed': 'OCS-343 Black paint is opaque. Grain is hidden on any species.',
      'painted-two-tone': 'OCS-343 Black paint covers the wood top in opaque black.',
    },
    prompt: 'Black paint, OCS-343. Opaque black paint that hides the wood grain. The surface reads as painted black, not a translucent stain.',
  },
  {
    id: 'cappuccino',
    label: 'Cappuccino',
    code: 'OCS-119',
    type: 'stain',
    chip: 'stains/cappuccino.webp',
    avgHex: '#604731',
    chipKind: 'ocs',
    verified: true,
    color: 'Medium brown, cooler and less red than Michaels.',
    undertone: 'Muted brown with a gray brown cast on Brown Maple. Not a cherry red.',
    chipSource: 'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-BROWN-MAPLE.jpg',
    sources: [
      'https://www.barkmanfurniture.com/styles-options/ocs-finishes/',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-BROWN-MAPLE.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-CHERRY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-HICKORY.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-QSWO.jpg',
      'https://www.barkmanfurniture.com/wp-content/uploads/2022/03/OCS-119-CAPPUCCINO-RED-OAK.jpg',
      'Koffeekinggamer/faf-pricing-3.0 Salt Creek Tables lists OCS-119. Barkman sheet shows Brown Maple in OCS-119. Troyer Ridge shows OCS 119 Cappuccino on rustic cherry, rustic hickory, and sap cherry.',
    ],
    speciesNotes: {
      'brown-maple': 'OCS-119 Cappuccino on Brown Maple is a medium gray brown. Fine maple grain stays readable. It is cooler and less red than Michaels on Cherry.',
      cherry: 'OCS-119 Cappuccino on Cherry is a medium brown. Cherry warmth shows, but the stain is less red than Michaels on Cherry.',
      hickory: 'OCS-119 Cappuccino on Hickory is a medium taupe brown. Hickory grain stays visible.',
      'quarter-sawn-white-oak': 'OCS-119 Cappuccino on Quarter Sawn White Oak is a medium gray brown. Ray fleck stays visible.',
      oak: 'OCS-119 Cappuccino on Red Oak is a gray brown. Open oak grain stays visible and darker in the pores.',
      'spalted-maple': UNVERIFIED_SPECIES,
      'rustic-reclaimed': UNVERIFIED_SPECIES,
      'painted-two-tone': UNVERIFIED_SPECIES,
    },
    prompt: 'Cappuccino OCS-119. Medium brown with a muted gray brown undertone, less red than Michaels. Grain stays visible.',
  },
];

const ALL_STAINS = STAIN_ORDER.slice();
const WALNUT_ONLY = [NATURAL_STAIN_ID];

const DEFAULT_SOURCE = 'Default: all 10 stains on this non-walnut species. Koffeekinggamer/faf-pricing-3.0 builder sheets do not list a full per-species stain menu for these 10 names. Salt Creek Tables lists OCS-112, OCS-113, OCS-119, OCS-230, FC-42000, and OCS-343 Black as shop finishes, not as a species map. Woodside Woodworks lists Almond (FC 42000) and Manchester (FC 42633). Country View Oak lists Michaels Cherry. Antique Mahogany and Weatherwood appear only as poly color names, with no hardwood chip.';
const WALNUT_SOURCE = 'Verified Natural only. Walnut and rustic walnut stay on a clear natural coat. PCL lists Almond on Walnut, but this visualizer keeps walnut Natural only.';

function stainRow(stains, availability, source, verified) {
  return { stains, availability, source, verified };
}

export const SPECIES_STAINS = {
  'natural-walnut': stainRow(WALNUT_ONLY, 'verified', WALNUT_SOURCE, ['natural']),
  'rustic-walnut': stainRow(WALNUT_ONLY, 'verified', WALNUT_SOURCE, ['natural']),
  'quarter-sawn-white-oak': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'manchester', 'black']),
  'brown-maple': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'manchester', 'black']),
  cherry: stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'manchester', 'black']),
  hickory: stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'manchester', 'black']),
  oak: stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['natural', 'michaels', 'almond', 'provincial', 'onyx', 'cappuccino', 'manchester', 'black']),
  'spalted-maple': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['black']),
  'rustic-reclaimed': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['black']),
  'painted-two-tone': stainRow(ALL_STAINS, 'default', DEFAULT_SOURCE, ['black']),
};

const STAIN_BY_ID = Object.fromEntries(TABLE_STAINS.map((row) => [row.id, row]));

export function stainById(id) {
  return STAIN_BY_ID[String(id || '')] || null;
}

export function isWalnutSpecies(speciesId) {
  return /walnut/i.test(String(speciesId || ''));
}

export function stainsForSpecies(speciesId) {
  const id = String(speciesId || '');
  if (!id || id === 'as-shown') return [];
  if (isWalnutSpecies(id)) return WALNUT_ONLY.slice();
  const row = SPECIES_STAINS[id];
  return row ? row.stains.slice() : ALL_STAINS.slice();
}

export function stainAllowed(speciesId, stainId) {
  return stainsForSpecies(speciesId).includes(String(stainId || ''));
}

export function stainChipPath(speciesId, stainId) {
  const stain = stainById(stainId);
  if (!stain) return '';
  if (stain.id === NATURAL_STAIN_ID) return speciesId && speciesId !== 'as-shown' ? `swatches/${speciesId}.webp` : stain.chip;
  return stain.chip || '';
}

export function stainPromptFor(speciesId, stainId) {
  const stain = stainById(stainId);
  if (!stain) return '';
  const note = stain.speciesNotes?.[speciesId];
  if (note && note !== stain.prompt) return `${stain.prompt} ${note}`;
  return stain.prompt;
}

export function stainRenderLabel(speciesLabel, stainId) {
  const stain = stainById(stainId);
  if (!stain || stain.id === NATURAL_STAIN_ID) return String(speciesLabel || '');
  return `${speciesLabel}, ${stain.label}${stain.code ? ` ${stain.code}` : ''}`;
}
