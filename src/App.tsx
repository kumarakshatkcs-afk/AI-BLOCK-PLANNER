import React, { useState, useEffect } from 'react';
import { 
  Activity, AlertCircle, Play, RotateCcw, 
  Terminal, ShieldAlert, Combine, Network, CheckCircle2,
  Satellite, Map as MapIcon, OctagonAlert
} from 'lucide-react';
import { DashboardData, OptimizationResult } from './types';
import { formatTime } from './utils';
import { NetworkMap } from './components/NetworkMap';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { TrackHeatmap } from './components/TrackHeatmap';

export default function App() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [optimization, setOptimization] = useState<OptimizationResult | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [logs, setLogs] = useState<{time: string, msg: string, type: 'info'|'warn'|'error'|'emergency'}[]>([]);
  
  // Track the state of the official's decision on the AI Plan
  const [planStatus, setPlanStatus] = useState<'pending' | 'approved' | 'modified'>('pending');
  const [mapMode, setMapMode] = useState<'schematic' | 'satellite'>('schematic');

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 800);
    return () => clearInterval(interval);
  }, []);

  const addLog = (msg: string, type: 'info'|'warn'|'error'|'emergency' = 'info') => {
    setLogs(prev => [{ time: new Date().toLocaleTimeString(), msg, type }, ...prev].slice(0, 15));
  };

  const fetchData = async () => {
    try {
      const res = await fetch('/api/data');
      const json = await res.json();
      
      if (data && json.activeAlerts > data.activeAlerts && !isOptimizing) {
         addLog("⚠️ DISRUPTION DETECTED: Auto-triggering AI Emergency Re-Planner...", "emergency");
         runOptimization();
      }
      
      setData(json);
    } catch (err) {
      // Server might be restarting
    }
  };

  const resetSimulation = async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const json = await res.json();
      setData(json.db);
      setOptimization(null);
      setPlanStatus('pending');
      addLog("Digital Twin simulation reset to T-0 (08:00)", 'warn');
    } catch (err) {
      console.error("Failed to reset", err);
    }
  };

  const runOptimization = async (overrideSegmentId?: string, sourceId?: string, targetId?: string) => {
    if (!data && !overrideSegmentId && !sourceId) return;
    
    setIsOptimizing(true);
    if (sourceId && targetId) {
        addLog(`Initiating Pathfinding AI from ${sourceId} to ${targetId}...`, 'warn');
    } else {
        addLog(`Initiating Level 3 Hybrid AI block planning...`, 'warn');
    }
    
    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ segmentId: overrideSegmentId, sourceId, targetId })
      });
      const result = await res.json();
      setOptimization(result);
      setPlanStatus('pending');
      addLog(`Optimization converged. Confidence: ${result.confidenceScore}%. Awaiting official review.`, 'info');
    } catch (err) {
      addLog("Optimization engine failed to respond.", 'error');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleOptimizeRoute = (sourceId: string, targetId: string) => {
    runOptimization(undefined, sourceId, targetId);
  };

  const injectDisruption = async () => {
    try {
      const res = await fetch('/api/inject-disruption', { method: 'POST' });
      if(res.ok) {
        const result = await res.json();
        setOptimization(null);
        setPlanStatus('pending');
        addLog(`CRITICAL: Infrastructure failure detected on segment ${result.segment.name}. Maintenance required.`, 'error');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePlanAction = (action: 'approve' | 'reject' | 'modify') => {
     if (action === 'approve') {
       setPlanStatus('approved');
       addLog('COMMAND: AI Route Plan APPROVED by Division Control. Locking signals.', 'info');
     } else if (action === 'reject') {
       setOptimization(null);
       setPlanStatus('pending');
       addLog('COMMAND: AI Route Plan REJECTED by Division Control. Path cleared.', 'warn');
     } else if (action === 'modify') {
       setPlanStatus('modified');
       addLog('COMMAND: AI Route Plan flagged for MANUAL MODIFICATION in Sandbox.', 'warn');
     }
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-cyan-400">
        <div className="flex flex-col items-center gap-4">
          <Network className="w-12 h-12 animate-pulse" />
          <span className="font-mono text-sm tracking-widest uppercase font-bold">BOOTING SECR & SER DIGITAL TWIN ENVIRONMENT...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 font-sans flex flex-col overflow-hidden">
      
      {/* Top Command Bar */}
      <header className="h-14 border-b border-slate-800/50 bg-slate-900/80 backdrop-blur-md flex flex-col justify-center px-6 sticky top-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 text-white font-bold tracking-widest shrink-0 text-lg">
              <Combine className="w-6 h-6 text-cyan-400" />
              AI BLOCK <span className="text-cyan-400 font-light">PLANNER</span>
            </div>
            
            <div className="h-6 w-px bg-slate-700 hidden sm:block"></div>
            
            <div className="hidden lg:flex gap-8 font-mono text-xs uppercase">
              <span className="text-slate-400 flex items-center gap-2">SYS_TIME <span className="text-cyan-400 text-base font-bold">{formatTime(data.simulationTime)}</span></span>
              <span className="text-slate-400 flex items-center gap-2">NET_HLTH <span className={data.networkHealth > 80 ? 'text-emerald-400 font-bold text-base' : 'text-rose-400 font-bold text-base'}>{data.networkHealth.toFixed(1)}%</span></span>
              <span className="text-slate-400 flex items-center gap-2">ACTIVE TRNS <span className="text-cyan-400 font-bold text-base">{data.trains.filter(t => t.currentSegmentId || t.currentStationId).length}</span></span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button onClick={() => setMapMode(m => m === 'schematic' ? 'satellite' : 'schematic')} className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors" title="Toggle Satellite Mode">
              {mapMode === 'schematic' ? <Satellite className="w-5 h-5" /> : <MapIcon className="w-5 h-5" />}
            </button>
            <button onClick={resetSimulation} className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-full transition-colors" title="Reset Simulation">
              <RotateCcw className="w-5 h-5" />
            </button>
            
            <button onClick={injectDisruption} className="px-4 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border border-rose-500/30 rounded-full text-xs font-mono font-bold transition-colors flex items-center gap-2 uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" /> Inject Fault
            </button>

            <button 
              onClick={() => runOptimization()}
              disabled={isOptimizing}
              className={`
                ml-2 px-6 py-2 rounded-full text-xs font-mono font-bold transition-all flex items-center gap-2 tracking-widest uppercase shadow-lg
                ${isOptimizing ? 'bg-cyan-900/50 text-cyan-400 border border-cyan-500 cursor-wait' : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.4)]'}
              `}
            >
              {isOptimizing ? <Activity className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
              {isOptimizing ? 'SOLVING...' : 'EXEC_PLANNER'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Immersive Layout */}
      <main className="flex-1 relative overflow-hidden">
        
        {/* Background Layer: Network Map */}
        <NetworkMap 
           mapMode={mapMode}
           divisions={data.divisions} 
           stations={data.stations} 
           segments={data.segments} 
           trains={data.trains} 
           onOptimizeRoute={handleOptimizeRoute}
           aiRecommendedPath={optimization?.routePath}
           planStatus={planStatus}
        />

        {/* Floating Left Panel Stack */}
        <div className="absolute top-24 left-6 bottom-6 w-80 flex flex-col gap-4 z-10 pointer-events-none">
           {/* Allow pointer events inside the panels */}
           <div className="pointer-events-auto flex-[1.2]">
             <div className="h-full bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
               <AnalyticsPanel optimization={optimization} planStatus={planStatus} onAction={handlePlanAction} />
             </div>
           </div>

           <div className="pointer-events-auto flex-1">
             <div className="h-full bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
                <TrackHeatmap segments={data.segments} weather={data.weather} />
             </div>
           </div>
        </div>

        {/* Floating Right Panel Stack */}
        <div className="absolute top-24 right-6 bottom-6 w-[340px] flex flex-col gap-4 z-10 pointer-events-none">
           
           {/* Delay Propagation Feed */}
           <div className="pointer-events-auto flex-1 bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
              <div className="p-3 border-b border-slate-700/50 bg-slate-950/40 flex justify-between items-center">
                 <span className="text-[10px] font-mono text-slate-300 font-bold uppercase tracking-widest flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-rose-400" /> 
                    Live Delay Propagation
                 </span>
                 <span className="text-[9px] font-mono bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded border border-rose-500/30 animate-pulse">Monitoring</span>
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar p-2">
                 <div className="flex flex-col gap-1.5">
                    {data.trains.filter(t => t.predictedDelay > 0).sort((a,b) => b.predictedDelay - a.predictedDelay).slice(0, 7).map(train => {
                      const hasProp = train.delayPropagation && train.delayPropagation > 0;
                      return (
                        <div key={train.id} className={`flex items-center justify-between p-2 rounded-lg border ${hasProp ? 'bg-rose-950/40 border-rose-900/50' : 'bg-slate-950/40 border-slate-800'}`}>
                           <div>
                              <div className="text-xs font-bold text-slate-200">{train.id}</div>
                              <div className="text-[9px] font-mono text-slate-500 uppercase">{train.type}</div>
                           </div>
                           <div className="text-right">
                              <div className="text-xs font-bold text-rose-400">+{train.predictedDelay} min</div>
                              {hasProp && (
                                 <div className="text-[8px] font-mono text-rose-500 flex items-center justify-end gap-1 uppercase mt-0.5 animate-pulse">
                                    <ShieldAlert className="w-2.5 h-2.5" /> cascade {train.delayPropagation}m
                                 </div>
                              )}
                           </div>
                        </div>
                      );
                    })}
                 </div>
              </div>
           </div>

           {/* System Events Log */}
           <div className="pointer-events-auto h-[40%] bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
               <div className="p-3 border-b border-slate-700/50 bg-slate-950/40 flex items-center justify-between">
                 <div className="flex items-center gap-2">
                   <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                   <span className="text-[10px] font-mono text-slate-300 font-bold uppercase tracking-widest">System Events</span>
                 </div>
               </div>
               <div className="p-3 flex-1 overflow-y-auto font-mono text-[9px] space-y-2 custom-scrollbar">
                 {logs.map((log, i) => (
                   <div key={i} className={`flex gap-2 ${log.type === 'emergency' ? 'bg-rose-950/60 border border-rose-900/50 p-1.5 rounded' : ''}`}>
                     <span className="text-slate-500 shrink-0">[{log.time}]</span>
                     <span className={`${log.type === 'error' || log.type === 'emergency' ? 'text-rose-400' : log.type === 'warn' ? 'text-amber-400' : 'text-cyan-400'}`}>
                       {log.type === 'emergency' && <AlertCircle className="w-3 h-3 inline mr-1 animate-pulse" />}
                       {log.msg}
                     </span>
                   </div>
                 ))}
               </div>
           </div>
        </div>

      </main>
    </div>
  );
}
