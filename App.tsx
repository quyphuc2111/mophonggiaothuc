
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Monitor, 
  Cpu, 
  Users, 
  Zap, 
  Info, 
  Network, 
  Play,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Radio,
  Share2,
  Activity,
  Server,
  Users2,
  Video,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI } from "@google/genai";

type ProtocolMode = 
  | 'TCP_UNICAST' | 'UDP_UNICAST' | 'UDP_BROADCAST' | 'UDP_MULTICAST'
  | 'WEBRTC_P2P' | 'WEBRTC_SFU' | 'WEBRTC_MCU';

const PROTOCOL_INFO: Record<ProtocolMode, any> = {
  TCP_UNICAST: {
    name: 'TCP Unicast',
    desc: 'Kết nối 1-1 tin cậy. Yêu cầu bắt tay (Handshake) và gửi 50 lần riêng biệt cho 50 người.',
    color: 'blue',
    ip: '192.168.1.x',
    efficiency: 'Thấp (1/50)',
    reliability: 'Rất cao',
    category: 'Network L4'
  },
  UDP_UNICAST: {
    name: 'UDP Unicast',
    desc: 'Gửi 1-1 nhanh nhưng không tin cậy. Vẫn phải gửi 50 lần riêng biệt.',
    color: 'orange',
    ip: '192.168.1.x',
    efficiency: 'Thấp (1/50)',
    reliability: 'Thấp',
    category: 'Network L4'
  },
  UDP_BROADCAST: {
    name: 'UDP Broadcast',
    desc: 'Gửi đến tất cả mọi người trong mạng nội bộ (Layer 2). Gây nhiễu các thiết bị không cần nhận.',
    color: 'red',
    ip: '255.255.255.255',
    efficiency: 'Cao (1/All)',
    reliability: 'Thấp',
    category: 'Network L2/L3'
  },
  UDP_MULTICAST: {
    name: 'UDP Multicast',
    desc: 'Gửi 1 lần đến một nhóm cụ thể. Switch/Router tự nhân bản gói tin. Tối ưu nhất cho mạng LAN.',
    color: 'green',
    ip: '239.0.0.1',
    efficiency: 'Rất Cao',
    reliability: 'Trung bình',
    category: 'Network L3'
  },
  WEBRTC_P2P: {
    name: 'WebRTC P2P (Mesh)',
    desc: 'Các máy khách kết nối trực tiếp với nhau. Với 50 người, mỗi người phải mở 49 kết nối. Cực nặng!',
    color: 'pink',
    ip: 'Direct Peer',
    efficiency: 'Cực thấp (N^2)',
    reliability: 'Cao (Trực tiếp)',
    category: 'WebRTC'
  },
  WEBRTC_SFU: {
    name: 'WebRTC SFU',
    desc: 'Máy chủ nhận 1 luồng từ người gửi và chuyển tiếp nguyên bản đến các người nhận khác. Phổ biến nhất (Zoom, Meet).',
    color: 'cyan',
    ip: 'SFU Server',
    efficiency: 'Tốt (Server-Relay)',
    reliability: 'Cao',
    category: 'WebRTC'
  },
  WEBRTC_MCU: {
    name: 'WebRTC MCU',
    desc: 'Máy chủ nhận tất cả luồng, trộn thành 1 luồng duy nhất rồi gửi lại cho người nhận. Tốn tài nguyên Server.',
    color: 'purple',
    ip: 'MCU Media Server',
    efficiency: 'Tốt cho Client',
    reliability: 'Cao',
    category: 'WebRTC'
  }
};

