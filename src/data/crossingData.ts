export type Language = 'fr' | 'en';
export type NetworkState = 'online' | 'degraded' | 'offline';
export type CrossingEvent = 'vibration' | 'tunnel_dark' | 'uk_control' | 'french_side' | 'family_break';

export const TRIP_SECONDS = 35 * 60;
export const LOCALIZED_EVENT_LABELS: Record<Language, Record<CrossingEvent, string>> = {
  fr: { vibration: '🌊 Légère vibration', tunnel_dark: '🌑 Tunnel (mode sombre)', uk_control: '🇬🇧 Contrôle britannique (EN)', french_side: '🇫🇷 Côté français (FR)', family_break: '🎲 Pause en famille' },
  en: { vibration: '🌊 Slight vibration', tunnel_dark: '🌑 Tunnel (dark mode)', uk_control: '🇬🇧 UK Control (EN)', french_side: '🇫🇷 French side (FR)', family_break: '🎲 Family break' },
};
export const EVENT_FEEDBACK: Record<Language, Record<CrossingEvent, string>> = {
  fr: { vibration: 'Une légère vibration traverse l’interface. La traversée continue normalement.', tunnel_dark: 'Mode sombre activé pour votre passage dans le tunnel.', uk_control: 'Interface et activité passées en anglais pour le contrôle britannique.', french_side: 'Interface en français et mode clair rétabli côté français.', family_break: 'Votre pause en famille hors ligne est prête !' },
  en: { vibration: 'A gentle vibration passes through the screen. Your crossing continues as normal.', tunnel_dark: 'Dark mode is on for your journey through the tunnel.', uk_control: 'The interface and activity are now in English for UK control.', french_side: 'The interface is back in French and light mode for the French side.', family_break: 'Your offline family break is ready!' },
};
export const COPY = {
  fr: {
    eyebrow: 'VOTRE TRAVERSÉE, À VOTRE RYTHME', title: 'La Manche, en toute sérénité.', subtitle: '35 minutes pour traverser. Tout ce qu’il faut pour en profiter, même sans réseau.', crossing: 'Traversée en cours', journey: 'Votre voyage', remaining: 'restantes', complete: 'terminé', trip: 'Traversée', local: 'Tout fonctionne normalement. Vos informations sont enregistrées sur cet appareil.', localShort: 'Vos données sont enregistrées sur cet appareil.', controls: 'Commandes de démo', showControls: 'Ouvrir les commandes', hideControls: 'Fermer les commandes', network: 'État du réseau', motion: 'Réduire les mouvements', family: 'Une pause en famille', familyIntro: 'Un petit défi pour faire passer le temps, ensemble.', score: 'points', next: 'Question suivante', close: 'Fermer', answer: 'Choisissez une réponse', correct: 'Bien joué !', incorrect: 'Pas tout à fait !', fact: 'Le saviez-vous ?', start: 'Démarrer la traversée', started: 'Traversée démarrée', offline: 'Hors ligne', degraded: 'Réseau faible', online: 'En ligne', from: 'Calais', to: 'Folkestone', duration: '35 min', onboard: 'À bord', language: 'Langue', reset: 'Recommencer', elapsed: 'écoulées', status: 'Vous êtes en sécurité. Votre traversée continue sans interruption.', automatic: 'Reprendre les changements automatiques', scrubHint: 'Faites glisser pour explorer'
  },
  en: {
    eyebrow: 'YOUR CROSSING, AT YOUR OWN PACE', title: 'Cross the Channel, calmly.', subtitle: '35 minutes to cross. Everything you need to enjoy the journey, even without a signal.', crossing: 'Crossing in progress', journey: 'Your journey', remaining: 'remaining', complete: 'complete', trip: 'Crossing', local: 'Everything is running smoothly. Your information is saved on this device.', localShort: 'Your data is saved on this device.', controls: 'Demo controls', showControls: 'Open controls', hideControls: 'Close controls', network: 'Network status', motion: 'Reduce motion', family: 'Family break', familyIntro: 'A little challenge to pass the time, together.', score: 'points', next: 'Next question', close: 'Close', answer: 'Choose an answer', correct: 'Well done!', incorrect: 'Not quite!', fact: 'Did you know?', start: 'Start crossing', started: 'Crossing started', offline: 'Offline', degraded: 'Weak signal', online: 'Online', from: 'Calais', to: 'Folkestone', duration: '35 min', onboard: 'On board', language: 'Language', reset: 'Start again', elapsed: 'elapsed', status: 'You’re all set. Your crossing continues without interruption.', automatic: 'Resume automatic milestones', scrubHint: 'Drag to explore'
  }
} as const;

