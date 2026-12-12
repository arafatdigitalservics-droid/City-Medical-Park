import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';

interface ResolvedPlace {
  name: string;
  address: string;
  location: { lat: number; lng: number };
  mapsUri?: string;
}

interface ClinicMapCanvasProps {
  clinicName: string;
  verifiedAddress: string;
  googleMapsUrl: string;
}

const DOHA_AL_THUMAMA_VIEWPORT_CENTER = { lat: 25.236, lng: 51.558 };

const ClinicMapCanvas: React.FC<ClinicMapCanvasProps> = ({
  clinicName,
  verifiedAddress,
  googleMapsUrl,
}) => {
  const placesLib = useMapsLibrary('places');
  const loadingStatus = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [placeLookupDone, setPlaceLookupDone] = useState(false);

  const lastQueryKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    const queryKey = `${clinicName}::${verifiedAddress}`;
    if (lastQueryKeyRef.current === queryKey) return;
    lastQueryKeyRef.current = queryKey;

    let cancelled = false;

    const lookupClinicPlace = async () => {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: `${clinicName} Al Thumama Doha Qatar`,
          fields: ['displayName', 'location', 'formattedAddress', 'googleMapsURI'],
          language: 'en',
          region: 'qa',
          maxResultCount: 1,
        });

        if (cancelled) return;
        const first = places?.[0];
        if (first?.location) {
          setResolvedPlace({
            name: first.displayName || clinicName,
            address: first.formattedAddress || verifiedAddress,
            location: {
              lat: first.location.lat(),
              lng: first.location.lng(),
            },
            mapsUri: first.googleMapsURI || googleMapsUrl,
          });
        }
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('429') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } finally {
        if (!cancelled) {
          setPlaceLookupDone(true);
        }
      }
    };

    void lookupClinicPlace();

    return () => {
      cancelled = true;
    };
  }, [placesLib, clinicName, verifiedAddress, googleMapsUrl]);

  const handleCloseInfo = useCallback(() => setInfoOpen(false), []);

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="h-[400px] md:h-[440px] w-full bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-sky-700 mb-3" />
        <h3 className="font-display text-lg font-semibold text-slate-900 mb-1">{clinicName}</h3>
        <p className="text-sm text-slate-600 max-w-md mb-5">{verifiedAddress}</p>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-700 text-white text-sm font-medium rounded-lg hover:bg-sky-800 transition-colors"
        >
          <Navigation className="w-4 h-4" />
          Open in Google Maps
        </a>
      </div>
    );
  }

  const mapCenter = resolvedPlace?.location || DOHA_AL_THUMAMA_VIEWPORT_CENTER;
  const mapZoom = resolvedPlace ? 16 : 13;

  return (
    <div className="relative h-[400px] md:h-[440px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      <GoogleMap
        center={mapCenter}
        zoom={mapZoom}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        {resolvedPlace && (
          <>
            <AdvancedMarker
              ref={markerRef}
              position={resolvedPlace.location}
              title={resolvedPlace.name}
              onClick={() => setInfoOpen(true)}
            >
              <Pin background="#0369a1" borderColor="#0c4a6e" glyphColor="#ffffff" />
            </AdvancedMarker>
            {infoOpen && marker && (
              <InfoWindow anchor={marker} onCloseClick={handleCloseInfo}>
                <div className="p-1 max-w-[230px]">
                  <p className="font-display font-semibold text-sm text-slate-900">
                    {resolvedPlace.name}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {resolvedPlace.address}
                  </p>
                  <a
                    href={resolvedPlace.mapsUri || googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 mt-2"
                  >
                    Directions on Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </InfoWindow>
            )}
          </>
        )}
      </GoogleMap>

      {placeLookupDone && !resolvedPlace && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm bg-white/95 backdrop-blur border border-slate-200 rounded-lg p-4 shadow-sm">
          <p className="font-display text-sm font-semibold text-slate-900">{clinicName}</p>
          <p className="text-xs text-slate-600 mt-1">{verifiedAddress}</p>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 mt-2"
          >
            <Navigation className="w-3.5 h-3.5" />
            Open Verified Google Maps Pin
          </a>
        </div>
      )}
    </div>
  );
};

export const ClinicLocationMap: React.FC<ClinicMapCanvasProps> = (props) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div className="h-[400px] md:h-[440px] w-full bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-sky-700 mb-3" />
        <h3 className="font-display text-lg font-semibold text-slate-900 mb-1">{props.clinicName}</h3>
        <p className="text-sm text-slate-600 max-w-md mb-5">{props.verifiedAddress}</p>
        <a
          href={props.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-700 text-white text-sm font-medium rounded-lg hover:bg-sky-800 transition-colors"
        >
          <Navigation className="w-4 h-4" />
          Open in Google Maps
        </a>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language="en"
      region="QA"
      libraries={['marker', 'places']}
    >
      <ClinicMapCanvas {...props} />
    </APIProvider>
  );
};
