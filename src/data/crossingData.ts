export type { Language } from '@/lib/copy';
export type NetworkState = 'online' | 'degraded' | 'offline';
export type CrossingEvent = 'vibration' | 'tunnel_dark' | 'uk_control' | 'french_side' | 'family_break';

export const TRIP_SECONDS = 35 * 60;
export { QUIZ } from './quizData';
export const MEMORY_PAIRS = [
  { id: 'calais', label: { fr: 'Calais', en: 'Calais' }, match: { fr: 'Départ', en: 'Departure' } },
  { id: 'folkestone', label: { fr: 'Folkestone', en: 'Folkestone' }, match: { fr: 'Arrivée', en: 'Arrival' } },
  { id: 'train', label: { fr: 'LeShuttle', en: 'LeShuttle' }, match: { fr: '800 m de train', en: '800 m train' } },
  { id: 'cars', label: { fr: 'Voiture', en: 'Car' }, match: { fr: 'À bord du train', en: 'On the train' } },
  { id: 'tunnel', label: { fr: 'La Manche', en: 'The Channel' }, match: { fr: 'Tunnel ferroviaire', en: 'Rail tunnel' } },
  { id: 'service', label: { fr: 'Tunnel de service', en: 'Service tunnel' }, match: { fr: 'Trois tunnels au total', en: 'Three tunnels in total' } },
];
export const WORD_CHALLENGES = [
  { fr: 'billet', en: 'ticket' }, { fr: 'départ', en: 'departure' }, { fr: 'arrivée', en: 'arrival' },
  { fr: 'train', en: 'train' }, { fr: 'voyage', en: 'journey' }, { fr: 'tunnel', en: 'tunnel' },
  { fr: 'voie ferrée', en: 'railway track' }, { fr: 'voiture', en: 'car' }, { fr: 'quai', en: 'platform' }, { fr: 'traversée', en: 'crossing' },
];
