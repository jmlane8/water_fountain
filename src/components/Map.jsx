import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import osmtogeojson from 'osmtogeojson';

export default function Map({ setLoading, setLegendVisible }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [userLocation, setUserLocation] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map and geolocation
  useEffect(() => {
    if (userLocation) return;

    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.longitude, position.coords.latitude]);
        },
        (error) => {
          console.error("Error getting location:", error);
          // Default to US center if denied
          setUserLocation([-98.5795, 39.8283]);
        }
      );
    } else {
      setUserLocation([-98.5795, 39.8283]);
    }
  }, [userLocation, setLoading]);

  useEffect(() => {
    if (!userLocation || map.current) return;

    setLoading(false);
    setLegendVisible(true);

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: userLocation,
      zoom: 13,
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.current.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true
      })
    );

    map.current.on('load', () => {
      setMapLoaded(true);
      
      // Add empty sources
      map.current.addSource('hiking-trails', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      map.current.addSource('water-fountains', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      // Add layers
      map.current.addLayer({
        id: 'hiking-trails-layer',
        type: 'line',
        source: 'hiking-trails',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#10b981', // green
          'line-width': 3,
          'line-opacity': 0.8
        }
      });

      map.current.addLayer({
        id: 'water-fountains-layer',
        type: 'circle',
        source: 'water-fountains',
        paint: {
          'circle-radius': 6,
          'circle-color': '#3b82f6', // blue
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff'
        }
      });

      fetchOverpassData();
    });

    map.current.on('moveend', () => {
      if (map.current.getZoom() >= 12) {
        fetchOverpassData();
      }
    });

  }, [userLocation, setLoading, setLegendVisible]);

  const fetchOverpassData = async () => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    
    setLoading(true);
    const bounds = map.current.getBounds();
    const s = bounds.getSouth();
    const w = bounds.getWest();
    const n = bounds.getNorth();
    const e = bounds.getEast();

    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="drinking_water"](${s},${w},${n},${e});
        way["route"="hiking"](${s},${w},${n},${e});
        way["highway"="path"](${s},${w},${n},${e});
      );
      out body;
      >;
      out skel qt;
    `;

    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: query
      });
      const data = await response.json();
      const geojson = osmtogeojson(data);

      const waterFeatures = geojson.features.filter(f => 
        f.properties && f.properties.amenity === 'drinking_water'
      );
      
      const trailFeatures = geojson.features.filter(f => 
        f.properties && (f.properties.route === 'hiking' || f.properties.highway === 'path')
      );

      const waterSource = map.current.getSource('water-fountains');
      if (waterSource) {
        waterSource.setData({
          type: 'FeatureCollection',
          features: waterFeatures
        });
      }

      const trailSource = map.current.getSource('hiking-trails');
      if (trailSource) {
        trailSource.setData({
          type: 'FeatureCollection',
          features: trailFeatures
        });
      }

    } catch (error) {
      console.error("Error fetching Overpass data:", error);
    } finally {
      setLoading(false);
    }
  };

  return <div ref={mapContainer} className="map-container" />;
}
