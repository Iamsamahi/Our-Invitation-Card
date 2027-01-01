import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {Alpona} from './components/Alpona';
import {VenueMapSection} from './components/VenueMapSection';
import {type Language, TRANSLATIONS} from './config/i18n';
import {SeamlessAudioLooper} from './lib/seamlessAudioLoop';
import {
  type VenueLocation,
  WEDDING_CONFIG,
  type WeddingEvent,
} from './config/wedding';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';

function getInitialLang(): Language {
  try {
    const queryLang = new URLSearchParams(window.location.search).get('lang');
    if (queryLang === 'en' || queryLang === 'bn') return queryLang;
    const saved = window.localStorage.getItem('wedding-language');
    if (saved === 'en' || saved === 'bn') return saved;
  } catch {
    // Ignore storage/URL errors
  }
  return 'bn';
}

function getLocale(lang: Language): string {
  return lang === 'bn' ? 'bn-BD' : 'en-GB';
}

function isValidDate(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

function formatDate(
  date: string,
  lang: Language,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(getLocale(lang), {
    timeZone: 'Asia/Dhaka',
    ...options,
  }).format(new Date(date));
}

function formatFullDay(date: string, lang: Language): string {
  return formatDate(date, lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function hasTime(start: string): boolean {
  return start.includes('T');
}

function prefersCalm(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export default function App() {
  const [lang, setLang] = useState<Language>(getInitialLang);
  const [opened, setOpened] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [events, setEvents] = useState<WeddingEvent[]>(WEDDING_CONFIG.events);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    WEDDING_CONFIG.events[0]?.id ?? '',
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const looperRef = useRef<SeamlessAudioLooper | null>(null);

  const t = TRANSLATIONS[lang];
  const coupleNames = `${WEDDING_CONFIG.groom[lang]} ${lang === 'bn' ? 'ও' : '&'} ${WEDDING_CONFIG.bride[lang]}`;
  const formattedWeddingDate = formatFullDay(WEDDING_CONFIG.weddingDate, lang);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!WEDDING_CONFIG.musicSrc) return;
    const looper = new SeamlessAudioLooper(WEDDING_CONFIG.musicSrc, () => {});
    looperRef.current = looper;

    const handleVisibility = () => {
      if (!document.hidden) looper.resumeIfActive();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      looper.destroy();
      looperRef.current = null;
    };
  }, []);

  // If the music could not start on opening, the next tap tries again.
  useEffect(() => {
    if (!opened) return;
    const retry = () => void looperRef.current?.play();
    document.addEventListener('click', retry);
    return () => document.removeEventListener('click', retry);
  }, [opened]);

  const switchLanguage = useCallback(() => {
    const next: Language = lang === 'bn' ? 'en' : 'bn';
    try {
      window.localStorage.setItem('wedding-language', next);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', next);
      window.history.replaceState({}, '', url);
    } catch {
      // Ignore history/storage errors
    }
    setLang(next);
  }, [lang]);

  const openInvitation = useCallback(() => {
    if (opened || isOpening) return;
    // Browsers only allow sound to start from a tap, so start it right here.
    void looperRef.current?.play();
    if (prefersCalm()) {
      setOpened(true);
      window.scrollTo({top: 0, behavior: 'instant'});
      return;
    }
    setIsOpening(true);
    window.setTimeout(() => setIsLeaving(true), 1250);
    window.setTimeout(() => {
      setOpened(true);
      window.scrollTo({top: 0, behavior: 'instant'});
    }, 1750);
  }, [opened, isOpening]);

  const handleAssignVenue = useCallback(
    (eventId: string, venue: VenueLocation | undefined) => {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                venue,
                place: venue
                  ? {
                      bn: venue.address
                        ? `${venue.name}, ${venue.address}`
                        : venue.name,
                      en: venue.address
                        ? `${venue.name}, ${venue.address}`
                        : venue.name,
                    }
                  : undefined,
              }
            : ev,
        ),
      );
    },
    [],
  );

  const countdownParts = useMemo(() => {
    const target = new Date(WEDDING_CONFIG.weddingDate).getTime();
    const seconds = Math.max(0, Math.floor((target - nowMs) / 1000));
    if (!Number.isFinite(seconds) || seconds <= 0) return null;
    return [
      Math.floor(seconds / 86400),
      Math.floor((seconds % 86400) / 3600),
      Math.floor((seconds % 3600) / 60),
      seconds % 60,
    ];
  }, [nowMs]);

  const storyText = WEDDING_CONFIG.story[lang];
  const photos = WEDDING_CONFIG.photos;

  const utilityBar = (
    <div className="utility-bar" aria-label="Page controls">
      <button
        type="button"
        onClick={switchLanguage}
        aria-label={lang === 'bn' ? 'ভাষা পরিবর্তন করুন' : 'Switch language'}>
        {lang === 'bn' ? 'EN' : 'বাং'}
      </button>
    </div>
  );

  const appContent = (
    <>
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800">
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      {!opened ? (
        <section
          className={`cover ${isOpening ? 'is-opening' : ''} ${isLeaving ? 'is-leaving' : ''}`}
          aria-label="Wedding invitation cover">
          <div className="cover-frame">
            {utilityBar}
            <p className="eyebrow">{t.invite}</p>
            <div className="seal" aria-hidden="true">
              <span>{lang === 'bn' ? 'ম' : 'M'}</span>
              <i>♥</i>
              <span>{lang === 'bn' ? 'শ' : 'S'}</span>
            </div>
            <Alpona className="alpona cover-alpona" />
            <p className="cover-kicker">{t.bism}</p>
            <h1>{coupleNames}</h1>
            <p className="cover-date">{formattedWeddingDate}</p>
            <button
              type="button"
              className="open-button"
              onClick={openInvitation}>
              <span>{t.open}</span>
              <span aria-hidden="true">↗</span>
            </button>
            <p className="cover-foot">{t.tap}</p>
            <div
              className="envelope-scene"
              onClick={openInvitation}
              aria-hidden="true">
              <div className="envelope-letter" />
              <div className="envelope-back" />
              <div className="envelope-flap" />
              <div className="envelope-front" />
              <div className="envelope-wax">♥</div>
            </div>
          </div>
        </section>
      ) : (
        <main className="wedding-main is-entering">
          {utilityBar}
          {WEDDING_CONFIG.sample && <p className="sample-note">{t.sample}</p>}

          <header className="hero section-dark">
            <div className="hero-ornament">
              <Alpona className="alpona hero-alpona" />
            </div>
            <p className="eyebrow">{t.bism}</p>
            <p className="hero-intro">{t.we}</p>
            <h1>{coupleNames}</h1>
            <p className="hero-date">{formattedWeddingDate}</p>
            <div className="hero-flourish" aria-hidden="true">
              ✿ ✿ ✿
            </div>
          </header>

          <section className="family section">
            <p className="section-kicker">{t.fam}</p>
            <h2>{t.familyTitle}</h2>
            <div className="family-grid">
              <article className="family-card">
                <span className="family-dot">✿</span>
                <p>{WEDDING_CONFIG.groomParents[lang]}</p>
                <h3>{WEDDING_CONFIG.groomFull[lang]}</h3>
              </article>
              <div className="family-heart" aria-hidden="true">
                ♥
              </div>
              <article className="family-card">
                <span className="family-dot">✿</span>
                <p>{WEDDING_CONFIG.brideParents[lang]}</p>
                <h3>{WEDDING_CONFIG.brideFull[lang]}</h3>
              </article>
            </div>
          </section>

          <section className="countdown-section section-dark">
            <p className="section-kicker">{t.countKicker}</p>
            <h2>{t.left}</h2>
            <div className="count" aria-live="off">
              {countdownParts ? (
                countdownParts.map((value, idx) => (
                  <div key={idx} className="count-unit">
                    <b>{value.toLocaleString(getLocale(lang))}</b>
                    <span>{t.u[idx]}</span>
                  </div>
                ))
              ) : (
                <p className="count-done">{t.done}</p>
              )}
            </div>
            <p className="count-note">{t.countNote}</p>
          </section>

          <section className="events-section section">
            <p className="section-kicker">{t.eventKicker}</p>
            <h2>{t.when}</h2>
            <div className="events-grid">
              {events.length ? (
                events.map((event, index) => {
                  const dateText = isValidDate(event.start)
                    ? formatFullDay(event.start, lang)
                    : t.tba;
                  const timeText =
                    hasTime(event.start) && isValidDate(event.start)
                      ? formatDate(event.start, lang, {
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true,
                        })
                      : '';
                  return (
                    <article key={event.id} className="event-card">
                      <span className="event-number">0{index + 1}</span>
                      <div className="event-symbol" aria-hidden="true">
                        ✿
                      </div>
                      <h3>{event.name[lang]}</h3>
                      <p className="event-line">{event.line[lang]}</p>
                      <p className="event-date">{dateText}</p>
                      {timeText && <p className="event-time">{timeText}</p>}
                      <p className="event-place">
                        {event.place ? event.place[lang] : t.tba}
                      </p>
                    </article>
                  );
                })
              ) : (
                <p>{t.noEvents}</p>
              )}
            </div>
          </section>

          <VenueMapSection
            lang={lang}
            events={events}
            selectedEventId={selectedEventId}
            onSelectEvent={setSelectedEventId}
            onAssignVenue={handleAssignVenue}
            hasApiKey={Boolean(MAPS_API_KEY)}
          />

          {storyText && (
            <section className="story-section section section-dark">
              <p className="section-kicker">{t.storyKicker}</p>
              <h2>{t.story}</h2>
              <p className="story-copy">{storyText}</p>
            </section>
          )}

          {photos.length > 0 && (
            <section className="gallery-section section">
              <p className="section-kicker">{t.galleryKicker}</p>
              <h2>{t.moments}</h2>
              <div className="gallery-grid">
                {photos.map((src, i) => (
                  <figure
                    key={src}
                    className={`gallery-photo photo-${Math.min(photos.length, 4)}`}>
                    <img
                      src={src}
                      alt={`${t.guestPhoto} ${i + 1}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </figure>
                ))}
              </div>
            </section>
          )}

          <section className="presence-section section">
            <div className="presence-card">
              <Alpona className="alpona presence-alpona" />
              <h2>{t.presence}</h2>
              <div className="presence-flourish" aria-hidden="true">
                ✿ ✿ ✿
              </div>
            </div>
          </section>

          <footer className="closing section-dark">
            <div className="closing-art">
              <Alpona className="alpona closing-alpona" />
            </div>
            <p className="section-kicker">{t.closingKicker}</p>
            <h2>{t.bye}</h2>
            <p>{coupleNames}</p>
            <span className="closing-flower" aria-hidden="true">
              ✿
            </span>
          </footer>
        </main>
      )}

    </>
  );

  if (!MAPS_API_KEY) {
    return appContent;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker', 'places']}
      language={lang}
      region="BD">
      {appContent}
    </APIProvider>
  );
}
