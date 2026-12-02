export type Language = 'fr' | 'en';
export type NetworkState = 'online' | 'degraded' | 'offline';
export type CrossingEvent = 'vibration' | 'tunnel_dark' | 'uk_control' | 'french_side' | 'family_break';

export const TRIP_SECONDS = 35 * 60;
export const LOCALIZED_EVENT_LABELS: Record<Language, Record<CrossingEvent, string>> = {
  fr: { vibration: '🌊 Légères vibrations', tunnel_dark: '🌑 Passage en tunnel', uk_control: '🇬🇧 Contrôle britannique · EN', french_side: '🇫🇷 Côté français · FR', family_break: '🎲 Pause en famille' },
  en: { vibration: '🌊 Track vibration', tunnel_dark: '🌑 Enter the tunnel', uk_control: '🇬🇧 UK control · EN', french_side: '🇫🇷 French side · FR', family_break: '🎲 Family break' },
};
export const EVENT_FEEDBACK: Record<Language, Record<CrossingEvent, string>> = {
  fr: { vibration: 'Une légère vibration accompagne le passage du train sous la Manche.', tunnel_dark: 'Ambiance du tunnel activée : éclairage profond et lueurs turquoise.', uk_control: 'Interface, données et jeux passés en anglais pour le contrôle britannique.', french_side: 'Interface, données et jeux de retour en français côté Calais.', family_break: 'La pause familiale hors ligne est prête !' },
  en: { vibration: 'A gentle vibration accompanies the train beneath the Channel.', tunnel_dark: 'Tunnel atmosphere enabled, with deep lighting and turquoise glow.', uk_control: 'The interface, data and games switched to English for UK control.', french_side: 'The interface, data and games are back in French on the Calais side.', family_break: 'Your offline family break is ready!' },
};
export const COPY = {
  fr: {
    eyebrow: 'VOTRE TRAVERSÉE, À VOTRE RYTHME', title: 'La Manche, par le rail.', subtitle: '35 minutes à bord du train-navette, sous le fond marin.', crossing: 'Traversée en cours', journey: 'Votre voyage', remaining: 'temps restant', complete: 'terminé', trip: 'Traversée', local: 'L’application reste disponible hors ligne. Vos données sont enregistrées sur cet appareil.', localShort: 'Données enregistrées sur cet appareil.', controls: 'Commandes de démo', showControls: 'Ouvrir les commandes', hideControls: 'Fermer les commandes', network: 'État du réseau', motion: 'Réduire les mouvements', family: 'Pause en famille', familyIntro: 'Un petit défi pour faire passer le temps, ensemble.', score: 'points', next: 'Question suivante', close: 'Fermer', answer: 'Choisissez une réponse', correct: 'Bien joué !', incorrect: 'Pas tout à fait !', fact: 'Le saviez-vous ?', start: 'Démarrer la traversée', started: 'Traversée démarrée', offline: 'Hors ligne', degraded: 'Connexion faible', online: 'En ligne', from: 'Calais', to: 'Folkestone', duration: '35 min', onboard: 'À bord', language: 'Langue', reset: 'Recommencer', elapsed: 'écoulées', status: 'Votre traversée continue sans interruption. Jeux et informations restent disponibles hors ligne.', automatic: 'Reprendre les changements automatiques', scrubHint: 'Faites glisser pour explorer'
  },
  en: {
    eyebrow: 'YOUR CROSSING, AT YOUR OWN PACE', title: 'Across the Channel, by rail.', subtitle: '35 minutes aboard the vehicle shuttle, beneath the seabed.', crossing: 'Crossing in progress', journey: 'Your journey', remaining: 'time remaining', complete: 'complete', trip: 'Crossing', local: 'The app works offline. Your data is saved on this device.', localShort: 'Data saved on this device.', controls: 'Demo controls', showControls: 'Open controls', hideControls: 'Close controls', network: 'Network status', motion: 'Reduce motion', family: 'Family break', familyIntro: 'A little challenge to pass the time, together.', score: 'points', next: 'Next question', close: 'Close', answer: 'Choose an answer', correct: 'Well done!', incorrect: 'Not quite!', fact: 'Did you know?', start: 'Start crossing', started: 'Crossing started', offline: 'Offline', degraded: 'Weak connection', online: 'Online', from: 'Calais', to: 'Folkestone', duration: '35 min', onboard: 'On board', language: 'Language', reset: 'Start again', elapsed: 'elapsed', status: 'Your crossing continues uninterrupted. Games and information remain available offline.', automatic: 'Resume automatic milestones', scrubHint: 'Drag to explore'
  }
} as const;
export { QUIZ } from './quizData';
export const MEMORY_PAIRS = [
  { id: 'calais', label: { fr: '🚉 Calais', en: '🚉 Calais' }, match: { fr: '🇫🇷 Départ', en: '🇫🇷 Departure' } },
  { id: 'folkestone', label: { fr: '⚓ Folkestone', en: '⚓ Folkestone' }, match: { fr: '🇬🇧 Arrivée', en: '🇬🇧 Arrival' } },
  { id: 'train', label: { fr: '🚆 LeShuttle', en: '🚆 LeShuttle' }, match: { fr: '800 m de train', en: '800 m train' } },
  { id: 'cars', label: { fr: '🚗 Voiture', en: '🚗 Car' }, match: { fr: 'À bord du train', en: 'On the train' } },
  { id: 'tunnel', label: { fr: '🌊 La Manche', en: '🌊 The Channel' }, match: { fr: 'Tunnel ferroviaire', en: 'Rail tunnel' } },
  { id: 'service', label: { fr: '🛠️ Tunnel de service', en: '🛠️ Service tunnel' }, match: { fr: 'Trois tunnels au total', en: 'Three tunnels in total' } },
];
export const WORD_CHALLENGES = [
  { fr: 'billet', en: 'ticket' }, { fr: 'départ', en: 'departure' }, { fr: 'arrivée', en: 'arrival' },
  { fr: 'train', en: 'train' }, { fr: 'voyage', en: 'journey' }, { fr: 'tunnel', en: 'tunnel' },
  { fr: 'voie ferrée', en: 'railway track' }, { fr: 'voiture', en: 'car' }, { fr: 'quai', en: 'platform' }, { fr: 'traversée', en: 'crossing' },
];
