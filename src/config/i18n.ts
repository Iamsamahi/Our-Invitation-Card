export type Language = 'bn' | 'en';

export interface Translations {
  playMusic: string;
  pauseMusic: string;
  invite: string;
  open: string;
  tap: string;
  bism: string;
  we: string;
  fam: string;
  familyTitle: string;
  countKicker: string;
  left: string;
  u: [string, string, string, string];
  done: string;
  countNote: string;
  eventKicker: string;
  when: string;
  tba: string;
  map: string;
  storyKicker: string;
  story: string;
  galleryKicker: string;
  moments: string;
  presence: string;
  closingKicker: string;
  bye: string;
  sample: string;
  noEvents: string;
  guestPhoto: string;
  // Added solely for the new interactive Venue & Map section
  venueKicker: string;
  venueTitle: string;
  venuePending: string;
  venuePendingHint: string;
  openInMaps: string;
  getDirections: string;
  showAllVenues: string;
  searchToggleOpen: string;
  searchToggleClose: string;
  searchPlaceholder: string;
  searchHelper: string;
  searchError: string;
  retry: string;
  clearVenue: string;
  copyConfig: string;
  copied: string;
  missingKey: string;
  mapLoadError: string;
  eventSelected: string;
  venueAssigned: string;
  mapPrivacyNote: string;
}

// Existing keys preserved verbatim from Iamsamahi/mahi-suchi-wedding. js/i18n.js.
export const TRANSLATIONS: Record<Language, Translations> = {
  bn: {
    playMusic: 'সুর চালু করুন',
    pauseMusic: 'সুর থামান',
    invite: 'সাদর নিমন্ত্রণ',
    open: 'নিমন্ত্রণপত্র খুলুন',
    tap: 'ভালোবাসা দিয়ে তৈরি এই নিমন্ত্রণটি খুলতে স্পর্শ করুন',
    bism: 'বিসমিল্লাহির রাহমানির রাহিম',
    we: 'আমাদের শুভ পরিণয়ের আনন্দঘন মুহূর্তে',
    fam: 'দুই পরিবারের পক্ষ থেকে',
    familyTitle: 'বর ও কনের পরিচয়',
    countKicker: 'শুভ দিনের অপেক্ষায়',
    left: 'আর মাত্র',
    u: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'],
    done: 'শুভ দিনটি এসে গেছে!',
    countNote: 'আপনাদের দোয়া ও ভালোবাসায় দিনটি পূর্ণতা পাক।',
    eventKicker: 'দিনক্ষণ',
    when: 'অনুষ্ঠানসূচি',
    tba: 'সময় ও স্থান শীঘ্রই জানানো হবে',
    map: 'ম্যাপে দেখুন',
    storyKicker: 'আমাদের পথচলা',
    story: 'আমাদের গল্প',
    galleryKicker: 'স্মৃতির অ্যালবাম',
    moments: 'কিছু প্রিয় মুহূর্ত',
    presence: 'আপনার উপস্থিতি আমাদের একান্ত কাম্য',
    closingKicker: 'আপনাদের অপেক্ষায়',
    bye: 'দেখা হবে, ইনশাআল্লাহ!',
    sample: 'নমুনা তথ্য: নাম, তারিখ ও ঠিকানা যাচাই করুন',
    noEvents: 'অনুষ্ঠানের তথ্য পাওয়া যায়নি।',
    guestPhoto: 'স্মৃতির মুহূর্ত',
    venueKicker: 'যাতায়াত ও ঠিকানা',
    venueTitle: 'ভেন্যু',
    venuePending: 'এই অনুষ্ঠানের স্থান এখনো নির্ধারণ করা হয়নি।',
    venuePendingHint:
      'ভেন্যু চূড়ান্ত হলে এখানে পিন ও দিকনির্দেশনা দেখা যাবে। এখন প্রিভিউ দেখতে নিচের ভেন্যু অনুসন্ধান ব্যবহার করুন।',
    openInMaps: 'গুগল ম্যাপে খুলুন',
    getDirections: 'দিকনির্দেশনা',
    showAllVenues: 'সব ভেন্যু',
    searchToggleOpen: 'ভেন্যু খুঁজুন ও প্রিভিউ করুন',
    searchToggleClose: 'অনুসন্ধান বন্ধ করুন',
    searchPlaceholder: 'ভেন্যুর নাম বা ঠিকানা লিখুন...',
    searchHelper: 'নির্বাচিত অনুষ্ঠানের জন্য একটি স্থান খুঁজে ম্যাপে পিন করুন।',
    searchError: 'স্থান অনুসন্ধান করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
    retry: 'আবার চেষ্টা',
    clearVenue: 'পিন সরান',
    copyConfig: 'config স্নিপেট কপি করুন',
    copied: 'কপি হয়েছে!',
    missingKey:
      'মানচিত্র দেখাতে Google Maps API কী সেট করা প্রয়োজন।',
    mapLoadError: 'মানচিত্র লোড করা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
    eventSelected: 'নির্বাচিত অনুষ্ঠান',
    venueAssigned: 'পিন যুক্ত হয়েছে',
    mapPrivacyNote: 'মানচিত্র ও ঠিকানা Google Maps-এর মাধ্যমে প্রদর্শিত।',
  },
  en: {
    playMusic: 'Play music',
    pauseMusic: 'Pause music',
    invite: 'A heartfelt invitation',
    open: 'Open your invitation',
    tap: 'Tap to open this invitation, made with love',
    bism: 'Bismillahir Rahmanir Rahim',
    we: 'With joyful hearts, we invite you to celebrate',
    fam: 'With love from both families',
    familyTitle: "Let's know the groom and bride!",
    countKicker: 'Counting down to our day',
    left: 'The celebration begins in',
    u: ['days', 'hours', 'minutes', 'seconds'],
    done: 'The happy day is here!',
    countNote: 'Your prayers and presence will make our day complete.',
    eventKicker: 'Save the dates',
    when: 'Wedding celebrations',
    tba: 'Time and venue to be announced',
    map: 'View map',
    storyKicker: 'How it began',
    story: 'Our story',
    galleryKicker: 'A few keepsakes',
    moments: 'Moments we cherish',
    presence: 'Your presence is our heartfelt wish',
    closingKicker: 'We look forward to celebrating with you',
    bye: 'Until we meet, InshaAllah!',
    sample: 'Sample details: please verify names, dates and venues',
    noEvents: 'Event details are not available.',
    guestPhoto: 'A cherished moment',
    venueKicker: 'Venue & Directions',
    venueTitle: 'Venue',
    venuePending: 'The venue for this event has not been announced yet.',
    venuePendingHint:
      'Once confirmed, the exact pin and directions will appear here. Use venue search below to preview a real location on the map.',
    openInMaps: 'Open in Google Maps',
    getDirections: 'Directions',
    showAllVenues: 'All venues',
    searchToggleOpen: 'Search & preview a venue',
    searchToggleClose: 'Close venue search',
    searchPlaceholder: 'Search a venue name or address...',
    searchHelper: 'Search a real location to preview its pin on the map for the selected event.',
    searchError: 'Unable to load venue suggestions. Please try again.',
    retry: 'Retry',
    clearVenue: 'Clear pin',
    copyConfig: 'Copy config snippet',
    copied: 'Copied!',
    missingKey:
      'A Google Maps API key is required to display the interactive map.',
    mapLoadError: 'Unable to load the map right now. Please try again later.',
    eventSelected: 'Selected event',
    venueAssigned: 'Pin set',
    mapPrivacyNote: 'Interactive map and place search powered by Google Maps.',
  },
};
