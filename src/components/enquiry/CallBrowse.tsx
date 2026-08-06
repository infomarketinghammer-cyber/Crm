/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Followup } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, X, Search, Volume2, Calendar, Sliders, PlayCircle, Clock,
  ArrowRight, ShieldAlert, FileText, ChevronRight, Download
} from 'lucide-react';

export const CallBrowse: React.FC = () => {
  const { state } = useCRM();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('');
  const [selectedOutcome, setSelectedOutcome] = useState('');

  // Player state
  const [playingFollowup, setPlayingFollowup] = useState<Followup | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  // Filter completed Call followups
  const completedCalls = useMemo(() => {
    return state.followups.filter(f => {
      if (f.status !== 'Completed') return false;
      if (f.mode !== 'Call') return false;

      // Filter search
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const clientMatch = f.customerName.toLowerCase().includes(term);
        const remarksMatch = (f.notes || '').toLowerCase().includes(term);
        if (!clientMatch && !remarksMatch) return false;
      }

      // Filter agent
      if (selectedAgent && f.owner !== selectedAgent) return false;

      // Filter outcome
      if (selectedOutcome && f.outcome !== selectedOutcome) return false;

      return true;
    });
  }, [state.followups, searchTerm, selectedAgent, selectedOutcome]);

  // Extract unique agents for filters
  const uniqueAgents = useMemo(() => {
    const list = state.followups.filter(f => f.mode === 'Call' && f.status === 'Completed').map(f => f.owner || 'System');
    return Array.from(new Set(list));
  }, [state.followups]);

  // Mock transcription lines for player
  const mockTranscript = [
    { time: 0, text: "📞 [Dial tone ringing... Connected]" },
    { time: 2, text: "Rep: Hello! Good afternoon, am I speaking with Rahul?" },
    { time: 5, text: "Customer: Yes, this is Rahul. Who is this?" },
    { time: 8, text: "Rep: Hi Rahul, this is Shivam from EstatePro CRM. You recently queried about configurations for our Whitefield project." },
    { time: 13, text: "Customer: Ah yes, the 3 BHK apartments. I was looking for something around 1.2 Crore with east-facing balconies." },
    { time: 18, text: "Rep: Perfect! We have some beautiful east-facing configurations available in Tower C on the 11th floor." },
    { time: 23, text: "Customer: Oh great! Is there a home loan support bank tie-up available for direct disbursals?" },
    { time: 28, text: "Rep: Absolutely, we have HDFC and SBI offering premium 8.4% ROI. Would you like to schedule a site tour this weekend?" },
    { time: 33, text: "Customer: Sure, Saturday afternoon at 2 PM works best. Can you organize a cab pickup?" },
    { time: 38, text: "Rep: Done! I have scheduled a site visit and cab pickup. I'll share the coordinates on WhatsApp. Thank you, Rahul!" }
  ];

  // Simulator timeline
  React.useEffect(() => {
    let interval: any;
    if (isPlaying && playingFollowup) {
      interval = setInterval(() => {
        setPlayProgress(prev => {
          if (prev >= 40) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playingFollowup]);

  const activeTranscriptLine = useMemo(() => {
    const line = [...mockTranscript].reverse().find(t => t.time <= playProgress);
    return line ? line.text : "📞 Connecting outbound call...";
  }, [playProgress]);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 animate-in fade-in duration-300 text-xs shadow-xs max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-cyan-500 shrink-0 animate-pulse" />
            <span>Outbound Call Auditing Deck</span>
          </h2>
          <p className="text-xs text-gray-400">Log of outbound call callbacks, complete with simulated playback tapes and scrolling transcripts.</p>
        </div>
      </div>

      {/* Filter bars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Search call logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 pl-8 pr-3 py-1.5 rounded-lg font-semibold"
          />
        </div>

        <select
          value={selectedAgent}
          onChange={(e) => setSelectedAgent(e.target.value)}
          className="bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg font-semibold"
        >
          <option value="">All Executive Agents</option>
          {uniqueAgents.map(ag => (
            <option key={ag} value={ag}>{ag}</option>
          ))}
        </select>

        <select
          value={selectedOutcome}
          onChange={(e) => setSelectedOutcome(e.target.value)}
          className="bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg font-semibold"
        >
          <option value="">All Call Outcomes</option>
          <option value="Connected">Connected</option>
          <option value="Busy">Busy</option>
          <option value="Not Reachable">Not Reachable</option>
          <option value="Wrong Number">Wrong Number</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            <tr>
              <th className="p-3">Client Contact</th>
              <th className="p-3">Intake Source</th>
              <th className="p-3">Agent Remarks</th>
              <th className="p-3">Outcome Status</th>
              <th className="p-3">Executive Host</th>
              <th className="p-3 text-right">Player</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 font-medium text-gray-600">
            {completedCalls.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400 font-medium">
                  No completed outbound Call recordings found under filters.
                </td>
              </tr>
            ) : (
              completedCalls.map(item => {
                return (
                  <tr key={item.id} className="hover:bg-gray-50/40">
                    <td className="p-3 space-y-1">
                      <p className="font-extrabold text-gray-900">{item.customerName}</p>
                      <span className="font-mono text-[9px] bg-cyan-50 px-1.5 rounded text-cyan-600">{item.enquiryId}</span>
                    </td>
                    <td className="p-3 font-bold text-gray-700">Outbound Callback</td>
                    <td className="p-3 max-w-xs truncate" title={item.notes}>{item.notes}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        item.outcome === 'Connected' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {item.outcome || 'Connected'}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-gray-700">{item.owner}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => {
                          setPlayingFollowup(item);
                          setIsPlaying(true);
                          setPlayProgress(0);
                        }}
                        className="p-2 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-xl border border-cyan-100 inline-flex items-center gap-1 hover:shadow-xs transition-all"
                      >
                        <PlayCircle className="w-4 h-4 shrink-0" />
                        <span className="text-[10px] font-black uppercase pr-1">Listen</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* CASSETTE PLAYER MODAL OVERLAY */}
      <AnimatePresence>
        {playingFollowup && (
          <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 text-white rounded-3xl p-6 max-w-lg w-full border border-slate-800 space-y-6 text-center"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-left">
                <div className="space-y-0.5">
                  <p className="text-[9px] font-black text-cyan-400 tracking-widest uppercase">MOCK RECORDED AUDIO DECK</p>
                  <h3 className="font-extrabold text-sm">{playingFollowup.customerName} Outbound</h3>
                  <p className="text-[10px] text-slate-400">Agent: <span className="font-bold">{playingFollowup.owner}</span> | Code: <span className="font-mono font-bold text-cyan-400">{playingFollowup.id}</span></p>
                </div>
                <button 
                  onClick={() => {
                    setPlayingFollowup(null);
                    setIsPlaying(false);
                  }}
                  className="p-1.5 text-slate-400 hover:bg-slate-800 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* RETRO SPINNING TAPE CASSETTE */}
              <div className="bg-slate-900 border-2 border-slate-800 rounded-3xl p-5 shadow-inner relative overflow-hidden flex flex-col items-center justify-center space-y-4 max-w-md mx-auto aspect-video">
                <div className="absolute inset-0 bg-radial-gradient from-slate-900 via-transparent opacity-40 pointer-events-none" />
                
                {/* Cassette face layout */}
                <div className="w-full bg-cyan-900/10 border-2 border-cyan-500/30 rounded-2xl p-3 flex flex-col justify-between h-32 text-center relative max-w-xs mx-auto">
                  
                  {/* Cassette brand text */}
                  <div className="flex justify-between items-center text-[8px] font-mono text-cyan-400/60 tracking-widest">
                    <span>ESTATEPRO RECORDINGS</span>
                    <span>T-90</span>
                  </div>

                  {/* Tape Reels window */}
                  <div className="flex justify-center items-center gap-12 bg-slate-950 border border-cyan-900/50 rounded-xl py-3 px-6 w-fit mx-auto shadow-inner relative">
                    {/* Left Reel */}
                    <motion.div 
                      animate={isPlaying ? { rotate: 360 } : {}}
                      transition={isPlaying ? { repeat: Infinity, duration: 4, ease: "linear" } : {}}
                      className="w-10 h-10 rounded-full border-4 border-slate-800 border-dashed flex items-center justify-center text-cyan-400/40 text-[10px] font-black bg-slate-900"
                    >
                      ☉
                    </motion.div>
                    
                    {/* Center window tape line */}
                    <div className="h-0.5 bg-cyan-500/10 w-12 absolute z-0 pointer-events-none" />

                    {/* Right Reel */}
                    <motion.div 
                      animate={isPlaying ? { rotate: 360 } : {}}
                      transition={isPlaying ? { repeat: Infinity, duration: 4, ease: "linear" } : {}}
                      className="w-10 h-10 rounded-full border-4 border-slate-800 border-dashed flex items-center justify-center text-cyan-400/40 text-[10px] font-black bg-slate-900"
                    >
                      ☉
                    </motion.div>
                  </div>

                  {/* Tape label details */}
                  <div className="text-[7px] font-mono text-cyan-400/40">
                    HI-FI CHROMIUM PIPELINE RECORDINGS
                  </div>

                </div>
              </div>

              {/* Progress and controls */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>0:{String(playProgress).padStart(2, '0')}</span>
                  <span>0:40</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1 relative overflow-hidden">
                  <div 
                    className="bg-cyan-500 h-full transition-all duration-300" 
                    style={{ width: `${(playProgress / 40) * 100}%` }}
                  />
                </div>

                <div className="flex items-center justify-center gap-4 pt-2">
                  <button
                    onClick={() => {
                      setPlayProgress(Math.max(0, playProgress - 5));
                    }}
                    className="p-1.5 text-slate-400 hover:text-white"
                  >
                    ⏪ Seek -5s
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-11 h-11 bg-cyan-500 text-slate-950 rounded-full flex items-center justify-center hover:bg-cyan-400 active:scale-95 transition-all shadow-lg"
                  >
                    {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                  </button>

                  <button
                    onClick={() => {
                      setPlayProgress(Math.min(40, playProgress + 5));
                    }}
                    className="p-1.5 text-slate-400 hover:text-white"
                  >
                    ⏩ Seek +5s
                  </button>
                </div>
              </div>

              {/* REAL-TIME TRANSLATION STREAM WINDOW */}
              <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl min-h-[70px] flex items-center justify-center max-w-md mx-auto">
                <p className="text-xs font-mono font-bold leading-relaxed text-cyan-300 text-center italic transition-all">
                  {activeTranscriptLine}
                </p>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
