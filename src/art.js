import { appPath } from './paths.js';

const titles = [
 'Contour study','Tide at dusk','Pressed fronds','Color junction','Fault lines','Saffron coast',
 'Glasshouse','Tile rhythm','Copper currents','Silent inlet','Wild stems','Stacked forms',
 'Violet echoes','Distant shore','Fern index','Pattern junction','Thermal map','After the rain',
 'Salt garden','Soft geometry','Arc field','Blue hour','Leaf imprint','Paper circuit',
];
const destinations = [
 'https://www.usgs.gov/','https://oceanservice.noaa.gov/','https://www.kew.org/','https://www.cooperhewitt.org/',
 'https://www.nps.gov/','https://www.si.edu/','https://www.botanicgardens.org/','https://www.vam.ac.uk/',
 'https://www.metmuseum.org/','https://ocean.si.edu/','https://www.nybg.org/','https://www.moma.org/',
 'https://www.tate.org.uk/','https://www.montereybayaquarium.org/','https://www.rbge.org.uk/','https://www.designmuseum.org/',
 'https://www.earthobservatory.nasa.gov/','https://www.weather.gov/','https://www.bgci.org/','https://www.artic.edu/',
 'https://www.esa.int/','https://www.rmg.co.uk/','https://www.missouribotanicalgarden.org/','https://www.getty.edu/',
];
export const art = titles.map((title, index) => ({
  title, url: destinations[index], image: appPath(`art/${String(index + 1).padStart(2, '0')}.webp`),
  type: ['Contour print', 'Landscape print', 'Botanical print', 'Geometric print'][index % 4],
}));
