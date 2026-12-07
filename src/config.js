import { EXAMPLE_ART } from './components/ExampleArtSvg';

// Easy single-place configuration for Manifest 2027
export const APP_CONFIG = {
  appName: 'Manifest 2027',
  tagline: 'Your dreams. Your goals. Your year.',
  // Deadline date in YYYY-MM-DD (default: Dec 28, 2026)
  deadlineDate: '2026-12-28',
  deadlineLabel: 'December 28, 2026',
  newYearDate: '2027-01-01',
  futureMessageUnlockDate: '2027-12-31',
  maxBoards: 30,
  maxItemsPerBoard: 20,
  maxPhotoPayloadChars: 380000,
  maxNoteLength: 280,
};

export function getCountdownStats(now = new Date(), deadlineStr = APP_CONFIG.deadlineDate) {
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [dy, dm, dd] = deadlineStr.split('-').map(Number);
  const deadlineUtc = Date.UTC(dy, dm - 1, dd);
  const newYearUtc = Date.UTC(2027, 0, 1);

  const msPerDay = 86400000;
  const daysTo2027 = Math.max(0, Math.round((newYearUtc - todayUtc) / msPerDay));
  const daysToDeadline = Math.max(0, Math.round((deadlineUtc - todayUtc) / msPerDay));
  const isDeadlineReached = todayUtc >= deadlineUtc;
  const deadlineLocal = new Date(dy, dm - 1, dd);

  return {
    daysTo2027,
    daysToDeadline,
    isDeadlineReached,
    deadlineLabel: deadlineLocal.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

// Curated DK Board Example boards shown on the homepage (clearly labelled "Example")
export const EXAMPLE_BOARDS = [
  {
    id: 'dk-board-example-1',
    title: 'DK Board Example',
    subtitle: 'Quiet Mornings, Travel & Shared Dreams',
    items: [
      {
        id: 'ex-1',
        kind: 'photo',
        caption: 'Sunrise over calm hills',
        imageUrl: EXAMPLE_ART.sunrise,
        x: 3,
        y: 9,
        rotation: -3,
        scale: 0.94,
        pinStyle: 'clip',
        dateStamp: 'EXAMPLE',
        cheers: 4,
      },
      {
        id: 'ex-2',
        kind: 'message',
        specialType: 'word',
        noteShape: 'ribbon',
        text: 'SERENITY — moving slowly, choosing deeply, and protecting calm mornings.',
        x: 50,
        y: 8,
        rotation: 2.5,
        scale: 0.94,
        pinStyle: 'tape',
        dateStamp: 'EXAMPLE',
        cheers: 6,
      },
      {
        id: 'ex-3',
        kind: 'quote',
        text: 'What you gently build day by day becomes a whole life.',
        x: 3,
        y: 55,
        rotation: 2,
        scale: 0.94,
        pinStyle: 'pin',
        dateStamp: 'EXAMPLE',
        taggedFriends: [{ boardId: 'ex-friend', name: 'Noor' }],
        cheers: 5,
      },
      {
        id: 'ex-4',
        kind: 'photo',
        caption: 'By the sea & new journeys',
        imageUrl: EXAMPLE_ART.sea,
        x: 51,
        y: 53,
        rotation: -2.5,
        scale: 0.94,
        pinStyle: 'pin',
        dateStamp: 'EXAMPLE',
        taggedFriends: [{ boardId: 'ex-friend-2', name: 'Sam' }],
        cheers: 3,
      },
    ],
  },
  {
    id: 'dk-board-example-2',
    title: 'DK Board Example · Special Notes',
    subtitle: 'Typewriter Wishes, Dua / Prayer & Future Notes',
    items: [
      {
        id: 'ex-5',
        kind: 'message',
        noteShape: 'classic',
        text: 'Finish twelve books beside a warm cup of tea and watch the night sky.',
        x: 3,
        y: 8,
        rotation: -2.5,
        scale: 0.94,
        pinStyle: 'tape',
        dateStamp: 'EXAMPLE',
        cheers: 4,
      },
      {
        id: 'ex-6',
        kind: 'message',
        specialType: 'dua',
        noteShape: 'crescent',
        duaFor: 'Friends & Family',
        text: 'May 2027 bring calm hearts, steady health, and gentle light.',
        x: 50,
        y: 8,
        rotation: 2.5,
        scale: 0.94,
        pinStyle: 'tape',
        dateStamp: 'EXAMPLE',
        cheers: 7,
      },
      {
        id: 'ex-7',
        kind: 'message',
        specialType: 'revival',
        noteShape: 'sun',
        text: 'Paint a little garden notebook.',
        revival: {
          lovedDream: 'My little garden notebook',
          newMindset: 'Progress over perfection',
          firstStep: '15 quiet minutes every Sunday',
        },
        x: 3,
        y: 53,
        rotation: 2,
        scale: 0.94,
        pinStyle: 'tape',
        dateStamp: 'EXAMPLE',
        cheers: 5,
      },
      {
        id: 'ex-8',
        kind: 'message',
        specialType: 'future',
        noteShape: 'envelope',
        text: 'I feel peaceful and proud of showing up with patience.',
        x: 51,
        y: 55,
        rotation: -2,
        scale: 0.94,
        pinStyle: 'tape',
        dateStamp: 'EXAMPLE',
        cheers: 4,
      },
    ],
  },
];

// Additional small SVG visual gallery strip inside Example showcase
export const EXAMPLE_MINI_SCENES = [
  { id: 'ms-mtn', label: 'Mountains', src: EXAMPLE_ART.mountains },
  { id: 'ms-books', label: 'Books', src: EXAMPLE_ART.books },
  { id: 'ms-garden', label: 'Garden', src: EXAMPLE_ART.garden },
  { id: 'ms-sky', label: 'Night sky', src: EXAMPLE_ART.nightSky },
  { id: 'ms-travel', label: 'Travel', src: EXAMPLE_ART.travel },
];
