export interface LocalizedText {
  bn: string;
  en: string;
}

export interface VenueLocation {
  name: string;
  address: string;
  lat: number;
  lng: number;
  placeId?: string;
  googleMapsUri?: string;
}

export interface WeddingEvent {
  id: string;
  name: LocalizedText;
  line: LocalizedText;
  start: string;
  place?: LocalizedText;
  map?: string;
  venue?: VenueLocation;
}

export interface WeddingConfig {
  sample: boolean;
  whatsapp: string;
  rsvpEndpoint: string;
  musicSrc: string;
  groom: LocalizedText;
  bride: LocalizedText;
  groomFull: LocalizedText;
  brideFull: LocalizedText;
  groomParents: LocalizedText;
  brideParents: LocalizedText;
  weddingDate: string;
  story: LocalizedText;
  photos: string[];
  events: WeddingEvent[];
}

// Preserved verbatim from Iamsamahi/mahi-suchi-wedding. js/config.js.
// No names, family lines, dates, or venues have been invented or changed.
export const WEDDING_CONFIG: WeddingConfig = {
  sample: false,
  whatsapp: '8801784860684',
  rsvpEndpoint: '',
  musicSrc:
    '/assets/aistudio/Attack_on_Titan_Season_3_OP_-_Red_Swan__Synthesia_-_AudioTrimmer.com__0abaa1c7.mp3',
  groom: {bn: 'মাহী', en: 'Mahi'},
  bride: {bn: 'শুচি', en: 'Suchi'},
  groomFull: {bn: 'শেখ সাইফ আব্দুল্লাহ মাহী', en: 'Sk Saif Abdullah Mahi'},
  brideFull: {bn: 'ফারিয়া কামাল শুচি', en: 'Faria Kamal Suchi'},
  groomParents: {
    bn: 'মরহুম শেখ ওয়াহিদুজ্জামান ও লায়লা আফরোজ-এর ছেলে',
    en: 'Son of the late Sheikh Wahiduzzaman and Laila Afroz',
  },
  brideParents: {
    bn: 'ফরিদ উদ্দিন কামাল ও মরহুমা লুৎফা আফরোজ-এর মেয়ে',
    en: 'Daughter of Farid Uddin Kamal and the late Lutfa Afroz',
  },
  weddingDate: '2027-03-12T00:00:00+06:00',
  story: {bn: '', en: ''},
  photos: [],
  events: [
    {
      id: 'mehendi',
      name: {bn: 'মেহেদী নাইট', en: 'Mehendi Night'},
      line: {
        bn: 'মেহেদীর রঙে রঙিন এক সন্ধ্যা',
        en: 'An evening of mehendi and colour',
      },
      start: '2027-03-11',
    },
    {
      id: 'akdh',
      name: {bn: 'বিয়ে', en: 'Wedding'},
      line: {bn: 'আপনাদের দোয়া চাই', en: 'We ask for your prayers'},
      start: '2027-03-12',
    },
    {
      id: 'walima',
      name: {bn: 'ওয়ালীমা', en: 'Walima'},
      line: {
        bn: 'একসাথে খাওয়া-দাওয়া আর আনন্দ',
        en: 'Join us for the wedding feast',
      },
      start: '2027-03-16',
    },
  ],
};

// Default overview center (Dhaka city center) used solely until a venue is configured.
export const DEFAULT_MAP_CENTER: google.maps.LatLngLiteral = {
  lat: 23.8103,
  lng: 90.4125,
};
