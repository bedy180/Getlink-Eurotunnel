import type { Language } from './crossingData';

type Story = { date: Record<Language, string>; title: Record<Language, string>; body: Record<Language, string>; mark: string };

/** Short, self-contained history cards bundled with the app for offline reading. */
export const CHANNEL_STORIES: Story[] = [
  {
    date: { fr: '1802 → 1994', en: '1802 → 1994' }, mark: '01',
    title: { fr: 'Un rêve vieux de deux siècles', en: 'A 200-year dream' },
    body: {
      fr: 'En 1802, l’ingénieur français Albert Mathieu-Favier imagine un tunnel sous-marin éclairé par des lampes à huile, où circuleraient des voitures tirées par des chevaux. Après près de deux siècles et 27 tentatives avortées, le tunnel ouvre en 1994.',
      en: 'In 1802, French engineer Albert Mathieu-Favier imagined an undersea tunnel lit by oil lamps, carrying horse-drawn carriages. After nearly two centuries and 27 failed attempts, the tunnel opened in 1994.',
    },
  },
  {
    date: { fr: '1 DÉCEMBRE 1990', en: '1 DECEMBER 1990' }, mark: '02',
    title: { fr: 'La poignée de main sous la mer', en: 'A handshake beneath the sea' },
    body: {
      fr: 'Le 1er décembre 1990, les équipes française et britannique se rejoignent dans la galerie de service, creusée depuis les deux côtes. Graham Fagg et Philippe Cozette deviennent les visages de cette jonction historique, à 40 mètres sous le fond marin. Leurs fronts de creusement se rencontrent à seulement 35,8 cm près à l’horizontale.',
      en: 'On 1 December 1990, British and French teams met in the service tunnel, excavating from opposite coasts. Graham Fagg and Philippe Cozette became the faces of this historic breakthrough, around 40 metres below the seabed. Their headings met within just 35.8 cm horizontally.',
    },
  },
  {
    date: { fr: '6 MAI 1994', en: '6 MAY 1994' }, mark: '03',
    title: { fr: 'Deux rives réunies', en: 'Two shores reunited' },
    body: {
      fr: 'La reine Élisabeth II et le président François Mitterrand inaugurent officiellement le tunnel le 6 mai 1994. Le lien fixe rapproche la Grande-Bretagne et l’Europe continentale, séparées par la mer depuis la fin de la dernière période glaciaire, il y a environ 8 000 ans.',
      en: 'Queen Elizabeth II and President François Mitterrand officially inaugurated the tunnel on 6 May 1994. The fixed link brought Britain and mainland Europe together again after the sea separated them around 8,000 years ago at the end of the last Ice Age.',
    },
  },
  {
    date: { fr: '11 TUNNELIERS', en: '11 TUNNEL BORING MACHINES' }, mark: '04',
    title: { fr: 'Un ouvrage discret, une prouesse immense', en: 'A quiet engineering marvel' },
    body: {
      fr: 'Onze tunneliers ont creusé des millions de tonnes de craie marneuse bleue, une roche particulièrement adaptée au tracé. Une partie des déblais a servi à gagner des terres sur la mer et à créer Samphire Hoe, aujourd’hui réserve naturelle au pied des falaises de Douvres.',
      en: 'Eleven tunnel boring machines excavated millions of tonnes of blue chalk marl, a rock well suited to the route. Some of the material reclaimed land from the sea to create Samphire Hoe, now a nature reserve beneath the White Cliffs of Dover.',
    },
  },
];
