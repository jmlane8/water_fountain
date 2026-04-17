import { useState } from 'react';
import Map from './components/Map';
import { Droplets, Map as MapIcon, Loader2 } from 'lucide-react';
import './index.css';

function Legend() {
  return (
    <div className="legend glass-panel">
      <div className="legend-title">Map Legend</div>
      <div className="legend-item">
        <div className="legend-color" style={{ backgroundColor: '#3b82f6', border: '2px solid white' }}></div>
        <span>Drinking Water</span>
      </div>
      <div className="legend-item">
        <div className="legend-line" style={{ backgroundColor: '#10b981' }}></div>
        <span>Hiking Trails</span>
      </div>
    </div>
  );
}

function LoadingOverlay() {
  return (
    <div className="loading-overlay glass-panel">
      <Loader2 className="spinner" />
      <span>Loading map data...</span>
    </div>
  );
}

function App() {
  const [loading, setLoading] = useState(false);
  const [legendVisible, setLegendVisible] = useState(false);

  return (
    <>
      {loading && <LoadingOverlay />}
      <Map setLoading={setLoading} setLegendVisible={setLegendVisible} />
      {legendVisible && <Legend />}
    </>
  );
}

export default App;
