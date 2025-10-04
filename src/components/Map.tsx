'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Wrapper, Status } from '@googlemaps/react-wrapper';
import { Route, Coordinates, MapComponentProps, TrafficData } from '@/types';

interface MapProps {
  routes: Route[];
  apiKey: string;
  onMapClick?: (coordinates: Coordinates) => void;
  onMarkerClick?: (route: Route) => void;
  selectedRoute?: Route | null;
  trafficData?: TrafficData[];
  showTraffic?: boolean;
  height?: string;
}

const Map: React.FC<MapProps> = ({
  routes,
  apiKey,
  onMapClick,
  onMarkerClick,
  selectedRoute,
  trafficData = [],
  showTraffic = false,
  height = '400px'
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [markers, setMarkers] = useState<any[]>([]);
  const [polylines, setPolylines] = useState<any[]>([]);
  const [trafficLayer, setTrafficLayer] = useState<any>(null);

  // Initialize map
  const initMap = useCallback(() => {
    if (!ref.current || !window.google) return;

    const mapOptions = {
      center: { lat: 20.5937, lng: 78.9629 }, // Center of India
      zoom: 5,
      mapTypeId: 'roadmap',
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: true,
      scaleControl: true,
      streetViewControl: true,
      rotateControl: true,
      fullscreenControl: true,
    };

    const newMap = new (window as any).google.maps.Map(ref.current, mapOptions);
    setMap(newMap);

    // Add click listener
    if (onMapClick) {
      newMap.addListener('click', (event: any) => {
        if (event.latLng) {
          onMapClick({
            lat: event.latLng.lat(),
            lng: event.latLng.lng(),
          });
        }
      });
    }

    // Add traffic layer if enabled
    if (showTraffic) {
      const newTrafficLayer = new (window as any).google.maps.TrafficLayer();
      newTrafficLayer.setMap(newMap);
      setTrafficLayer(newTrafficLayer);
    }

    return newMap;
  }, [onMapClick, showTraffic]);

  // Clear existing markers and polylines
  const clearMapElements = useCallback(() => {
    markers.forEach(marker => marker.setMap(null));
    polylines.forEach(polyline => polyline.setMap(null));
    setMarkers([]);
    setPolylines([]);
  }, [markers, polylines]);

  // Decode polyline
  const decodePolyline = (encoded: string): Coordinates[] => {
    if (!window.google || !(window as any).google.maps.geometry) return [];

    const path = (window as any).google.maps.geometry.encoding.decodePath(encoded);
    return path.map((point: any) => ({ lat: point.lat(), lng: point.lng() }));
  };

  // Add route to map
  const addRouteToMap = useCallback((route: Route) => {
    if (!map || !window.google) return;

    // Decode polyline
    const path = decodePolyline(route.polyline);

    if (path.length === 0) return;

    // Create polyline
    const polyline = new (window as any).google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: selectedRoute?._id === route._id ? '#2563eb' : '#10b981',
      strokeOpacity: 0.8,
      strokeWeight: selectedRoute?._id === route._id ? 6 : 4,
      icons: showTraffic ? [{
        icon: {
          path: 'FORWARD_CLOSED_ARROW',
          scale: 2,
          strokeColor: '#10b981',
          strokeOpacity: 0.8,
        },
        offset: '100%',
        repeat: '20px',
      }] : undefined,
    });

    polyline.setMap(map);
    setPolylines(prev => [...prev, polyline]);

    // Add origin marker
    const originMarker = new (window as any).google.maps.Marker({
      position: route.origin.coordinates,
      map,
      title: `Origin: ${route.origin.address}`,
      label: 'A',
      icon: {
        url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="10" fill="#10b981" stroke="white" stroke-width="2"/>
            <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">A</text>
          </svg>
        `),
        scaledSize: new (window as any).google.maps.Size(32, 32),
      },
    });

    // Add destination marker
    const destinationMarker = new (window as any).google.maps.Marker({
      position: route.destination.coordinates,
      map,
      title: `Destination: ${route.destination.address}`,
      label: 'B',
      icon: {
        url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="10" fill="#ef4444" stroke="white" stroke-width="2"/>
            <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">B</text>
          </svg>
        `),
        scaledSize: new (window as any).google.maps.Size(32, 32),
      },
    });

    // Add waypoint markers
    route.waypoints.forEach((waypoint, index) => {
      const waypointMarker = new (window as any).google.maps.Marker({
        position: waypoint.coordinates,
        map,
        title: `Waypoint ${index + 1}: ${waypoint.address}`,
        label: `${index + 1}`,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="8" fill="#f59e0b" stroke="white" stroke-width="2"/>
              <text x="12" y="16" text-anchor="middle" fill="white" font-size="10" font-weight="bold">${index + 1}</text>
            </svg>
          `),
          scaledSize: new (window as any).google.maps.Size(24, 24),
        },
      });

      setMarkers(prev => [...prev, originMarker, destinationMarker, waypointMarker]);
    });

    setMarkers(prev => [...prev, originMarker, destinationMarker]);

    // Fit map to show entire route
    const bounds = new (window as any).google.maps.LatLngBounds();
    path.forEach(point => bounds.extend(point));
    map.fitBounds(bounds);

  }, [map, selectedRoute, showTraffic]);

  // Update routes on map
  useEffect(() => {
    if (!map) return;

    clearMapElements();

    routes.forEach(route => {
      addRouteToMap(route);
    });
  }, [routes, map, clearMapElements, addRouteToMap]);

  // Update traffic layer
  useEffect(() => {
    if (!map) return;

    if (showTraffic && !trafficLayer) {
      const newTrafficLayer = new (window as any).google.maps.TrafficLayer();
      newTrafficLayer.setMap(map);
      setTrafficLayer(newTrafficLayer);
    } else if (!showTraffic && trafficLayer) {
      trafficLayer.setMap(null);
      setTrafficLayer(null);
    }
  }, [showTraffic, map, trafficLayer]);

  // Initialize map when Google Maps is loaded
  useEffect(() => {
    if (window.google && !map) {
      initMap();
    }
  }, [initMap, map]);

  const render = (status: Status) => {
    switch (status) {
      case Status.LOADING:
        return <div className="flex items-center justify-center h-full bg-gray-100">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading map...</p>
          </div>
        </div>;
      case Status.FAILURE:
        return <div className="flex items-center justify-center h-full bg-gray-100">
          <div className="text-center text-red-600">
            <p className="text-lg font-semibold mb-2">Failed to load map</p>
            <p>Please check your internet connection and try again.</p>
          </div>
        </div>;
      case Status.SUCCESS:
        return <div ref={ref} className="w-full h-full" style={{ height }} />;
    }
  };

  return (
    <div className="w-full h-full">
      <Wrapper apiKey={apiKey} render={render} libraries={['geometry', 'places']}>
        {/* Map will be rendered here */}
      </Wrapper>
    </div>
  );
};

export default Map;