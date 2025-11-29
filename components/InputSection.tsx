import React, { useState, useRef } from 'react';
import { parseSunoData } from '../services/geminiService';
import { SunoSong } from '../types';
import { Clipboard, Search, AlertCircle, Terminal, Upload, X, ShieldAlert, MousePointer, PlayCircle } from 'lucide-react';

interface InputSectionProps {
  onSongsParsed: (songs: SunoSong[]) => void;
}

export const InputSection: React.FC<InputSectionProps> = ({ onSongsParsed }) => {
  const [input, setInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showScriptModal, setShowScriptModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = async (textToAnalyze: string = input) => {
    if (!textToAnalyze.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    try {
      const songs = await parseSunoData(textToAnalyze);
      if (songs.length === 0) {
        setError("No valid audio URLs found. Please ensure the data contains 'audio_url' or links.");
      } else {
        onSongsParsed(songs);
        setInput(''); 
      }
    } catch (err) {
      console.error(err);
      setError("Failed to parse data. If the file is huge, try splitting it or check the format.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleAnalyze(content);
    };
    reader.onerror = () => setError("Failed to read file.");
    reader.readAsText(file);
    e.target.value = '';
  };

  const copyScriptToClipboard = () => {
    const scriptLines = [
      "(async function() {",
      "    console.clear();",
      "    const LOG_STYLE = 'color: #10b981; font-weight: bold; font-size: 14px;';",
      "    console.log('%c 🎵 Suno V9 Auto-Scroller', LOG_STYLE);",
      "",
      "    // --- STATE ---",
      "    let allSongs = [];",
      "    let capturedIds = new Set();",
      "    let scrollInterval = null;",
      "",
      "    // --- UI SETUP ---",
      "    const id = 'suno-exporter-v9';",
      "    if (document.getElementById(id)) document.getElementById(id).remove();",
      "",
      "    const overlay = document.createElement('div');",
      "    overlay.id = id;",
      "    // Changed from top:20px to bottom:20px to avoid blocking header/pagination",
      "    overlay.style.cssText = 'position:fixed;bottom:20px;right:20px;width:380px;background:#09090b;color:#e4e4e7;padding:0;z-index:999999;border-radius:12px;font-family:sans-serif;box-shadow:0 -10px 40px -12px rgba(0,0,0,0.8);border:1px solid #27272a;overflow:hidden;font-size:13px;';",
      "    ",
      "    overlay.innerHTML = `",
      "        <div style=\"padding:16px;background:#18181b;border-bottom:1px solid #27272a;display:flex;justify-content:space-between;align-items:center;\">",
      "            <div style=\"font-weight:bold;color:#fff;display:flex;align-items:center;gap:8px;\">",
      "                <div id=\"suno-indicator\" style=\"width:10px;height:10px;background:#10b981;border-radius:50%;box-shadow:0 0 10px #10b981;animation:pulse 2s infinite;\"></div>",
      "                Suno V9 Scroller",
      "            </div>",
      "            <button id=\"suno-close\" style=\"background:transparent;border:none;color:#71717a;cursor:pointer;font-size:18px;\">&times;</button>",
      "        </div>",
      "        <div style=\"padding:16px;\">",
      "            <div id=\"suno-status\" style=\"margin-bottom:12px;color:#a1a1aa;line-height:1.5;\">",
      "               Ready. <br/>",
      "               <span style=\"color:#34d399;font-weight:bold;\">👉 Go to Library. Click Start Scrolling.</span>",
      "            </div>",
      "            <div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;\">",
      "                <span id=\"suno-count\" style=\"font-weight:bold;color:#fff;\">0 songs collected</span>",
      "                <div style=\"display:flex;gap:8px;\">",
      "                     <button id=\"suno-toggle-scroll\" style=\"padding:6px 12px;background:#059669;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:11px;\">▶ Start Scrolling</button>",
      "                     <button id=\"suno-force-dl\" style=\"padding:6px 12px;background:#3b82f6;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:11px;\">Download JSON</button>",
      "                </div>",
      "            </div>",
      "            <div id=\"suno-logs\" style=\"height:120px;overflow-y:auto;background:#000;padding:8px;border-radius:6px;font-family:monospace;font-size:11px;color:#71717a;border:1px solid #27272a;white-space:pre-wrap;\"></div>",
      "        </div>",
      "    `;",
      "    document.body.appendChild(overlay);",
      "",
      "    // --- LOGIC ---",
      "    const log = (msg, type = 'info') => {",
      "        const el = document.getElementById('suno-logs');",
      "        if(!el) return;",
      "        const line = document.createElement('div');",
      "        line.textContent = '> ' + msg;",
      "        line.style.color = type === 'error' ? '#f87171' : (type === 'success' ? '#34d399' : '#a1a1aa');",
      "        line.style.marginTop = '4px';",
      "        el.appendChild(line);",
      "        el.scrollTop = el.scrollHeight;",
      "    };",
      "    ",
      "    const updateStatus = (msg, count) => {",
      "        const sEl = document.getElementById('suno-status');",
      "        const cEl = document.getElementById('suno-count');",
      "        if(sEl && msg) sEl.innerHTML = msg;",
      "        if(cEl && count !== undefined) cEl.textContent = count + ' songs';",
      "    };",
      "",
      "    const addSongs = (list) => {",
      "        let added = 0;",
      "        for (const s of list) {",
      "            if (s && s.id && (s.audio_url || s.metadata?.audio_url) && !capturedIds.has(s.id)) {",
      "                capturedIds.add(s.id);",
      "                allSongs.push(s);",
      "                added++;",
      "            }",
      "        }",
      "        if (added > 0) {",
      "             updateStatus(null, allSongs.length);",
      "             log('Captured + ' + added + ' unique songs', 'success');",
      "        }",
      "    };",
      "",
      "    const saveFile = () => {",
      "        if (allSongs.length === 0) return log('No songs yet!', 'error');",
      "        try {",
      "            const blob = new Blob([JSON.stringify(allSongs, null, 2)], { type: 'application/json' });",
      "            const url = URL.createObjectURL(blob);",
      "            const a = document.createElement('a');",
      "            a.href = url;",
      "            a.download = 'suno-export-' + new Date().getTime() + '.json';",
      "            document.body.appendChild(a);",
      "            a.click();",
      "            document.body.removeChild(a);",
      "            log('Export Complete!', 'success');",
      "        } catch(e) { log('Save error', 'error'); }",
      "    };",
      "",
      "    const toggleScroll = () => {",
      "        const btn = document.getElementById('suno-toggle-scroll');",
      "        if(scrollInterval) {",
      "            clearInterval(scrollInterval);",
      "            scrollInterval = null;",
      "            btn.innerText = '▶ Start Scrolling';",
      "            btn.style.background = '#059669';",
      "            log('Scrolling paused.');",
      "        } else {",
      "            log('Auto-scrolling started...', 'success');",
      "            btn.innerText = '⏸ Pause';",
      "            btn.style.background = '#d97706';",
      "            scrollInterval = setInterval(() => {",
      "                window.scrollTo(0, document.body.scrollHeight);",
      "                log('Scrolled down... waiting for data.');",
      "            }, 2500); // Slow 2.5s interval to allow network load",
      "        }",
      "    };",
      "",
      "    document.getElementById('suno-close').onclick = () => { if(scrollInterval) clearInterval(scrollInterval); overlay.remove(); };",
      "    document.getElementById('suno-force-dl').onclick = saveFile;",
      "    document.getElementById('suno-toggle-scroll').onclick = toggleScroll;",
      "",
      "    // --- INTERCEPTOR ---",
      "    log('Interceptor Active. Blocking analytics...');",
      "    const originalFetch = window.fetch;",
      "    window.fetch = async function(...args) {",
      "        const [resource] = args;",
      "        let url = resource instanceof Request ? resource.url : resource.toString();",
      "        ",
      "        // BLOCK NOISE",
      "        if (url.match(/(statsig|segment|stratovibe|sentry|rgstr|pixel)/)) {",
      "            return new Response('{}', {status: 200});",
      "        }",
      "",
      "        try {",
      "            const response = await originalFetch.apply(this, args);",
      "            const clone = response.clone();",
      "            ",
      "            clone.json().then(data => {",
      "                const findSongs = (obj) => {",
      "                    let found = [];",
      "                    if(!obj || typeof obj !== 'object') return found;",
      "                    if(obj.id && (obj.audio_url || obj.metadata?.audio_url)) return [obj];",
      "                    if(Array.isArray(obj)) obj.forEach(i => found = found.concat(findSongs(i)));",
      "                    else Object.keys(obj).forEach(k => {",
      "                        if(k !== 'metadata' && typeof obj[k] === 'object') found = found.concat(findSongs(obj[k]));",
      "                    });",
      "                    return found;",
      "                };",
      "                const songs = findSongs(data);",
      "                if(songs.length > 0) addSongs(songs);",
      "            }).catch(() => {});",
      "            ",
      "            return response;",
      "        } catch(e) { return Promise.reject(e); }",
      "    };",
      "})();"
    ];
    
    const script = scriptLines.join('\n');
    navigator.clipboard.writeText(script);
    alert("V9 Auto-Scroll Script Copied!\n\n1. Paste in Console (F12)\n2. Navigate to 'Library'\n3. Click 'Start Scrolling' in the overlay.\n4. Wait until all songs are loaded, then 'Download JSON'.");
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-lg mb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
        <div>
           <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Clipboard className="w-5 h-5 text-rose-500" />
            Import Data
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            Import your Suno library. For large libraries (1000+ songs), use the Auto-Scroll Script.
          </p>
        </div>
        
        <div className="flex gap-2">
           <button
             onClick={() => setShowScriptModal(true)}
             className="flex items-center gap-2 px-4 py-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 rounded-lg text-sm border border-emerald-500/20 transition-colors"
           >
             <Terminal className="w-4 h-4" />
             Get Script (V9)
           </button>
           <button
             onClick={() => fileInputRef.current?.click()}
             className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-sm border border-zinc-700 transition-colors"
           >
             <Upload className="w-4 h-4" />
             Upload JSON
           </button>
           <input 
             type="file" 
             ref={fileInputRef} 
             onChange={handleFileUpload} 
             accept=".json,.txt" 
             className="hidden" 
           />
        </div>
      </div>
      
      <div className="relative">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Alternatively, paste text or JSON here...'
          className="w-full h-32 bg-zinc-950 border border-zinc-800 rounded-lg p-4 text-sm text-zinc-300 focus:outline-none focus:ring-2 focus:ring-rose-500/50 placeholder:text-zinc-700 font-mono resize-none"
        />
        {input && (
          <button 
            onClick={() => setInput('')}
            className="absolute top-2 right-2 text-xs text-zinc-600 hover:text-rose-500"
          >
            Clear
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-950/30 border border-red-900/50 rounded-lg flex items-center gap-3 text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {input && (
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => handleAnalyze()}
            disabled={isAnalyzing}
            className={`
              flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all
              ${isAnalyzing 
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/20 hover:shadow-rose-900/40'}
            `}
          >
            {isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Analyze Text
              </>
            )}
          </button>
        </div>
      )}

      {/* Script Modal */}
      {showScriptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-2xl w-full shadow-2xl relative">
             <button 
               onClick={() => setShowScriptModal(false)}
               className="absolute top-4 right-4 text-zinc-500 hover:text-white"
             >
               <X className="w-5 h-5" />
             </button>

             <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-emerald-500/10 rounded-lg">
                    <ShieldAlert className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-white">V9 Auto-Scroll Script</h3>
                    <p className="text-sm text-zinc-400">100% Safe. Bypasses CORS by automating site navigation.</p>
                </div>
             </div>

             <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-zinc-300">
                    <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Terminal className="w-12 h-12" />
                        </div>
                        <span className="flex items-center gap-2 font-bold text-white mb-2">Step 1</span>
                        Paste in Console (<kbd className="bg-zinc-800 px-1 rounded text-xs">F12</kbd>).
                    </div>
                    <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                            <MousePointer className="w-12 h-12" />
                        </div>
                        <span className="flex items-center gap-2 font-bold text-white mb-2">Step 2</span>
                        Click <strong>Start Scrolling</strong> in the overlay.
                    </div>
                    <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Upload className="w-12 h-12" />
                        </div>
                        <span className="flex items-center gap-2 font-bold text-white mb-2">Step 3</span>
                        Click <strong>Download JSON</strong> when finished.
                    </div>
                </div>

                <div className="relative">
                    <pre className="bg-zinc-950 p-4 rounded-lg border border-zinc-800 overflow-x-auto text-xs text-zinc-400 font-mono h-32">
{`(async function() {
    console.clear();
    const LOG_STYLE = "color: #10b981; font-weight: bold;";
    console.log("%c 🎵 Suno V9 Auto-Scroller", LOG_STYLE);
    // ... (Full V9 script)
})();`}
                    </pre>
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent flex items-end justify-center pb-4">
                        <button 
                            onClick={copyScriptToClipboard}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-full font-medium shadow-lg shadow-emerald-900/40 transition-transform active:scale-95 flex items-center gap-2"
                        >
                            <Clipboard className="w-4 h-4" />
                            Copy V9 Script
                        </button>
                    </div>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};