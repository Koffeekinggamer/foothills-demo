// One hero photograph per collection. Every handle maps to its own file in src/assets/img
// (coll-<handle>.jpg) so no two collections share an image.
// POOL is only the lifestyle photos on product galleries. Collection pages do not rotate it.
export const POOL: Record<string, [string, string][]> = {
  'amish-dining-room-furniture': [['dining-showroom', 'Amish dining tables and chairs on the Landrum showroom floor'], ['room-dining', 'A live-edge dining table set with upholstered chairs'], ['p-barrel-amish-solid-wood-dining-collection-0', 'A round pedestal dining set with barrel-back stools'], ['p-almanzo-amish-reclaimed-wood-dining-collection-0', 'A reclaimed wood dining table with bench and chairs'], ['tile-dining', 'A live-edge dining table in the showroom']],
  'amish-bedroom-furniture': [['bedroom-four-post', 'A solid wood four-poster bed with matching nightstand in the showroom'], ['bedroom-set', 'An Amish bedroom set with upholstered bench in the showroom'], ['room-bedroom', 'A solid wood bedroom set with dresser and mirror'], ['bedroom-showroom', 'Solid wood beds and dressers on the showroom floor'], ['tile-bedroom', 'A panel bed dressed in white linens']],
  'living-room-furniture': [['room-living', 'Living room furniture arranged on the Landrum showroom floor'], ['living-sofa', 'A couch (sofa) and armchair set with a solid wood coffee table'], ['showroom-living', 'Couches, sofas, chairs and occasional tables in the showroom'], ['showroom-014', 'A grey couch (sofa) with throw pillows beside a solid wood end table'], ['showroom-012', 'An upholstered armchair beside a wood side table']],
  'amish-office-furniture': [['live-edge-desk', 'A live-edge walnut desk with a leather office chair'], ['tile-office', 'An Amish desk and office chair'], ['office-nook', 'A solid wood writing desk and chair in the showroom']],
  'amish-outdoor-furniture': [['outdoor-deck', 'Poly outdoor rockers, swings and chairs displayed on the showroom deck'], ['outdoor-rockers', 'Rows of poly outdoor rockers and Adirondack chairs'], ['tile-outdoor', 'A poly porch swing in a natural wood tone'], ['outdoor-colors', 'Poly outdoor chairs in several colors on the showroom patio']],
};