const Header = ({ mode }: { mode: ProtocolMode }) => (
  <header className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex justify-between items-center">
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-lg shadow-lg transition-colors duration-500 bg-slate-800 border border-slate-700`}>
        <Activity className={`w-6 h-6 ${
          mode.startsWith('WEBRTC') ? 'text-cyan-400' : 'text-blue-400'
        }`} />
      </div>
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          Protocol Lab <span className="text-slate-500 font-light">|</span> 
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
            {PROTOCOL_INFO[mode].name}
          </span>
        </h1>
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
          {PROTOCOL_INFO[mode].category} Architecture Simulation
        </p>
      </div>
    </div>
    <div className="hidden lg:flex items-center gap-6">
      <div className="flex flex-col items-end">
        <span className="text-slate-200 font-mono text-sm">{PROTOCOL_INFO[mode].ip}</span>
        <span className="text-[9px] text-slate-500 uppercase tracking-tighter">Endpoint / Logic</span>
      </div>
      <div className="h-8 w-px bg-slate-800" />
      <div className="flex flex-col items-end">
        <span className="text-slate-200 font-mono text-sm">{PROTOCOL_INFO[mode].efficiency}</span>
        <span className="text-[9px] text-slate-500 uppercase tracking-tighter">Efficiency</span>
      </div>
    </div>
  </header>
);

const StudentNode = ({ id, status, mode }: { id: number, status: any, mode: ProtocolMode }) => {
  const isWebRTC = mode.startsWith('WEBRTC');
  const colors = {
    IDLE: 'bg-slate-800 border-slate-700 text-slate-600',
    HANDSHAKE: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-500 animate-pulse',
    RECEIVING: 'bg-blue-500 border-blue-400 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]',
    RECEIVED: mode === 'WEBRTC_MCU' ? 'bg-purple-500 border-purple-400 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)]' :
              mode === 'WEBRTC_SFU' ? 'bg-cyan-500 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.4)]' :
              'bg-green-500 border-green-400 text-white shadow-[0_0_10px_rgba(34,197,94,0.4)]'
  };

  return (
    <motion.div 
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`w-6 h-6 md:w-8 md:h-8 rounded-md border flex items-center justify-center transition-all duration-300 ${colors[status as keyof typeof colors] || colors.IDLE}`}
    >
      {isWebRTC ? <Video className="w-3 h-3 md:w-4 md:h-4" /> : <Users className="w-3 h-3 md:w-4 md:h-4" />}
    </motion.div>
  );
};

export default function App() {
  const [mode, setMode] = useState<ProtocolMode>('WEBRTC_SFU');
  const [animating, setAnimating] = useState(false);
  const [activeStudents, setActiveStudents] = useState<Record<number, string>>({});
  const [phase, setPhase] = useState<'IDLE' | 'SENDING' | 'SERVER_PROCESSING' | 'DELIVERING'>('IDLE');
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [stats, setStats] = useState({ packets: 0, serverLoad: 0, clientLoad: 0 });

  const studentCount = 50;
  const students = Array.from({ length: studentCount }, (_, i) => i);

  useEffect(() => {
    setAnimating(false);
    setPhase('IDLE');
    setActiveStudents({});
    setStats({ packets: 0, serverLoad: 0, clientLoad: 0 });
  }, [mode]);

  const startSimulation = async () => {
    if (animating) return;
    setAnimating(true);
    setStats({ packets: 0, serverLoad: 0, clientLoad: 0 });
    setActiveStudents({});

    if (mode === 'WEBRTC_P2P') {
      // P2P Mesh logic: Direct send from teacher to each student
      for (let i = 0; i < studentCount; i++) {
        setPhase('SENDING');
        setStats(s => ({ ...s, packets: i + 1, clientLoad: Math.min(100, (i / studentCount) * 100) }));
        await new Promise(r => setTimeout(r, 40));
        setActiveStudents(prev => ({ ...prev, [i]: 'RECEIVED' }));
      }
    } else if (mode === 'WEBRTC_SFU' || mode === 'WEBRTC_MCU') {
      // Server-based logic
      setPhase('SENDING');
      setStats(s => ({ ...s, packets: 1, clientLoad: 10 }));
      await new Promise(r => setTimeout(r, 800));
      
      setPhase('SERVER_PROCESSING');
      setStats(s => ({ ...s, serverLoad: mode === 'WEBRTC_MCU' ? 90 : 20 }));
      await new Promise(r => setTimeout(r, 1000));
      
      setPhase('DELIVERING');
      const newStatus = { ...activeStudents };
      students.forEach(id => newStatus[id] = 'RECEIVED');
      setActiveStudents(newStatus);
      setStats(s => ({ ...s, packets: mode === 'WEBRTC_SFU' ? 51 : 2 })); // SFU sends 50 streams, MCU sends 1 mixed
    } else if (mode === 'UDP_MULTICAST' || mode === 'UDP_BROADCAST') {
      setPhase('SENDING');
      setStats(s => ({ ...s, packets: 1 }));
      await new Promise(r => setTimeout(r, 800));
      setPhase('SERVER_PROCESSING'); // Switch processing
      await new Promise(r => setTimeout(r, 600));
      setPhase('DELIVERING');
      const newStatus = { ...activeStudents };
      students.forEach(id => newStatus[id] = 'RECEIVED');
      setActiveStudents(newStatus);
    } else {
      // Sequential Unicast (TCP/UDP Unicast)
      for (let i = 0; i < studentCount; i++) {
        setPhase('SENDING');
        setStats(s => ({ ...s, packets: i + 1 }));
        if (mode === 'TCP_UNICAST') {
          setActiveStudents(prev => ({ ...prev, [i]: 'HANDSHAKE' }));
          await new Promise(r => setTimeout(r, 50));
        }
        setPhase('SERVER_PROCESSING');
        await new Promise(r => setTimeout(r, 30));
        setPhase('DELIVERING');
        setActiveStudents(prev => ({ ...prev, [i]: 'RECEIVED' }));
        await new Promise(r => setTimeout(r, 20));
      }
    }

    setAnimating(false);
    setPhase('IDLE');
  };

  const askGemini = async () => {
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `So sánh ưu nhược điểm của ${PROTOCOL_INFO[mode].name} với các kiến trúc khác trong dạy học online (50 học sinh). 
      Giải thích cụ thể tại sao SFU/MCU lại được dùng thay cho P2P Mesh khi số lượng người tăng lên. 
      Viết bằng tiếng Việt, định dạng Markdown chuyên nghiệp.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          systemInstruction: "Bạn là chuyên gia về VoIP và Real-time Communication (WebRTC)."
        }
      });
      setAiExplanation(response.text || "Lỗi tạo nội dung.");
    } catch (error) {
      setAiExplanation("Không thể kết nối với AI.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const categories = ['Network', 'WebRTC'];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-cyan-500/30">
      <Header mode={mode} />

      <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm shadow-xl">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Chọn Kiến Trúc
            </h2>
            
            <div className="space-y-6">
              {categories.map(cat => (
                <div key={cat} className="space-y-2">
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-tighter ml-1">{cat} LAYER</div>
                  {Object.keys(PROTOCOL_INFO).filter(k => PROTOCOL_INFO[k as ProtocolMode].category.includes(cat)).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m as ProtocolMode)}
                      disabled={animating}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between group ${
                        mode === m 
                          ? 'bg-cyan-600/10 border-cyan-500/50 text-cyan-400' 
                          : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      <span className="font-semibold text-xs">{PROTOCOL_INFO[m as ProtocolMode].name}</span>
                      {mode === m && <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_cyan]" />}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
             <div className="flex items-center gap-2 mb-3">
               <Info className="w-4 h-4 text-cyan-400" />
               <h3 className="text-sm font-bold text-slate-200 uppercase">Mô tả</h3>
             </div>
             <p className="text-xs text-slate-400 leading-relaxed mb-6">
               {PROTOCOL_INFO[mode].desc}
             </p>

             <div className="space-y-3 mb-6">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Hiệu năng Client:</span>
                  <span className={`${mode === 'WEBRTC_P2P' ? 'text-red-400' : 'text-green-400'} font-bold`}>
                    {mode === 'WEBRTC_P2P' ? 'Cực nặng' : 'Nhẹ'}
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: mode === 'WEBRTC_P2P' ? '95%' : '20%' }}
                    className={`h-full ${mode === 'WEBRTC_P2P' ? 'bg-red-500' : 'bg-green-500'}`} 
                  />
                </div>
             </div>

             <div className="flex gap-2">
                <button 
                  onClick={startSimulation}
                  disabled={animating}
                  className="flex-1 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-900/20"
                >
                  {animating ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                  Simulate
                </button>
                <button 
                  onClick={askGemini}
                  disabled={isAiLoading}
                  className="p-3 bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded-xl transition-all"
                >
                  <Sparkles className={`w-5 h-5 ${isAiLoading ? 'animate-pulse text-cyan-400' : 'text-yellow-400'}`} />
                </button>
             </div>
          </div>
        </div>

        {/* Visualizer */}
        <div className="lg:col-span-3 space-y-6">
          <div className="relative min-h-[550px] bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden p-8 flex flex-col justify-center shadow-2xl">
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#06b6d4 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

            <div className="relative w-full h-full flex flex-col md:flex-row items-center justify-between gap-12">
              
              {/* Teacher/Source Node */}
              <div className="flex flex-col items-center gap-4 z-20">
                <motion.div 
                  animate={phase === 'SENDING' ? { scale: [1, 1.05, 1], borderColor: '#06b6d4' } : {}}
                  className={`w-28 h-28 md:w-36 md:h-36 bg-slate-800 border-2 rounded-3xl flex flex-col items-center justify-center gap-3 shadow-2xl transition-all duration-500 ${
                    phase === 'SENDING' ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-700'
                  }`}
                >
                  <div className="p-3 bg-slate-900 rounded-2xl">
                    <Video className={`w-10 h-10 md:w-14 md:h-14 transition-colors ${phase === 'SENDING' ? 'text-cyan-400' : 'text-slate-500'}`} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Host Stream</span>
                </motion.div>
                {animating && (
                  <div className="bg-cyan-600/20 text-cyan-400 px-4 py-1.5 rounded-full text-[10px] font-black border border-cyan-500/30 animate-pulse uppercase tracking-tighter">
                    Stream Out: 1.5 Mbps
                  </div>
                )}
              </div>

              {/* Central Infrastructure (Switch or Server) */}
              <div className="relative flex-1 flex flex-col items-center z-10 min-w-[120px]">
                {/* SVG Connections for P2P Mesh specifically */}
                {mode === 'WEBRTC_P2P' && animating && (
                  <div className="absolute inset-0 flex items-center justify-center -z-10 w-[300px] left-1/2 -translate-x-1/2">
                    {Array.from({ length: 15 }).map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -150 }}
                        animate={{ opacity: [0, 1, 0], x: [ -150, 150 ] }}
                        transition={{ duration: 0.8, delay: i * 0.05, repeat: Infinity }}
                        className="absolute h-px w-full bg-gradient-to-r from-transparent via-pink-500/50 to-transparent"
                        style={{ top: `${i * 6}%`, transform: `rotate(${(i - 7) * 4}deg)` }}
                      />
                    ))}
                  </div>
                )}

                <motion.div 
                  animate={phase === 'SERVER_PROCESSING' ? { 
                    scale: [1, 1.15, 1],
                    rotate: [0, 10, -10, 0],
                    boxShadow: mode.startsWith('WEBRTC') ? '0 0 50px rgba(6, 182, 212, 0.5)' : '0 0 40px rgba(99, 102, 241, 0.4)'
                  } : {}}
                  className={`w-20 h-20 md:w-28 md:h-28 bg-slate-800 border-2 rounded-full flex flex-col items-center justify-center z-20 transition-all duration-700 ${
                    mode === 'WEBRTC_P2P' ? 'opacity-20 border-slate-800' : 
                    phase === 'SERVER_PROCESSING' ? 'border-cyan-400 ring-4 ring-cyan-500/20' : 'border-slate-700'
                  }`}
                >
                  {mode === 'WEBRTC_P2P' ? <Users2 className="w-10 h-10 text-slate-700" /> : 
                   mode === 'WEBRTC_MCU' ? <Layers className={`w-10 h-10 md:w-14 md:h-14 ${phase === 'SERVER_PROCESSING' ? 'text-purple-400' : 'text-slate-600'}`} /> :
                   <Server className={`w-10 h-10 md:w-14 md:h-14 ${phase === 'SERVER_PROCESSING' ? 'text-cyan-400' : 'text-slate-600'}`} />}
                  
                  <span className="mt-1 text-[8px] font-black text-slate-500 uppercase tracking-tighter">
                    {mode === 'WEBRTC_P2P' ? 'STUN/TURN ONLY' : 
                     mode === 'WEBRTC_MCU' ? 'MCU MIXER' : 
                     mode === 'WEBRTC_SFU' ? 'SFU RELAY' : 'NETWORK SWITCH'}
                  </span>
                </motion.div>
                
                {/* Connection lines from Teacher to Server */}
                {!mode.includes('P2P') && (
                  <svg className="absolute w-full h-24 top-1/2 -translate-y-1/2 pointer-events-none hidden md:block" style={{ left: '-50%', width: '100%' }}>
                    <path d="M 0 48 L 200 48" fill="none" stroke="rgba(51, 65, 85, 0.2)" strokeWidth="2" />
                    <AnimatePresence>
                      {phase === 'SENDING' && (
                        <motion.circle
                          initial={{ offsetDistance: "0%" }}
                          animate={{ offsetDistance: "100%" }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6 }}
                          style={{ offsetPath: "path('M 0 48 L 200 48')" }}
                          r="6"
                          fill="#06b6d4"
                          className="shadow-[0_0_15px_#06b6d4]"
                        />
                      )}
                    </AnimatePresence>
                  </svg>
                )}
              </div>

              {/* Students Grid */}
              <div className="flex flex-col items-center gap-6 z-20">
                <div className="bg-slate-900/60 p-6 border border-slate-800 rounded-[2.5rem] shadow-2xl max-w-[450px] relative overflow-hidden backdrop-blur-sm">
                  <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                    {students.map((id) => (
                      <StudentNode key={id} id={id} status={activeStudents[id] || 'IDLE'} mode={mode} />
                    ))}
                  </div>
                  
                  <AnimatePresence>
                    {phase === 'DELIVERING' && (
                      <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        className={`absolute inset-0 pointer-events-none bg-gradient-to-br ${
                          mode === 'WEBRTC_MCU' ? 'from-purple-500/10' : 'from-cyan-500/10'
                        } to-transparent`}
                      />
                    )}
                  </AnimatePresence>
                </div>
                
                <div className="flex gap-6 bg-slate-900/80 px-4 py-2 rounded-full border border-slate-800">
                   <div className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                     <div className="w-2.5 h-2.5 rounded-sm bg-cyan-500 shadow-[0_0_5px_cyan]" /> ACTIVE
                   </div>
                   <div className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                     <div className="w-2.5 h-2.5 rounded-sm bg-slate-800 border border-slate-700" /> IDLE
                   </div>
                </div>
              </div>

            </div>

            {/* Dashboard Statistics */}
            <div className="absolute bottom-8 left-8 right-8 grid grid-cols-2 md:grid-cols-4 gap-6 bg-slate-950/90 p-6 border border-slate-800 rounded-3xl backdrop-blur-xl shadow-2xl">
              <div className="space-y-1 border-l-2 border-cyan-500 pl-4">
                <div className="text-[10px] text-slate-500 font-black uppercase tracking-wider">Packets Transferred</div>
                <div className="text-3xl font-mono font-bold text-slate-100">{stats.packets}</div>
              </div>
              <div className="space-y-1 border-l-2 border-purple-500 pl-4">
                <div className="text-[10px] text-slate-500 font-black uppercase tracking-wider">Server CPU Load</div>
                <div className={`text-3xl font-mono font-bold ${stats.serverLoad > 80 ? 'text-red-400' : 'text-slate-100'}`}>
                  {stats.serverLoad}%
                </div>
              </div>
              <div className="space-y-1 border-l-2 border-pink-500 pl-4">
                <div className="text-[10px] text-slate-500 font-black uppercase tracking-wider">Client Resources</div>
                <div className={`text-3xl font-mono font-bold ${stats.clientLoad > 80 ? 'text-red-400' : 'text-slate-100'}`}>
                  {stats.clientLoad}%
                </div>
              </div>
              <div className="flex items-center justify-end">
                <div className="text-right">
                  <div className="text-[9px] text-cyan-500 font-black uppercase tracking-tighter mb-1">Architecture Verdict</div>
                  <div className="text-[11px] text-slate-400 font-medium italic leading-tight">
                    {mode === 'WEBRTC_P2P' ? 'Mesh thất bại khi N > 10.' :
                     mode === 'WEBRTC_SFU' ? 'SFU là tiêu chuẩn vàng cho Video-Call.' :
                     mode === 'WEBRTC_MCU' ? 'MCU tốt cho thiết bị yếu nhưng tốn kém server.' :
                     'Lớp mạng truyền thống không hỗ trợ WebRTC Signaling.'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* AI Explanation Section */}
          <AnimatePresence>
            {aiExplanation && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-md shadow-2xl ring-1 ring-white/5"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-cyan-500/10 rounded-2xl border border-cyan-500/20">
                      <Sparkles className="w-6 h-6 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white tracking-tight">RTC Architecture Analysis</h3>
                      <p className="text-[10px] text-cyan-500/70 font-black uppercase tracking-[0.2em]">Generated by Gemini Flash 3.0</p>
                    </div>
                  </div>
                  <button onClick={() => setAiExplanation('')} className="p-2 hover:bg-slate-800 rounded-xl text-slate-500 transition-colors">
                    <RotateCcw className="w-5 h-5" />
                  </button>
                </div>
                <div className="text-slate-300 text-sm leading-relaxed space-y-4 max-w-4xl border-l-2 border-slate-800 pl-6">
                   {aiExplanation.split('\n').map((line, i) => (
                     <p key={i} className={line.startsWith('#') ? 'text-lg font-bold text-white mt-4' : ''}>{line}</p>
                   ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="mt-12 text-center text-slate-700 text-[10px] uppercase tracking-[0.5em] pb-16 font-black">
        RTC Infrastructure Laboratory &bull; P2P &bull; SFU &bull; MCU &bull; L4 Networking
      </footer>
    </div>
  );
}
