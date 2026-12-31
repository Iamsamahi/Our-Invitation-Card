import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ExternalLink,
  MapPin,
  Navigation,
  Search,
  Trash2,
} from 'lucide-react';
import {type Language, TRANSLATIONS} from '../config/i18n';
import {
  DEFAULT_MAP_CENTER,
  type VenueLocation,
  type WeddingEvent,
} from '../config/wedding';
import {
  isQuotaError,
  useAutocompleteSuggestions,
} from '../hooks/useAutocompleteSuggestions';

interface VenueMapSectionProps {
  lang: Language;
  events: WeddingEvent[];
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
  onAssignVenue: (eventId: string, venue: VenueLocation | undefined) => void;
  hasApiKey: boolean;
}

function getDirectionsUrl(venue: VenueLocation): string {
  const query = `${venue.lat},${venue.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

function getMapsSearchUrl(venue: VenueLocation): string {
  if (venue.googleMapsUri) return venue.googleMapsUri;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.name} ${venue.address}`.trim())}`;
}

interface EventMarkerProps {
  event: WeddingEvent;
  lang: Language;
  isSelected: boolean;
  onSelect: () => void;
}

function EventVenueMarker({
  event,
  lang,
  isSelected,
  onSelect,
}: EventMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(isSelected);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    setInfoOpen(isSelected);
  }, [isSelected]);

  if (!event.venue) return null;

  const {venue} = event;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{lat: venue.lat, lng: venue.lng}}
        title={`${event.name[lang]} — ${venue.name}`}
        onClick={() => {
          onSelect();
          setInfoOpen(true);
        }}
        zIndex={isSelected ? 20 : 10}>
        <Pin
          background={isSelected ? '#681d2b' : '#c79b50'}
          borderColor={isSelected ? '#e7c98e' : '#681d2b'}
          glyphColor={isSelected ? '#e7c98e' : '#3c101c'}
          scale={isSelected ? 1.2 : 1}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}>
          <div className="venue-infowindow">
            <p className="venue-infowindow-event">{event.name[lang]}</p>
            <p className="venue-infowindow-name">{venue.name}</p>
            {venue.address && (
              <p className="venue-infowindow-address">{venue.address}</p>
            )}
            <a
              className="venue-infowindow-link"
              href={getDirectionsUrl(venue)}
              target="_blank"
              rel="noopener noreferrer">
              {t.getDirections} ↗
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface CameraControllerProps {
  focusLat: number | null;
  focusLng: number | null;
  focusKey: string;
  pinnedCoords: Array<{lat: number; lng: number}>;
  fitAllSignal: number;
}

function MapCameraController({
  focusLat,
  focusLng,
  focusKey,
  pinnedCoords,
  fitAllSignal,
}: CameraControllerProps) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (focusLat !== null && focusLng !== null) {
      map.panTo({lat: focusLat, lng: focusLng});
      map.setZoom(15);
    }
  }, [map, focusLat, focusLng, focusKey]);

  useEffect(() => {
    if (!map || fitAllSignal === 0 || pinnedCoords.length === 0) return;
    if (pinnedCoords.length === 1) {
      map.panTo(pinnedCoords[0]);
      map.setZoom(15);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    for (const pt of pinnedCoords) {
      bounds.extend(pt);
    }
    map.fitBounds(bounds, 64);
  }, [map, fitAllSignal, pinnedCoords]);

  return null;
}

interface VenueSearchPanelProps {
  lang: Language;
  selectedEvent: WeddingEvent;
  onSelectVenue: (venue: VenueLocation) => void;
  onClearVenue: () => void;
}

function VenueSearchPanel({
  lang,
  selectedEvent,
  onSelectVenue,
  onClearVenue,
}: VenueSearchPanelProps) {
  const t = TRANSLATIONS[lang];
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [fetchError, setFetchError] = useState<string | null>(null);

  const {suggestions, isLoading, error, retry, resetSession} =
    useAutocompleteSuggestions(query, lang, 'BD', true);

  const handleChooseSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      setFetchError(null);

      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: [
            'displayName',
            'formattedAddress',
            'location',
            'googleMapsURI',
            'id',
          ],
        });

        const loc = place.location;
        if (!loc) {
          setFetchError(t.searchError);
          return;
        }

        const lat: number =
          typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
        const lng: number =
          typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
        const name =
          place.displayName || suggestion.placePrediction.text?.text || '';

        onSelectVenue({
          name,
          address: place.formattedAddress || '',
          lat,
          lng,
          placeId: place.id || undefined,
          googleMapsUri: place.googleMapsURI || undefined,
        });

        setQuery('');
        resetSession();
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setFetchError(t.searchError);
        console.error('Place detail fetch halted:', err);
      }
    },
    [placesLib, onSelectVenue, resetSession, t.searchError],
  );

  return (
    <div className="venue-search-panel">
      <p className="venue-search-helper">{t.searchHelper}</p>

      <div className="venue-search-input-wrap">
        <Search className="venue-search-icon" size={16} aria-hidden="true" />
        <input
          type="text"
          className="venue-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
        />
      </div>

      {isLoading && <p className="venue-search-status">…</p>}

      {(error || fetchError) && (
        <div className="venue-search-error" role="alert">
          <span>{fetchError || t.searchError}</span>
          {error && (
            <button type="button" onClick={retry} className="venue-inline-btn">
              {t.retry}
            </button>
          )}
        </div>
      )}

      {suggestions.length > 0 && (
        <ul className="venue-suggestions" role="listbox">
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  className="venue-suggestion-item"
                  onClick={() => {
                    void handleChooseSuggestion(suggestion);
                  }}>
                  <MapPin size={14} aria-hidden="true" />
                  <span>{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selectedEvent.venue && (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            className="venue-inline-btn venue-inline-btn-muted"
            onClick={onClearVenue}>
            <Trash2 size={13} aria-hidden="true" />
            <span>{t.clearVenue}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function VenueMapSection({
  lang,
  events,
  selectedEventId,
  onSelectEvent,
  onAssignVenue,
  hasApiKey,
}: VenueMapSectionProps) {
  const t = TRANSLATIONS[lang];
  const [searchOpen, setSearchOpen] = useState(false);
  const [fitAllSignal, setFitAllSignal] = useState(0);

  const selectedEvent =
    events.find((e) => e.id === selectedEventId) ?? events[0];

  const pinnedEvents = useMemo(
    () => events.filter((e): e is WeddingEvent & {venue: VenueLocation} => Boolean(e.venue)),
    [events],
  );

  const pinnedCoords = useMemo(
    () => pinnedEvents.map((e) => ({lat: e.venue.lat, lng: e.venue.lng})),
    [pinnedEvents],
  );

  const focusVenue = selectedEvent?.venue ?? null;
  const focusKey = `${selectedEvent?.id ?? ''}-${focusVenue?.lat ?? 'none'}-${focusVenue?.lng ?? 'none'}`;

  return (
    <section
      id="venue-map-section"
      className="venue-section section section-dark reveal is-visible"
      aria-labelledby="venue-heading">
      <p className="section-kicker">{t.venueKicker}</p>
      <h2 id="venue-heading">{t.venueTitle}</h2>

      <div className="venue-tabs" role="tablist" aria-label={t.venueTitle}>
        {events.map((event) => {
          const isSelected = event.id === selectedEvent?.id;
          return (
            <button
              key={event.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`venue-tab ${isSelected ? 'is-active' : ''}`}
              onClick={() => onSelectEvent(event.id)}>
              <span>{event.name[lang]}</span>
              {event.venue && (
                <span className="venue-tab-pin" aria-label={t.venueAssigned}>
                  ●
                </span>
              )}
            </button>
          );
        })}
        {pinnedEvents.length > 1 && (
          <button
            type="button"
            className="venue-tab venue-tab-all"
            onClick={() => setFitAllSignal((n) => n + 1)}>
            {t.showAllVenues}
          </button>
        )}
      </div>

      <div className="venue-card">
        <div className="venue-card-summary">
          <div className="venue-card-icon" aria-hidden="true">
            <MapPin size={18} />
          </div>
          <div className="venue-card-text">
            <p className="venue-card-event">{selectedEvent?.name[lang]}</p>
            {focusVenue ? (
              <>
                <h3 className="venue-card-name">{focusVenue.name}</h3>
                {focusVenue.address && (
                  <p className="venue-card-address">{focusVenue.address}</p>
                )}
              </>
            ) : (
              <>
                <h3 className="venue-card-name venue-card-tba">
                  {t.venuePending}
                </h3>
                <p className="venue-card-address">{t.venuePendingHint}</p>
              </>
            )}
          </div>
        </div>

        {focusVenue && (
          <div className="venue-actions">
            <a
              className="venue-action-primary"
              href={getDirectionsUrl(focusVenue)}
              target="_blank"
              rel="noopener noreferrer">
              <Navigation size={15} aria-hidden="true" />
              <span>{t.getDirections}</span>
            </a>
            <a
              className="venue-action-secondary"
              href={getMapsSearchUrl(focusVenue)}
              target="_blank"
              rel="noopener noreferrer">
              <ExternalLink size={15} aria-hidden="true" />
              <span>{t.openInMaps}</span>
            </a>
          </div>
        )}

        <div className="venue-map-frame">
          {hasApiKey ? (
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={DEFAULT_MAP_CENTER}
              defaultZoom={11}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{width: '100%', height: '100%'}}>
              <MapCameraController
                focusLat={focusVenue?.lat ?? null}
                focusLng={focusVenue?.lng ?? null}
                focusKey={focusKey}
                pinnedCoords={pinnedCoords}
                fitAllSignal={fitAllSignal}
              />
              {pinnedEvents.map((event) => (
                <EventVenueMarker
                  key={event.id}
                  event={event}
                  lang={lang}
                  isSelected={event.id === selectedEvent?.id}
                  onSelect={() => onSelectEvent(event.id)}
                />
              ))}
            </GoogleMap>
          ) : (
            <div className="venue-map-fallback">
              <MapPin size={26} aria-hidden="true" />
              <p>{t.missingKey}</p>
            </div>
          )}
        </div>

        {hasApiKey && selectedEvent && (
          <div className="venue-search-bar">
            <button
              type="button"
              className="venue-search-toggle"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((open) => !open)}>
              <Search size={14} aria-hidden="true" />
              <span>
                {searchOpen ? t.searchToggleClose : t.searchToggleOpen}
              </span>
            </button>

            {searchOpen && (
              <VenueSearchPanel
                lang={lang}
                selectedEvent={selectedEvent}
                onSelectVenue={(venue) => onAssignVenue(selectedEvent.id, venue)}
                onClearVenue={() => onAssignVenue(selectedEvent.id, undefined)}
              />
            )}
          </div>
        )}

        <p className="venue-privacy-note">{t.mapPrivacyNote}</p>
      </div>
    </section>
  );
}
