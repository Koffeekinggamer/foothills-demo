/** Local partner businesses featured on the homepage Partner Network.
 *  Add a future partner by appending one object and dropping its logo file
 *  into src/assets/img/partners/. */

export type Partner = {
  name: string;
  category: string;
  location: string;
  description: string;
  href: string;
  logo: string;
  logoAlt: string;
};

export const PARTNERS: Partner[] = [
  {
    name: 'Touchstone Electric',
    category: 'Electrician',
    location: 'Tryon, NC',
    description: 'Licensed electrical services in Tryon, NC and the Foothills, including panel upgrades, EV chargers, and whole-home generators.',
    href: 'https://www.touchstoneelectric.com/locations/tryon-nc',
    logo: 'touchstone-electric.png',
    logoAlt: 'Touchstone Electric logo',
  },
];