export const HERO: Record<string, [string, string]> = {
  'bedroom-accent-furniture': ['coll-bedroom-accent-furniture', 'A cherry blanket chest at the foot of a sleigh bed, with a matching dresser'],
  'bedroom-armoires-wardrobes': ['coll-bedroom-armoires-wardrobes', 'An oak bedroom set with a dresser, panel bed, nightstand, and door chest'],
  'amish-bedroom-furniture': ['coll-amish-bedroom-furniture', 'A four-poster bed and matching case pieces on the bedroom showroom floor'],
  'bedroom-sets': ['coll-bedroom-sets', 'A solid wood panel bed dressed in white linens in a bright bedroom'],
  'beds': ['coll-beds', 'A mission-style panel bed with plaid bedding, a nightstand, and a dresser'],
  'bookcases-book-cabinets': ['coll-bookcases-book-cabinets', 'A home office with a wood bookcase, desk, and leather chair'],
  'chest-of-drawers': ['coll-chest-of-drawers', 'A mission bedroom with a panel bed, nightstand, and chest of drawers'],
  'chests-trunks': ['coll-chests-trunks', 'Close-up of a mission-style wood chest with dark metal pulls'],
  'office-tables': ['coll-office-tables', 'A long wood conference table surrounded by leather office chairs'],
  'curio-cabinets': ['coll-curio-cabinets', 'A glass-door curio cabinet filled with collectibles'],
  'desks': ['coll-desks', 'A traditional wood executive desk and hutch beside a fireplace'],
  'dining-benches': ['coll-dining-benches', 'A trestle dining table with a matching bench and upholstered chairs'],
  'buffets': ['coll-buffets', 'Close-up of a rustic wood buffet with dark metal cup pulls'],
  'dining-chairs': ['coll-dining-chairs', 'Cross-back dining chairs around a round wood table'],
  'hutches': ['coll-hutches', 'A glass-front dining hutch beside a wood table and corner cabinet'],
  'amish-dining-room-furniture': ['coll-amish-dining-room-furniture', 'Dining chairs and tables arranged on the showroom floor'],
  'dining-sets': ['coll-dining-sets', 'A round pedestal dining table with X-back chairs in a bright dining room'],
  'dining-tables': ['coll-dining-tables', 'A round wood pedestal table with cross-back chairs and a sideboard'],
  'dressers': ['coll-dressers', 'A bedroom with a panel bed, tall wardrobe, and wide dresser'],
  'entertainment-centers': ['coll-entertainment-centers', 'A wood entertainment center with a television, beside a leather chair'],
  'file-cabinets': ['coll-file-cabinets', 'A solid wood file cabinet beside a desk, topped with a small globe'],
  'amish-hardwood-furniture': ['coll-amish-hardwood-furniture', 'A two-drawer solid wood nightstand in a light brown finish'],
  'islands': ['coll-islands', 'Close-up of a white kitchen island with a wood top and metal cup pulls'],
  'mattresses': ['coll-mattresses', 'A quilted mattress on a solid wood bed frame in a bedroom'],
  'nightstands': ['coll-nightstands', 'An oak three-drawer nightstand styled with a lamp, flowers, and a clock'],
  'occasional-tables': ['coll-occasional-tables', 'Wood end tables beside upholstered chairs in a living room'],
  'office-chairs': ['coll-office-chairs', 'A leather office chair at a wood desk with a bookcase behind it'],
  'credenzas': ['coll-credenzas', 'A traditional wood credenza desk with a tall bookcase hutch and a leather chair'],
  'amish-office-furniture': ['coll-amish-office-furniture', 'A wood writing desk and bookcase in a bright home office'],
  'office-furniture-collections': ['coll-office-furniture-collections', 'A coordinated office set with a desk, leather chair, and bookcase hutch'],
  'office-hutches': ['coll-office-hutches', 'A wood office hutch and desk with a leather chair by a window'],
  'amish-outdoor-furniture': ['coll-amish-outdoor-furniture', 'A poly porch swing and Adirondack chairs on a covered deck'],
  'poly-outdoor-benches': ['coll-poly-outdoor-benches', 'A dark poly bench with yellow pillows on stone steps'],
  'poly-outdoor-chairs': ['coll-poly-outdoor-chairs', 'Colorful poly Adirondack chairs lined up by a stone wall'],
  'poly-outdoor-furniture-accessories': ['coll-poly-outdoor-furniture-accessories', 'A cup of coffee in a round wood cup holder on outdoor poly furniture'],
  'poly-outdoor-rockers-gliders': ['coll-poly-outdoor-rockers-gliders', 'A black poly swivel glider with a striped pillow on a deck'],
  'poly-outdoor-swings': ['coll-poly-outdoor-swings', 'A white poly porch swing on a lawn, with a lake behind it'],
  'poly-outdoor-tables': ['coll-poly-outdoor-tables', 'A poly outdoor dining table set with red cushions and lanterns'],
  'tv-stands-media-consoles': ['coll-tv-stands-media-consoles', 'Close-up of a wood TV stand with open media shelves and cabinet doors'],
  'amish-upholstery': ['coll-amish-upholstery', 'Leather chairs beside a stone fireplace with stacked firewood'],
  'wine-cabinets': ['coll-wine-cabinets', 'A sliding barn-door wine cabinet with bottles on display'],
  'living-room-chairs-recliners': ['coll-living-room-chairs-recliners', 'A brown leather sofa and matching ottoman in a living room'],
  'living-room-accent-furniture': ['coll-living-room-accent-furniture', 'A painted wood storage bench with cubbies and a cushioned seat'],
  'living-room-furniture': ['coll-living-room-furniture', 'A white sectional, blue patterned chairs, and a wood coffee table'],
  'living-room-collections': ['coll-living-room-collections', 'A white sectional and striped ottoman in a coordinated living room'],
  'ottomans': ['coll-ottomans', 'A black leather ottoman in front of a matching leather sofa'],
  'reclaimed-wood-dining-furniture': ['coll-reclaimed-wood-dining-furniture', 'A reclaimed wood dining table with a plank top and turned legs'],
  'rockers-gliders': ['coll-rockers-gliders', 'A brown leather glider recliner with the footrest raised'],
  'smith-brothers-upholstery': ['coll-smith-brothers-upholstery', 'A Smith Brothers sectional in beige fabric with patterned throw pillows'],
  'mckinley-upholstery': ['coll-mckinley-upholstery', 'A grey couch with throw pillows beside a solid wood end table in the showroom'],
  'sofas-loveseats': ['coll-sofas-loveseats', 'A blue sectional sofa with a round leather ottoman'],
};

export function heroFor(handle: string, _parent: string | null = null, _index = 0): [string, string] {
  const hit = HERO[handle];
  if (!hit) throw new Error('Missing collection hero ' + handle);
  return hit;
}
