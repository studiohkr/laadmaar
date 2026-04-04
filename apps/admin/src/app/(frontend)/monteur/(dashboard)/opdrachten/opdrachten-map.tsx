'use client'

import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Lead } from '@/payload-types'

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function FitBounds({ leads }: { leads: Lead[] }) {
  const map = useMap()
  useEffect(() => {
    const points = leads
      .filter((l) => l.latitude != null && l.longitude != null)
      .map((l) => [l.latitude!, l.longitude!] as L.LatLngTuple)
    if (points.length > 0) {
      const bounds = L.latLngBounds(points)
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 })
    }
  }, [map, leads])
  return null
}

export default function OpdrachtenMap({ leads }: { leads: Lead[] }) {
  const mappableLeads = leads.filter((lead) => lead.latitude != null && lead.longitude != null)

  return (
    <div className="opdrachten-map-container">
      <MapContainer
        center={[52.1326, 5.2913]}
        zoom={7}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds leads={leads} />
        {mappableLeads.map((lead) => (
          <Marker key={lead.id} position={[lead.latitude!, lead.longitude!]}>
            <Popup>
              <strong>{lead.name}</strong>
              <br />
              {lead.address}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
