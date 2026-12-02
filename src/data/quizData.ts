import type { Language } from './crossingData';

type L<T> = Record<Language, T>;
export type QuizItem = {
  id: string;
  question: L<string>;
  options: L<string[]>;
  answer: number;
  headline: L<string>;
  fact: L<string>;
};

export const QUIZ: QuizItem[] = [
  {
    id: 'length',
    question: {
      fr: 'Quelle est la longueur totale du tunnel sous la Manche, et quelle part se trouve sous la mer ?',
      en: 'What is the total length of the Channel Tunnel, and how much of it runs directly under the sea?',
    },
    options: {
      fr: ['31 km au total (15 km sous la mer)', '50,45 km au total (37,9 km sous la mer)', '75 km au total (60 km sous la mer)'],
      en: ['31 km total (15 km undersea)', '50.45 km total (37.9 km undersea)', '75 km total (60 km undersea)'],
    },
    answer: 1,
    headline: { fr: '50,45 km dont 37,9 km sous la mer', en: '50.45 km, of which 37.9 km undersea' },
    fact: {
      fr: 'Le tunnel mesure 50,45 km entre Coquelles et Folkestone. Ses 37,9 km sous la mer constituent la plus longue section sous-marine de tous les tunnels du monde.',
      en: 'The tunnel is 50.45 km long between Coquelles and Folkestone. Its 37.9 km under the sea make it the longest undersea section of any tunnel in the world.',
    },
  },
  {
    id: 'depth',
    question: {
      fr: 'À quelle profondeur le tunnel descend-il, au plus bas, sous le niveau de la mer ?',
      en: 'How deep beneath sea level does the Channel Tunnel reach at its lowest point?',
    },
    options: {
      fr: ['25 mètres', '75 mètres', '150 mètres'],
      en: ['25 metres', '75 metres', '150 metres'],
    },
    answer: 1,
    headline: { fr: '75 m sous le niveau de la mer', en: '75 m below sea level' },
    fact: {
      fr: 'Le point le plus bas est à 75 m sous le niveau de la mer, soit environ 45 m sous le fond marin. Le tracé suit une couche de marne crayeuse, étanche et facile à creuser.',
      en: 'The lowest point is 75 m below sea level, about 45 m beneath the seabed. The route follows a layer of chalk marl, which is watertight and easy to bore.',
    },
  },
  {
    id: 'tunnels',
    question: {
      fr: 'Combien de tunnels parallèles composent réellement le système du tunnel sous la Manche ?',
      en: 'How many parallel tunnels actually make up the Channel Tunnel system?',
    },
    options: {
      fr: ['Un seul', 'Deux', 'Trois'],
      en: ['Just one', 'Two', 'Three'],
    },
    answer: 2,
    headline: { fr: '3 tunnels parallèles', en: '3 parallel tunnels' },
    fact: {
      fr: 'Deux tunnels ferroviaires (un par sens, nord et sud) encadrent un tunnel de service central. Des galeries de liaison les relient tous les 375 mètres, pour la sécurité et la maintenance.',
      en: 'Two rail tunnels (one for each direction, north and south) flank a central service tunnel. Cross-passages link them every 375 metres for safety and maintenance.',
    },
  },
  {
    id: 'train-length',
    question: {
      fr: 'Quelle est la longueur d’une navette LeShuttle transportant des voitures ?',
      en: 'How long is a single LeShuttle car-carrying train?',
    },
    options: {
      fr: ['400 mètres', '800 mètres', '1 600 mètres'],
      en: ['400 metres', '800 metres', '1,600 metres'],
    },
    answer: 1,
    headline: { fr: '800 mètres de long', en: '800 metres long' },
    fact: {
      fr: 'Une navette mesure environ 800 m, l’équivalent de 7 terrains de football, et peut transporter de 120 à 180 véhicules selon leur type.',
      en: 'A shuttle is about 800 m long, the length of 7 football pitches, and carries roughly 120 to 180 vehicles depending on their type.',
    },
  },
  {
    id: 'time-speed',
    question: {
      fr: 'Combien de temps dure la traversée LeShuttle entre Calais et Folkestone, et à quelle vitesse maximale ?',
      en: 'How long does the LeShuttle crossing take between Calais and Folkestone, and at what top speed?',
    },
    options: {
      fr: ['20 minutes à 200 km/h', '35 minutes à 140 km/h', '60 minutes à 90 km/h'],
      en: ['20 minutes at 200 km/h', '35 minutes at 140 km/h', '60 minutes at 90 km/h'],
    },
    answer: 1,
    headline: { fr: '35 minutes, jusqu’à 140 km/h', en: '35 minutes at up to 140 km/h' },
    fact: {
      fr: 'La traversée dure 35 minutes terminal à terminal, avec des pointes à 140 km/h dans le tunnel. En ferry, il faut compter environ 90 minutes.',
      en: 'The crossing takes 35 minutes terminal to terminal, at up to 140 km/h in the tunnel. By ferry, it takes about 90 minutes.',
    },
  },
  {
    id: 'opening',
    question: {
      fr: 'Quand le tunnel a-t-il été inauguré officiellement par la reine Elizabeth II et le président François Mitterrand ?',
      en: 'When was the Channel Tunnel officially inaugurated by Queen Elizabeth II and President François Mitterrand?',
    },
    options: {
      fr: ['Le 6 mai 1994', 'Le 14 juillet 1989', 'Le 1er janvier 2000'],
      en: ['6 May 1994', '14 July 1989', '1 January 2000'],
    },
    answer: 0,
    headline: { fr: 'Le 6 mai 1994', en: '6 May 1994' },
    fact: {
      fr: 'L’inauguration a eu lieu le 6 mai 1994. La Grande-Bretagne était de nouveau reliée au continent par voie terrestre, pour la première fois depuis la dernière période glaciaire.',
      en: 'The opening ceremony took place on 6 May 1994. Britain was reconnected to mainland Europe by land for the first time since the last Ice Age.',
    },
  },
  {
    id: 'precision',
    question: {
      fr: 'En décembre 1990, les tunneliers britannique et français se sont rejoints sous la Manche. Quel était leur écart d’alignement ?',
      en: 'When the British and French tunnel boring machines met beneath the Channel in December 1990, how close was their alignment?',
    },
    options: {
      fr: ['Environ 5 mètres', 'Environ 1 mètre', '35,8 cm à l’horizontale et 5,8 cm à la verticale'],
      en: ['About 5 metres', 'About 1 metre', '35.8 cm horizontally and 5.8 cm vertically'],
    },
    answer: 2,
    headline: { fr: '35,8 cm en horizontal, 5,8 cm en vertical', en: '35.8 cm horizontally, 5.8 cm vertically' },
    fact: {
      fr: 'Après avoir creusé depuis deux côtes opposées, les équipes se sont retrouvées avec un écart de seulement 35,8 cm à l’horizontale et 5,8 cm à la verticale, une précision remarquable.',
      en: 'After boring from opposite coasts, the crews met with a gap of only 35.8 cm horizontally and 5.8 cm vertically, a remarkable precision.',
    },
  },
  {
    id: 'pets-electric',
    question: {
      fr: 'Combien d’animaux de compagnie ont voyagé dans la voiture de leurs maîtres avec LeShuttle depuis 2000, et quelle énergie alimente les trains ?',
      en: 'Roughly how many pets have travelled inside their owners’ cars on LeShuttle since 2000, and what powers the trains?',
    },
    options: {
      fr: ['Environ 100 000, au diesel', 'Plus de 1 million, au gaz', 'Plus de 3,5 millions, 100 % électrique'],
      en: ['About 100,000, diesel-powered', 'Over 1 million, gas-powered', 'Over 3.5 million, 100% electric'],
    },
    answer: 2,
    headline: { fr: 'Plus de 3,5 millions d’animaux, 100 % électrique', en: 'Over 3.5 million pets, 100% electric' },
    fact: {
      fr: 'Plus de 3,5 millions d’animaux ont voyagé confortablement dans l’habitacle de leur voiture depuis 2000. Les navettes fonctionnent entièrement à l’électricité (caténaire de 25 000 V), pour un voyage bas carbone.',
      en: 'Over 3.5 million pets have travelled in comfort inside their owners’ cars since 2000. The shuttles run entirely on electric power (25,000 V overhead line) for low-carbon travel.',
    },
  },
];