export const QUIZ = [
  { question: { fr: 'Combien de temps dure la traversée en Le Shuttle ?', en: 'How long does the Le Shuttle crossing take?' }, options: { fr: ['20 minutes', '35 minutes', '1 heure'], en: ['20 minutes', '35 minutes', '1 hour'] }, answer: 1, fact: { fr: 'Le trajet sous la Manche dure environ 35 minutes.', en: 'The journey through the Channel Tunnel takes around 35 minutes.' } },
  { question: { fr: 'Quel est le nom du terminal britannique ?', en: 'What is the name of the UK terminal?' }, options: { fr: ['Dover', 'Folkestone', 'Brighton'], en: ['Dover', 'Folkestone', 'Brighton'] }, answer: 1, fact: { fr: 'Le terminal britannique du Shuttle se trouve à Folkestone, dans le Kent.', en: 'The UK Shuttle terminal is in Folkestone, Kent.' } },
  { question: { fr: 'Quelle mer relie le tunnel sous la Manche ?', en: 'Which sea does the Channel Tunnel pass beneath?' }, options: { fr: ['La mer du Nord', 'La Manche', 'La mer d’Irlande'], en: ['The North Sea', 'The English Channel', 'The Irish Sea'] }, answer: 1, fact: { fr: 'Le tunnel passe sous le détroit du Pas-de-Calais.', en: 'The tunnel passes beneath the Strait of Dover.' } },
  { question: { fr: 'Quel côté de la route conduit-on au Royaume-Uni ?', en: 'Which side of the road do people drive on in the UK?' }, options: { fr: ['À droite', 'À gauche', 'Au milieu'], en: ['The right', 'The left', 'The middle'] }, answer: 1, fact: { fr: 'Au Royaume-Uni, on roule à gauche. Gardez cela en tête en sortant du terminal !', en: 'In the UK, traffic drives on the left. Keep that in mind as you leave the terminal!' } },
  { question: { fr: 'Quel véhicule monte à bord du Shuttle ?', en: 'Which vehicle boards the Shuttle?' }, options: { fr: ['Les voitures', 'Les bateaux', 'Les avions'], en: ['Cars', 'Boats', 'Planes'] }, answer: 0, fact: { fr: 'Vous restez dans votre véhicule pendant la traversée à bord du train.', en: 'You stay with your vehicle during the train crossing.' } },
  { question: { fr: 'Dans quel département français se trouve Calais ?', en: 'Which French département is Calais in?' }, options: { fr: ['Nord', 'Pas-de-Calais', 'Somme'], en: ['Nord', 'Pas-de-Calais', 'Somme'] }, answer: 1, fact: { fr: 'Calais se trouve dans le Pas-de-Calais, dans les Hauts-de-France.', en: 'Calais is in Pas-de-Calais, in the Hauts-de-France region.' } },
  { question: { fr: 'Quel mammifère marin peut parfois être aperçu dans la Manche ?', en: 'Which marine mammal can sometimes be spotted in the Channel?' }, options: { fr: ['Le dauphin', 'Le panda', 'Le kangourou'], en: ['Dolphin', 'Panda', 'Kangaroo'] }, answer: 0, fact: { fr: 'Des dauphins et des marsouins vivent dans les eaux de la Manche.', en: 'Dolphins and porpoises live in the waters of the Channel.' } },
  { question: { fr: 'Quelle friandise britannique accompagne souvent le thé ?', en: 'Which British treat is often served with tea?' }, options: { fr: ['Le scone', 'Le macaron', 'Le churro'], en: ['Scone', 'Macaron', 'Churro'] }, answer: 0, fact: { fr: 'Les scones sont souvent servis avec de la confiture et de la crème.', en: 'Scones are often served with jam and cream.' } },
];

export const MEMORY_PAIRS = [
  { id: 'calais', label: { fr: '🚉 Calais', en: '🚉 Calais' }, match: { fr: 'Départ 🇫🇷', en: 'Depart 🇫🇷' } },
  { id: 'folkestone', label: { fr: '⚓ Folkestone', en: '⚓ Folkestone' }, match: { fr: 'Arrivée 🇬🇧', en: 'Arrival 🇬🇧' } },
  { id: 'train', label: { fr: 'Le Shuttle', en: 'Le Shuttle' }, match: { fr: 'Train 🚆', en: 'Train 🚆' } },
  { id: 'tunnel', label: { fr: '🌊 La Manche', en: '🌊 The Channel' }, match: { fr: 'Tunnel sous-marin', en: 'Undersea tunnel' } },
];

export const WORD_CHALLENGES = [
  { fr: 'billet', en: 'ticket' }, { fr: 'départ', en: 'departure' }, { fr: 'arrivée', en: 'arrival' },
  { fr: 'train', en: 'train' }, { fr: 'voyage', en: 'journey' }, { fr: 'bateau', en: 'boat' },
  { fr: 'phare', en: 'lighthouse' }, { fr: 'plage', en: 'beach' },
];
