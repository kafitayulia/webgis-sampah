/* eslint-disable react-refresh/only-export-components */
/* eslint-disable no-underscore-dangle */
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";

// Fix icon default Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

export const parseLocation = (loc) => {
    if (!loc) return null;
    
    // Handle Hex/WKB
    if (typeof loc === "string" && /^[0-9A-F]+$/i.test(loc)) {
        const bytes = new Uint8Array(loc.match(/.{1,2}/g).map(b => parseInt(b, 16)));
        const view = new DataView(bytes.buffer);
        const offset = loc.startsWith("0101000020") ? 9 : 5;
        return { lng: view.getFloat64(offset, true), lat: view.getFloat64(offset + 8, true) };
    }

    // Handle String POINT(...)
    if (typeof loc === "string") {
        const m = loc.match(/POINT\s*\(\s*([^\s]+)\s+([^\s]+)\s*\)/i);
        if (m) return { lat: parseFloat(m[2]), lng: parseFloat(m[1]) };
    }

    // Handle GeoJSON/Object
    if (typeof loc === "object") {
        return loc.coordinates ? { lat: loc.coordinates[1], lng: loc.coordinates[0] } : loc;
    }

    return null;
};

function MapEvents({ setLatLng, center, selectedLocation }) {
  const map = useMap();
  
  useEffect(() => { 
    if (center) map.setView([center.lat, center.lng], 13); 
  }, [center, map]);

  useEffect(() => {
    if (selectedLocation) {
      map.setView([selectedLocation.lat, selectedLocation.lng], 15);
    }
  }, [selectedLocation, map]);

  useMapEvents({ click: (e) => setLatLng && setLatLng(e.latlng) });
  return null;
}

export default function Map({ data = [], setLatLng, selectedMarker }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const center = selectedLocation || selectedMarker || parseLocation(data[0]?.location) || { lat: -2.7956, lng: 110.3695 };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 3) {
      setShowResults(false);
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`
      );
      const results = await response.json();
      setSearchResults(results);
      setShowResults(true);
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  const handleSelectLocation = (result) => {
    const latLng = { lat: parseFloat(result.lat), lng: parseFloat(result.lon) };
    setSelectedLocation(latLng);
    if (setLatLng) setLatLng(latLng);
    setSearchQuery("");
    setShowResults(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <div style={{ position: "relative", marginBottom: 12 }}>
        <input
          type="text"
          placeholder="🔍 Cari lokasi di peta..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 14px",
            border: "2px solid #e5e7eb",
            borderRadius: "8px",
            fontSize: "14px",
            boxSizing: "border-box",
            transition: "all 0.3s ease",
          }}
          onFocus={() => searchResults.length > 0 && setShowResults(true)}
        />
        {showResults && searchResults.length > 0 && (
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              background: "white",
              border: "1px solid #e5e7eb",
              borderRadius: "8px",
              marginTop: "4px",
              maxHeight: "200px",
              overflowY: "auto",
              zIndex: 1000,
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            }}
          >
            {searchResults.map((result, idx) => (
              <div
                key={idx}
                onClick={() => handleSelectLocation(result)}
                style={{
                  padding: "10px 14px",
                  borderBottom: "1px solid #e5e7eb",
                  cursor: "pointer",
                  transition: "background 0.2s",
                  fontSize: "13px",
                  color: "#374151",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f3f4f6")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "white")}
              >
                <b>{result.name}</b>
                <div style={{ fontSize: "12px", color: "#9ca3af" }}>
                  {result.address_type} - {result.address?.country || ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <MapContainer center={[center.lat, center.lng]} zoom={13} style={{ height: "350px", borderRadius: 8 }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapEvents setLatLng={setLatLng} center={selectedMarker} selectedLocation={selectedLocation} />
        {data.map((item, i) => {
          const pos = parseLocation(item.location);
          return pos && (
            <Marker key={i} position={[pos.lat, pos.lng]}>
              <Popup>
                <b>{item.nama}</b><br/>{item.alamat}<br/>
                Status: {item.pembayaran?.[0]?.status || "Belum Bayar"}
              </Popup>
            </Marker>
          );
        })}
        {selectedMarker && <Marker position={[selectedMarker.lat, selectedMarker.lng]} />}
      </MapContainer>
    </div>
  );
}
