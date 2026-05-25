import { ref, computed, onMounted } from 'vue';
import { useSpeedCameraService } from '../services/useSpeedCameraService';
import type { SpeedCameraResponse } from '../services/useSpeedCameraService';

export function useSpeedCamera() {
    const GOOGLE_MAPS_API_KEY = useRuntimeConfig().public.googleMapsKey;
    const { getByBoundingBox } = useSpeedCameraService();

    // ── Waypoints ──────────────────────────────────────────────────────────
    const waypoints = ref([
        { id: 1, value: '', placeholder: 'Choose starting point...', lat: null as number | null, lng: null as number | null },
        { id: 2, value: '', placeholder: 'Choose destination...', lat: null as number | null, lng: null as number | null },
    ]);

    let nextId = 3;

    function addDestination() {
        waypoints.value.splice(waypoints.value.length - 1, 0, {
            id: nextId++,
            value: '',
            placeholder: 'Add stop...',
            lat: null,
            lng: null,
        });
    }

    function removeWaypoint(id: number) {
        if (waypoints.value.length <= 2) return;
        waypoints.value = waypoints.value.filter(w => w.id !== id);
        initializedInputs.delete(id);
        removeWaypointPin(id);
        if (mapClickTarget.value === id) mapClickTarget.value = null;
        if (routeDrawn.value) calculateRoute();
    }

    const canCalculateRoute = computed(() => {
        const first = waypoints.value[0];
        const last = waypoints.value[waypoints.value.length - 1];
        return first.lat !== null && last.lat !== null;
    });

    // ── Map click mode ─────────────────────────────────────────────────────
    // null = normal mode, waypointId = waiting for user to click map for that waypoint
    const mapClickTarget = ref<number | null>(null);

    function toggleMapClickTarget(waypointId: number) {
        if (mapClickTarget.value === waypointId) {
            mapClickTarget.value = null;
            if (map) map.setOptions({ draggableCursor: '' });
        } else {
            mapClickTarget.value = waypointId;
            if (map) map.setOptions({ draggableCursor: 'crosshair' });
        }
    }

    function cancelMapClick() {
        mapClickTarget.value = null;
        if (map) map.setOptions({ draggableCursor: '' });
    }

    // ── Google Maps state ──────────────────────────────────────────────────
    const mapContainer = ref<HTMLElement | null>(null);
    let map: google.maps.Map | null = null;
    let markers: google.maps.Marker[] = [];
    let markerClusterer: any = null;
    let directionsService: google.maps.DirectionsService | null = null;
    let directionsRenderer: google.maps.DirectionsRenderer | null = null;
    let geocoder: google.maps.Geocoder | null = null;
    // Per-waypoint pin markers (shown before route is drawn)
    const waypointPins = new Map<number, google.maps.Marker>();
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const MIN_ZOOM_FOR_FETCH = 5;
    const isLoadingCameras = ref(false);
    const cameraCount = ref(0);
    const currentZoom = ref(5);
    const isReverseGeocoding = ref(false);

    // ── Route state ────────────────────────────────────────────────────────
    const isCalculatingRoute = ref(false);
    const routeError = ref<string | null>(null);
    const routeDistance = ref<string | null>(null);
    const routeDuration = ref<string | null>(null);
    const routeDrawn = ref(false);
    const camerasOnRoute = ref(0);

    // ── Loaders ────────────────────────────────────────────────────────────
    function loadGoogleMaps(): Promise<void> {
        return new Promise((resolve, reject) => {
            if ((window as any).google?.maps) { resolve(); return; }
            const script = document.createElement('script');
            script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry`;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Google Maps'));
            document.head.appendChild(script);
        });
    }

    function loadMarkerClusterer(): Promise<void> {
        return new Promise((resolve, reject) => {
            if ((window as any).markerClusterer) { resolve(); return; }
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/@googlemaps/markerclusterer/dist/index.min.js';
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load MarkerClusterer'));
            document.head.appendChild(script);
        });
    }

    // ── Waypoint pin markers ───────────────────────────────────────────────
    function waypointPinIcon(index: number) {
        const isFirst = index === 0;
        const isLast = index === waypoints.value.length - 1;
        const color = isFirst ? '#2563eb' : isLast ? '#ef4444' : '#f59e0b';
        const letter = isFirst ? 'A' : isLast ? 'B' : String.fromCharCode(66 + index - 1);

        return {
            url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
                    <path d="M16 0C7.163 0 0 7.163 0 16c0 12 16 26 16 26S32 28 32 16C32 7.163 24.837 0 16 0z" fill="${color}"/>
                    <circle cx="16" cy="16" r="9" fill="white" opacity="0.95"/>
                    <text x="16" y="21" text-anchor="middle" font-size="11" font-weight="bold" font-family="sans-serif" fill="${color}">${letter}</text>
                </svg>
            `)}`,
            scaledSize: new google.maps.Size(32, 42),
            anchor: new google.maps.Point(16, 42),
        };
    }

    function placeWaypointPin(waypoint: any) {
        if (!map || waypoint.lat === null) return;
        const idx = waypoints.value.findIndex(w => w.id === waypoint.id);

        // Remove old pin for this waypoint
        const old = waypointPins.get(waypoint.id);
        if (old) old.setMap(null);

        const marker = new google.maps.Marker({
            position: { lat: waypoint.lat, lng: waypoint.lng },
            map: routeDrawn.value ? null : map, // hide when route is drawn (renderer shows them)
            icon: waypointPinIcon(idx),
            title: waypoint.value || `Point ${idx + 1}`,
            zIndex: 100 + idx,
        });

        waypointPins.set(waypoint.id, marker);
    }

    function removeWaypointPin(waypointId: number) {
        const pin = waypointPins.get(waypointId);
        if (pin) { pin.setMap(null); waypointPins.delete(waypointId); }
    }

    function showWaypointPins() {
        waypointPins.forEach((pin, id) => {
            const wp = waypoints.value.find(w => w.id === id);
            if (wp && wp.lat !== null && map) {
                const idx = waypoints.value.findIndex(w => w.id === id);
                pin.setIcon(waypointPinIcon(idx));
                pin.setMap(map);
            }
        });
    }

    function hideWaypointPins() {
        waypointPins.forEach(pin => pin.setMap(null));
    }

    // ── Autocomplete ───────────────────────────────────────────────────────
    const initializedInputs = new Set<number>();

    function initAutocomplete(inputEl: HTMLInputElement, waypoint: any) {
        if (!inputEl || initializedInputs.has(waypoint.id)) return;
        if (!(window as any).google?.maps?.places) return;

        initializedInputs.add(waypoint.id);

        const autocomplete = new google.maps.places.Autocomplete(inputEl, {
            fields: ['formatted_address', 'geometry', 'name'],
        });

        autocomplete.addListener('place_changed', () => {
            const place = autocomplete.getPlace();
            if (place?.geometry?.location) {
                waypoint.value = place.formatted_address || place.name;
                waypoint.lat = place.geometry.location.lat();
                waypoint.lng = place.geometry.location.lng();
                routeError.value = null;

                placeWaypointPin(waypoint);

                const first = waypoints.value[0];
                const last = waypoints.value[waypoints.value.length - 1];
                if (first.lat !== null && last.lat !== null) {
                    calculateRoute();
                } else {
                    map?.setCenter({ lat: waypoint.lat, lng: waypoint.lng });
                    map?.setZoom(12);
                }
            }
        });
    }

    // ── Reverse geocoding (for map click) ─────────────────────────────────
    async function reverseGeocode(lat: number, lng: number): Promise<string> {
        if (!geocoder) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        return new Promise(resolve => {
            geocoder!.geocode({ location: { lat, lng } }, (results, status) => {
                if (status === 'OK' && results?.[0]) {
                    resolve(results[0].formatted_address);
                } else {
                    resolve(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
                }
            });
        });
    }

    // ── Map click handler ──────────────────────────────────────────────────
    async function handleMapClick(event: google.maps.MapMouseEvent) {
        if (mapClickTarget.value === null || !event.latLng) return;

        const lat = event.latLng.lat();
        const lng = event.latLng.lng();

        isReverseGeocoding.value = true;
        const address = await reverseGeocode(lat, lng);
        isReverseGeocoding.value = false;

        const waypoint = waypoints.value.find(w => w.id === mapClickTarget.value);
        if (!waypoint) { cancelMapClick(); return; }

        waypoint.lat = lat;
        waypoint.lng = lng;
        waypoint.value = address;
        routeError.value = null;

        placeWaypointPin(waypoint);

        // Advance to next unfilled waypoint automatically
        const currentIndex = waypoints.value.findIndex(w => w.id === mapClickTarget.value);
        const nextUnfilled = waypoints.value.slice(currentIndex + 1).find(w => w.lat === null);

        if (nextUnfilled) {
            mapClickTarget.value = nextUnfilled.id;
            // cursor stays crosshair
        } else {
            cancelMapClick();
        }

        // Auto-calculate if both endpoints are ready
        const first = waypoints.value[0];
        const last = waypoints.value[waypoints.value.length - 1];
        if (first.lat !== null && last.lat !== null) {
            calculateRoute();
        }
    }

    // ── Camera markers ─────────────────────────────────────────────────────
    function clearMarkers() {
        markerClusterer?.clearMarkers();
        markers.forEach(m => m.setMap(null));
        markers = [];
    }

    async function fetchCamerasInBounds(bounds: google.maps.LatLngBounds) {
        const sw = bounds.getSouthWest();
        const ne = bounds.getNorthEast();
        isLoadingCameras.value = true;
        try {
            const cameras = await getByBoundingBox({
                minLat: sw.lat(), minLng: sw.lng(),
                maxLat: ne.lat(), maxLng: ne.lng(),
            });
            clearMarkers();
            cameras.forEach((cam: SpeedCameraResponse) => {
                const marker = new google.maps.Marker({
                    position: { lat: cam.latitude, lng: cam.longitude },
                    icon: {
                        path: google.maps.SymbolPath.CIRCLE,
                        scale: 6,
                        fillColor: '#ef4444',
                        fillOpacity: 0.9,
                        strokeColor: '#ffffff',
                        strokeWeight: 2,
                    },
                    title: cam.operator || 'Speed Camera',
                });
                const infoWindow = new google.maps.InfoWindow({
                    content: `
                        <div style="font-family:sans-serif;font-size:13px;padding:4px;min-width:160px">
                            <strong style="color:#002b4d">${cam.operator || 'Speed Camera'}</strong><br/>
                            <span style="color:#666">Lat: ${cam.latitude.toFixed(5)}</span><br/>
                            <span style="color:#666">Lng: ${cam.longitude.toFixed(5)}</span>
                            ${cam.direction != null ? `<br/><span style="color:#666">Direction: ${cam.direction}°</span>` : ''}
                            ${cam.tags ? `<br/><span style="color:#999">${cam.tags}</span>` : ''}
                        </div>`,
                });
                marker.addListener('click', () => infoWindow.open(map!, marker));
                markers.push(marker);
            });
            markerClusterer?.addMarkers(markers);
            cameraCount.value = cameras.length;
        } catch (err) {
            console.error('Failed to fetch cameras:', err);
        } finally {
            isLoadingCameras.value = false;
        }
    }

    async function fetchCameras() {
        if (!map) return;
        currentZoom.value = map.getZoom()!;
        if (currentZoom.value < MIN_ZOOM_FOR_FETCH) { clearMarkers(); cameraCount.value = 0; return; }
        const bounds = map.getBounds();
        if (!bounds) return;
        await fetchCamerasInBounds(bounds);
    }

    function debouncedFetch() {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchCameras, 300);
    }

    // ── Route calculation ──────────────────────────────────────────────────
    async function calculateRoute() {
        if (!map || !directionsService || !directionsRenderer) return;
        const first = waypoints.value[0];
        const last = waypoints.value[waypoints.value.length - 1];
        if (first.lat === null || last.lat === null) {
            routeError.value = 'Please set both a starting point and a destination.';
            return;
        }

        isCalculatingRoute.value = true;
        routeError.value = null;
        routeDistance.value = null;
        routeDuration.value = null;

        const stops = waypoints.value
            .slice(1, -1)
            .filter(w => w.lat !== null && w.lng !== null)
            .map(w => ({ location: new google.maps.LatLng(w.lat!, w.lng!), stopover: true }));

        const request: google.maps.DirectionsRequest = {
            origin: { lat: first.lat!, lng: first.lng! },
            destination: { lat: last.lat!, lng: last.lng! },
            waypoints: stops,
            travelMode: google.maps.TravelMode.DRIVING,
            optimizeWaypoints: false,
        };

        directionsService.route(request, async (result, status) => {
            isCalculatingRoute.value = false;
            if (status !== google.maps.DirectionsStatus.OK || !result) {
                routeError.value = 'Could not calculate route. Please check your waypoints.';
                return;
            }

            directionsRenderer!.setDirections(result);
            routeDrawn.value = true;
            hideWaypointPins(); // directions renderer shows its own A/B markers

            const legs = result.routes[0].legs;
            const totalMeters = legs.reduce((sum, l) => sum + (l.distance?.value ?? 0), 0);
            const totalSeconds = legs.reduce((sum, l) => sum + (l.duration?.value ?? 0), 0);
            routeDistance.value = totalMeters >= 1000
                ? `${(totalMeters / 1609.34).toFixed(1)} mi`
                : `${totalMeters} m`;
            const h = Math.floor(totalSeconds / 3600);
            const m = Math.floor((totalSeconds % 3600) / 60);
            routeDuration.value = h > 0 ? `${h}h ${m}m` : `${m} min`;

            const bounds = new google.maps.LatLngBounds();
            result.routes[0].overview_path.forEach(p => bounds.extend(p));
            map!.fitBounds(bounds, { top: 60, right: 40, bottom: 60, left: 40 });

            await fetchCamerasInBounds(bounds);
            camerasOnRoute.value = cameraCount.value;
        });
    }

    function clearRoute() {
        directionsRenderer?.setDirections({ routes: [] } as any);
        routeDrawn.value = false;
        routeDistance.value = null;
        routeDuration.value = null;
        routeError.value = null;
        camerasOnRoute.value = 0;
        cancelMapClick();

        // Remove all waypoint pins
        waypointPins.forEach(pin => pin.setMap(null));
        waypointPins.clear();

        waypoints.value = [
            { id: 1, value: '', placeholder: 'Choose starting point...', lat: null, lng: null },
            { id: 2, value: '', placeholder: 'Choose destination...', lat: null, lng: null },
        ];
        nextId = 3;
        initializedInputs.clear();
        fetchCameras();
    }

    // Clear just one waypoint's coordinates (so user can re-select it)
    function clearWaypointCoords(waypointId: number) {
        const wp = waypoints.value.find(w => w.id === waypointId);
        if (!wp) return;
        wp.lat = null;
        wp.lng = null;
        wp.value = '';
        removeWaypointPin(waypointId);
        if (routeDrawn.value) {
            directionsRenderer?.setDirections({ routes: [] } as any);
            routeDrawn.value = false;
            showWaypointPins();
        }
    }

    // ── Map init ───────────────────────────────────────────────────────────
    function initMap() {
        onMounted(async () => {
            try {
                await loadGoogleMaps();
                await loadMarkerClusterer();

                map = new google.maps.Map(mapContainer.value!, {
                    center: { lat: 39.8283, lng: -98.5795 },
                    zoom: 8,
                    mapTypeId: 'roadmap',
                    maxZoom: 16,
                    minZoom: 5,
                    streetViewControl: false,
                    mapTypeControl: false,
                    fullscreenControl: false,
                });

                geocoder = new google.maps.Geocoder();

                directionsService = new google.maps.DirectionsService();
                directionsRenderer = new google.maps.DirectionsRenderer({
                    map,
                    suppressMarkers: false,
                    polylineOptions: {
                        strokeColor: '#2563eb',
                        strokeWeight: 5,
                        strokeOpacity: 0.85,
                    },
                });

                const { MarkerClusterer } = (window as any).markerClusterer;
                markerClusterer = new MarkerClusterer({
                    map, markers: [],
                    renderer: {
                        render({ count, position }: { count: number; position: google.maps.LatLng }) {
                            const color = count > 100 ? '#dc2626' : count > 20 ? '#f59e0b' : '#3b82f6';
                            const size = count > 100 ? 50 : count > 20 ? 40 : 30;
                            return new google.maps.Marker({
                                position,
                                icon: {
                                    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                                        <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
                                            <circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="${color}" opacity="0.9"/>
                                            <circle cx="${size/2}" cy="${size/2}" r="${size/2-4}" fill="${color}" opacity="0.6"/>
                                            <text x="${size/2}" y="${size/2}" text-anchor="middle" dominant-baseline="central" fill="white" font-size="12" font-weight="bold" font-family="sans-serif">${count}</text>
                                        </svg>`)}`,
                                    scaledSize: new google.maps.Size(size, size),
                                    anchor: new google.maps.Point(size / 2, size / 2),
                                },
                                label: '',
                                zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count,
                            });
                        },
                    },
                });

                // Map click → set waypoint
                map.addListener('click', handleMapClick);

                map.addListener('idle', debouncedFetch);
            } catch (e) {
                console.error('Failed to load Google Maps:', e);
            }
        });
    }

    return {
        waypoints,
        addDestination,
        removeWaypoint,
        clearWaypointCoords,
        mapContainer,
        isLoadingCameras,
        cameraCount,
        currentZoom,
        MIN_ZOOM_FOR_FETCH,
        initAutocomplete,
        initMap,
        // Map click mode
        mapClickTarget,
        toggleMapClickTarget,
        cancelMapClick,
        isReverseGeocoding,
        // Route
        canCalculateRoute,
        isCalculatingRoute,
        routeError,
        routeDistance,
        routeDuration,
        routeDrawn,
        camerasOnRoute,
        calculateRoute,
        clearRoute,
    };
}
