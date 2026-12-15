// AnAge Build 15 adult weight (g), used as the average for each species.
// © João Pedro de Magalhães, CC BY 3.0. Names shortened for gameplay.
const commonAnimals = [
  ['cat', 'Felis_catus', 3900, '🐈'],
  ['house mouse', 'Mus_musculus', 20.5, '🐁'],
  ['European rabbit', 'Oryctolagus_cuniculus', 1800, '🐇'],
  ['goat', 'Capra_hircus', 61000, '🐐'],
  ['llama', 'Lama_glama', 140000, '🦙'],
  ['red fox', 'Vulpes_vulpes', 4131.7, '🦊'],
  ['gray wolf', 'Canis_lupus', 26625, '🐺'],
  ['lion', 'Panthera_leo', 175000, '🦁'],
  ['tiger', 'Panthera_tigris', 119700, '🐅'],
  ['giraffe', 'Giraffa_camelopardalis', 800000, '🦒'],
  ['Asian elephant', 'Elephas_maximus', 3178000, '🐘'],
  ['gorilla', 'Gorilla_gorilla', 139842, '🦍'],
  ['koala', 'Phascolarctos_cinereus', 9300, '🐨'],
  ['red kangaroo', 'Macropus_rufus', 55000, '🦘'],
  ['giant panda', 'Ailuropoda_melanoleuca', 117500, '🐼'],
  ['brown bear', 'Ursus_arctos', 277500, '🐻'],
  ['polar bear', 'Ursus_maritimus', 475000, '🐻‍❄️'],
  ['American beaver', 'Castor_canadensis', 20250, '🦫'],
  ['sea otter', 'Enhydra_lutris', 25850, '🦦'],
  ['blue whale', 'Balaenoptera_musculus', 136000000, '🐋']
].map(([animal, species, grams, icon]) => ({
  name: 'an adult ' + animal,
  icon,
  kg: grams / 1000,
  source: 'AnAge',
  url: 'https://genomics.senescence.info/species/entry.php?species=' + species,
  note: `We use the AnAge adult weight for ${species.replace('_', ' ')} as the average.`
}));
