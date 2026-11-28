"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const makeDot = (isSelected) =>
  L.divIcon({
    className: isSelected ? "rail-marker rail-marker-selected" : "rail-marker",
    iconSize: isSelected ? [14, 14] : [8, 8],
    iconAnchor: isSelected ? [7, 7] : [4, 4],
  });

export default function LeafletMap({ center, markers, onSelect, selected }) {
  return (
    <MapContainer
      center={center}
      zoom={8}
      scrollWheelZoom={false}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url={`https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${process.env.NEXT_PUBLIC_CARTO_KEY}`}
      />
      {markers.map((m) => (
        <Marker icon={makeDot(m.code === selected)} key={m.code} position={[m.lat, m.lon]} eventHandlers={{ click: () => onSelect(m.code) }}>
          <Popup>{m.name}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}