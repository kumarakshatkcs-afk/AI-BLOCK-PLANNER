import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Station, TrackSegment, Train, Division } from '../types';
import { Activity, AlertTriangle, Map, Layers, TrainTrack, Navigation, CheckCircle2, ShieldAlert, Cpu, Route, LocateFixed } from 'lucide-react';

interface NetworkMapProps {
  divisions: Division[];
  stations: Station[];
  segments: TrackSegment[];
  trains: Train[];
  onOptimizeRoute: (sourceId: string, destId: string) => void;
  aiRecommendedPath?: string[];
  planStatus?: 'pending' | 'approved' | 'modified';
  mapMode?: 'schematic' | 'satellite';
}

export function NetworkMap({ divisions, stations, segments, trains, onOptimizeRoute, aiRecommendedPath, planStatus = 'pending', mapMode = 'schematic' }: NetworkMapProps) {
  const [selectedDivision, setSelectedDivision] = useState<string>('ALL');
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const [hoveredStation, setHoveredStation] = useState<Station | null>(null);
  const [sourceStation, setSourceStation] = useState<string | null>(null);
  const [destStation, setDestStation] = useState<string | null>(null);

  const [toggles, setToggles] = useState({ trains: true, labels: true, maintenance: true, aiRoute: true });
  
  const svgRef = useRef<SVGSVGElement>(null);

  // SVG Interactions (Reduced Sensitivity)
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const scaleFactor = e.deltaY > 0 ? 0.96 : 1.04;
    setTransform(prev => ({
      ...prev,
      k: Math.max(0.4, Math.min(prev.k * scaleFactor, 5))
    }));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setTransform(prev => ({
      ...prev,
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    }));
  };

  const handleMouseUp = () => setIsDragging(false);

  useEffect(() => {
     const svg = svgRef.current;
     if(svg) {
        svg.addEventListener('wheel', handleWheel as any, { passive: false });
        return () => svg.removeEventListener('wheel', handleWheel as any);
     }
  }, [transform]);

  const handleStationClick = (stationId: string) => {
    if (!sourceStation) {
       setSourceStation(stationId);
       setDestStation(null);
    } else if (!destStation && stationId !== sourceStation) {
       setDestStation(stationId);
       onOptimizeRoute(sourceStation, stationId);
    } else {
       setSourceStation(stationId);
       setDestStation(null);
    }
  };

  const getStationCoords = (id: string) => {
    const s = stations.find(s => s.id === id);
    return s ? { x: s.x, y: s.y } : { x: 0, y: 0 };
  };

  const filteredStations = selectedDivision === 'ALL' ? stations : stations.filter(s => s.divisionId === selectedDivision);
  const filteredStationIds = new Set(filteredStations.map(s => s.id));
  
  const filteredSegments = segments.filter(seg => 
    selectedDivision === 'ALL' || (filteredStationIds.has(seg.sourceId) && filteredStationIds.has(seg.targetId))
  );

  const divisionStats = useMemo(() => {
    const sCount = filteredStations.length;
    const platforms = filteredStations.flatMap(s => s.platforms);
    const pCount = platforms.length;
    const availP = platforms.filter(p => p.status === 'Available').length;
    const occP = platforms.filter(p => p.status === 'Occupied').length;
    
    let activeT = 0;
    let delayedT = 0;
    trains.forEach(t => {
       if (t.currentStationId && filteredStationIds.has(t.currentStationId)) activeT++;
       else if (t.currentSegmentId) {
          const seg = segments.find(s => s.id === t.currentSegmentId);
          if (seg && (filteredStationIds.has(seg.sourceId) || filteredStationIds.has(seg.targetId))) activeT++;
       }
       if (t.predictedDelay > 0) delayedT++;
    });

    const maint = filteredSegments.filter(s => s.status === 'Degraded' || s.maintenanceRequired).length;

    return { sCount, pCount, availP, occP, activeT, delayedT, maint };
  }, [filteredStations, trains, segments, selectedDivision]);

  // Pathfinding visual
  const highlightedRoute = useMemo(() => {
     if(!aiRecommendedPath || aiRecommendedPath.length === 0) return [];
     const segmentIds = [];
     for(let i=0; i<aiRecommendedPath.length-1; i++){
        const edge = segments.find(s => 
           (s.sourceId === aiRecommendedPath[i] && s.targetId === aiRecommendedPath[i+1]) || 
           (s.targetId === aiRecommendedPath[i] && s.sourceId === aiRecommendedPath[i+1])
        );
        if(edge) segmentIds.push(edge.id);
     }
     return segmentIds;
  }, [aiRecommendedPath, segments]);

  // Group divisions by zone
  const zones = useMemo(() => {
     const zSet = new Set(divisions.map(d => d.zone || 'OTHER'));
     return Array.from(zSet);
  }, [divisions]);

  return (
    <div className="absolute inset-0 z-0 bg-slate-950 flex flex-col overflow-hidden">
      
      {/* Immersive Background */}
      {mapMode === 'satellite' ? (
        <div className="absolute inset-0 pointer-events-none opacity-40">
          <svg className="w-full h-full">
            <defs>
              <filter id="satellite-terrain">
                <feTurbulence type="fractalNoise" baseFrequency="0.005" numOctaves="4" result="noise" />
                <feColorMatrix type="matrix" values="
                  0.1 0 0 0 0.05
                  0 0.4 0 0 0.15
                  0 0 0.1 0 0.05
                  0 0 0 1 0" in="noise" result="coloredNoise" />
              </filter>
            </defs>
            <rect width="100%" height="100%" filter="url(#satellite-terrain)" />
            <rect width="100%" height="100%" fill="url(#terrain-vignette)" opacity="0.5" />
          </svg>
          <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-[#020617]/50 pointer-events-none"></div>
        </div>
      ) : (
        <div className="absolute inset-0 pointer-events-none" style={{ 
            backgroundImage: 'radial-gradient(circle at 50% 50%, #1e293b 0%, #020617 80%)',
            opacity: 0.8
        }} />
      )}

      {/* Grid Pattern */}
      <div className="absolute inset-0 pointer-events-none" style={{ 
          backgroundImage: 'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
          backgroundSize: `${60 * transform.k}px ${60 * transform.k}px`, 
          backgroundPosition: `${transform.x}px ${transform.y}px`,
          opacity: 0.15 
      }} />
      
      {/* Top Toolbar (Glassmorphism) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-auto">
         <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-full px-6 py-2 shadow-2xl flex items-center gap-6">
           <div className="flex items-center gap-2">
              <LocateFixed className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span className="font-bold text-slate-100 text-sm tracking-widest uppercase">Live Network Feed</span>
           </div>
           
           <div className="w-px h-6 bg-slate-700" />
           
           {/* Zone/Division Selector */}
           <div className="flex items-center gap-2">
              <button 
                 onClick={() => setSelectedDivision('ALL')} 
                 className={`px-3 py-1 rounded-full text-[10px] font-bold font-mono transition-all ${selectedDivision === 'ALL' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 shadow-[0_0_10px_rgba(34,211,238,0.2)]' : 'text-slate-400 hover:text-slate-200'}`}
              >
                 ALL ZONES
              </button>
              {zones.map(z => {
                 const zoneDivs = divisions.filter(d => d.zone === z);
                 return (
                    <div key={z} className="flex bg-slate-950/50 rounded-full border border-slate-800 p-0.5 items-center">
                       <div className="px-2 text-[9px] font-bold text-slate-500">{z}</div>
                       {zoneDivs.map(d => (
                          <button 
                            key={d.id}
                            onClick={() => setSelectedDivision(d.id)} 
                            className={`px-3 py-1 rounded-full text-[10px] font-bold font-mono transition-all`}
                            style={{ 
                              backgroundColor: selectedDivision === d.id ? `${d.color}20` : 'transparent',
                              color: selectedDivision === d.id ? d.color : '#94a3b8',
                              border: selectedDivision === d.id ? `1px solid ${d.color}50` : '1px solid transparent',
                              boxShadow: selectedDivision === d.id ? `0 0 10px ${d.color}30` : 'none'
                            }}
                          >
                            {d.name.toUpperCase()}
                          </button>
                       ))}
                    </div>
                 )
              })}
           </div>
         </div>
      </div>
      
      {/* Map Area */}
      <div 
         className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing w-full h-full"
         onMouseDown={handleMouseDown}
         onMouseMove={handleMouseMove}
         onMouseUp={handleMouseUp}
         onMouseLeave={handleMouseUp}
      >
        {/* Onboarding Tooltip if no source selected */}
        {!sourceStation && (
           <div className="absolute top-24 left-1/2 -translate-x-1/2 px-4 py-2 bg-purple-900/60 backdrop-blur border border-purple-500/50 text-purple-200 text-[10px] font-mono rounded-full animate-bounce pointer-events-none z-10 shadow-[0_0_15px_rgba(168,85,247,0.4)] flex items-center gap-2">
              <Route className="w-3 h-3" />
              SELECT TWO STATIONS TO GENERATE AI OPTIMIZED PATH
           </div>
        )}

        <svg ref={svgRef} className="w-full h-full absolute inset-0 z-10">
          <defs>
            <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
               <feGaussianBlur stdDeviation="3" result="blur" />
               <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-purple" x="-50%" y="-50%" width="200%" height="200%">
               <feGaussianBlur stdDeviation="6" result="blur" />
               <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-emerald" x="-50%" y="-50%" width="200%" height="200%">
               <feGaussianBlur stdDeviation="6" result="blur" />
               <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-amber" x="-50%" y="-50%" width="200%" height="200%">
               <feGaussianBlur stdDeviation="6" result="blur" />
               <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
               <feGaussianBlur stdDeviation="4" result="blur" />
               <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.k})`}>
            
            {/* Draw Segments (Highly Visible Tracks) */}
            {segments.map(seg => {
              const start = getStationCoords(seg.sourceId);
              const end = getStationCoords(seg.targetId);
              const isDegraded = seg.status === 'Degraded';
              const isHighlighted = highlightedRoute.includes(seg.id);
              
              const isVisible = selectedDivision === 'ALL' || filteredStationIds.has(seg.sourceId) || filteredStationIds.has(seg.targetId);
              if(!isVisible) return null;

              const lineOpacity = selectedDivision === 'ALL' || filteredStationIds.has(seg.sourceId) ? 1.0 : 0.3;

              return (
                <g key={seg.id}>
                  {/* Outer Sleeper Base (Railway Track Look) */}
                  <line 
                    x1={start.x} y1={start.y} x2={end.x} y2={end.y} 
                    stroke={isDegraded ? "#4c0519" : "#0f172a"} 
                    strokeWidth="8"
                    strokeLinecap="round"
                    opacity={lineOpacity}
                  />
                  
                  {/* Sleepers (Dashes) */}
                  <line 
                    x1={start.x} y1={start.y} x2={end.x} y2={end.y} 
                    stroke={isDegraded ? "#e11d48" : "#0284c7"} 
                    strokeWidth="8"
                    strokeDasharray="2 6"
                    opacity={lineOpacity}
                  />

                  {/* Solid Central Rails */}
                  <line 
                    x1={start.x} y1={start.y} x2={end.x} y2={end.y} 
                    stroke={isDegraded ? "#f43f5e" : "#22d3ee"} 
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity={lineOpacity}
                    filter={isDegraded ? "url(#glow-red)" : "url(#glow-cyan)"}
                  />

                  {/* AI Highlight Glow */}
                  {isHighlighted && toggles.aiRoute && (
                     <line 
                        x1={start.x} y1={start.y} x2={end.x} y2={end.y} 
                        stroke={planStatus === 'approved' ? '#10b981' : planStatus === 'modified' ? '#f59e0b' : '#a855f7'}
                        strokeWidth="8"
                        strokeLinecap="round" className="animate-pulse"
                        opacity="0.8"
                        filter={planStatus === 'approved' ? "url(#glow-emerald)" : planStatus === 'modified' ? "url(#glow-amber)" : "url(#glow-purple)"}
                     />
                  )}

                  {/* Maintenance Indicator pulse */}
                  {isDegraded && toggles.maintenance && (
                     <circle cx={(start.x+end.x)/2} cy={(start.y+end.y)/2} r="10" fill="#f43f5e" opacity="0.5" className="animate-ping" />
                  )}
                  {isDegraded && toggles.maintenance && (
                     <circle cx={(start.x+end.x)/2} cy={(start.y+end.y)/2} r="4" fill="#f43f5e" filter="url(#glow-red)" />
                  )}
                </g>
              );
            })}
            
            {/* Draw Stations */}
            {stations.map(station => {
              const isVisible = selectedDivision === 'ALL' || station.divisionId === selectedDivision;
              if (!isVisible) return null;

              const divColor = divisions.find(d => d.id === station.divisionId)?.color || '#64748b';
              const isSource = sourceStation === station.id;
              const isDest = destStation === station.id;
              
              return (
                <g 
                  key={station.id} 
                  transform={`translate(${station.x}, ${station.y})`}
                  onMouseEnter={() => setHoveredStation(station)}
                  onMouseLeave={() => setHoveredStation(null)}
                  onClick={(e) => { e.stopPropagation(); handleStationClick(station.id); }}
                  className="cursor-pointer"
                >
                  {/* Interactive Ring */}
                  <circle r="14" fill="transparent" stroke="transparent" className="hover:fill-white/10" />

                  {/* Selection Rings */}
                  {(isSource || isDest) && (
                     <circle r="18" fill="none" stroke={isSource ? "#a855f7" : "#06b6d4"} strokeWidth="2.5" className="animate-spin-slow" strokeDasharray="4 4" filter="url(#glow-cyan)" />
                  )}
                  
                  <circle r="7" fill="#020617" stroke={divColor} strokeWidth="2.5" filter="url(#glow-cyan)" />
                  <circle r="2.5" fill={isSource ? '#a855f7' : isDest ? '#22d3ee' : '#e2e8f0'} />
                  
                  {toggles.labels && (
                     <text y="-14" textAnchor="middle" fill="#f8fafc" fontSize="11" className="font-mono font-bold pointer-events-none drop-shadow-xl" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.9)' }}>
                       {station.code}
                     </text>
                  )}
                  
                  {/* Platform availability dot */}
                  {station.platforms.some(p => p.status === 'Available') ? (
                     <circle cx="9" cy="-9" r="2.5" fill="#10b981" filter="url(#glow-cyan)" />
                  ) : (
                     <circle cx="9" cy="-9" r="2.5" fill="#f43f5e" filter="url(#glow-red)" />
                  )}
                </g>
              );
            })}

            {/* Draw Trains */}
            {toggles.trains && trains.map(train => {
              let x=0, y=0;
              
              if (train.currentStationId) {
                 const st = getStationCoords(train.currentStationId);
                 x = st.x; y = st.y;
              } else if (train.currentSegmentId) {
                 const segment = segments.find(s => s.id === train.currentSegmentId);
                 if(!segment) return null;
                 
                 const routeIdx = train.route.indexOf(segment.sourceId);
                 const isForward = routeIdx !== -1 && train.route[routeIdx + 1] === segment.targetId;
                 
                 const p1 = getStationCoords(isForward ? segment.sourceId : segment.targetId);
                 const p2 = getStationCoords(isForward ? segment.targetId : segment.sourceId);
                 
                 const pct = train.progress / 100;
                 x = p1.x + (p2.x - p1.x) * pct;
                 y = p1.y + (p2.y - p1.y) * pct;
              } else {
                 return null;
              }
              
              const isExpress = train.type === 'Vande Bharat' || train.type === 'Rajdhani';
              const color = isExpress ? '#38bdf8' : train.type === 'Freight' ? '#fbbf24' : '#10b981';
              
              return (
                <g key={train.id} transform={`translate(${x}, ${y})`} className="transition-transform duration-700 ease-linear pointer-events-none">
                  {/* Glow tail */}
                  <circle r="7" fill={color} opacity="0.4" filter={mapMode === 'schematic' ? "url(#glow-cyan)" : ""} />
                  <rect x="-3" y="-3" width="6" height="6" rx="1.5" fill={color} />
                  
                  {train.delayPropagation && train.delayPropagation > 0 && (
                    <>
                      <circle r="14" fill="#ef4444" opacity="0.4" className="animate-ping" />
                      <circle r="5" fill="#ef4444" />
                    </>
                  )}
                  
                  {/* Zoomed-in Details */}
                  {transform.k > 1.2 && (
                    <g transform="translate(10, 0)">
                      <rect x="0" y="-8" width="55" height="16" rx="4" fill="rgba(2, 6, 23, 0.8)" className="backdrop-blur" border="1px solid rgba(255,255,255,0.1)" />
                      <text x="5" y="3" fontSize="8" fill={color} fontFamily="monospace" fontWeight="bold">
                        {train.speed} km/h
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating Station Info Panel */}
        {hoveredStation && (
          <div className="absolute top-24 left-1/2 ml-[350px] z-30 bg-slate-900/80 border border-slate-700/50 rounded-xl shadow-2xl p-4 w-64 backdrop-blur-md pointer-events-none">
             <div className="flex items-center gap-2 mb-3 border-b border-slate-700 pb-2">
                <Navigation className="w-4 h-4 text-cyan-400" />
                <div>
                   <h4 className="text-sm font-bold text-slate-100">{hoveredStation.name}</h4>
                   <p className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">{hoveredStation.code} | {divisions.find(d=>d.id===hoveredStation.divisionId)?.name}</p>
                </div>
             </div>
             
             <div className="space-y-1.5 mt-2">
                <div className="text-[10px] font-mono text-slate-400 mb-2 font-bold uppercase">Platforms ({hoveredStation.platforms.length})</div>
                {hoveredStation.platforms.map(pf => (
                   <div key={pf.id} className="flex justify-between items-center text-[10px] font-mono bg-slate-950/50 p-1.5 rounded border border-slate-800/50">
                      <span className="text-slate-300 font-bold">PF-{pf.number}</span>
                      {pf.status === 'Available' && <span className="text-emerald-400 font-bold">AVAILABLE</span>}
                      {pf.status === 'Occupied' && <span className="text-rose-400 font-bold">TRN: {pf.trainId}</span>}
                      {pf.status === 'Maintenance' && <span className="text-amber-400 font-bold">MAINT</span>}
                   </div>
                ))}
             </div>
          </div>
        )}

        {/* Map Legend */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-6 bg-slate-900/60 backdrop-blur-md border border-slate-700/50 rounded-full px-6 py-2 shadow-2xl pointer-events-auto">
           <div className="flex items-center gap-2">
             <div className="w-4 h-1 bg-cyan-500 shadow-[0_0_5px_#22d3ee] rounded-sm"></div>
             <span className="text-[9px] font-mono text-slate-300 uppercase font-bold">Track</span>
           </div>
           <div className="flex items-center gap-2">
             <div className="w-4 h-1 bg-rose-500 shadow-[0_0_5px_#f43f5e] border-t border-dashed border-rose-200 rounded-sm"></div>
             <span className="text-[9px] font-mono text-slate-300 uppercase font-bold">Maintenance</span>
           </div>
           <div className="flex items-center gap-2">
             <div className="w-4 h-1.5 bg-purple-500 shadow-[0_0_8px_#a855f7] rounded-sm"></div>
             <span className="text-[9px] font-mono text-slate-300 uppercase font-bold">AI Route</span>
           </div>
           <div className="w-px h-4 bg-slate-700" />
           <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border border-slate-800 bg-sky-400 shadow-[0_0_5px_#38bdf8]"></div>
             <span className="text-[9px] font-mono text-slate-300 uppercase">Express</span>
           </div>
           <div className="flex items-center gap-2">
             <div className="w-2.5 h-2.5 rounded border border-slate-800 bg-amber-400 shadow-[0_0_5px_#fbbf24]"></div>
             <span className="text-[9px] font-mono text-slate-300 uppercase">Freight</span>
           </div>
        </div>

      </div>
    </div>
  );
}
