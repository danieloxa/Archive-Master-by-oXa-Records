import React, { useState, useCallback, useMemo } from 'react';
import { SunoSong, SongDownloadState, DownloadStatus } from './types';
import { InputSection } from './components/InputSection';
import { ProcessingQueue } from './components/ProcessingQueue';
import { SongCard } from './components/SongCard';
import { generateCurlScript, generateColabNotebook } from './utils/downloadUtils';
import { Music2, Trash2, Globe, HelpCircle, ChevronLeft, ChevronRight, HardDrive, Cloud, FileCode, Terminal } from 'lucide-react';

const SONGS_PER_PAGE = 24;

const App: React.FC = () => {
  const [songs, setSongs] = useState<SongDownloadState[]>([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSongsParsed = (parsedSongs: SunoSong[]) => {
    // Optimized merge for large arrays
    setSongs(prev => {
      const existingUrls = new Set(prev.map(p => p.audioUrl));
      const newEntries = parsedSongs
        .filter(newS => !existingUrls.has(newS.audioUrl))
        .map(s => ({
          ...s,
          status: DownloadStatus.IDLE,
          progress: 0
        }));
      return [...prev, ...newEntries];
    });
    // Reset to page 1 to see new items
    setCurrentPage(1);
  };

  const updateSongStatus = useCallback((id: string, status: DownloadStatus, errorMessage?: string) => {
    setSongs(prev => {
        return prev.map(s => s.id === id ? { ...s, status, errorMessage } : s);
    });
  }, []);

  const handleClearCompleted = () => {
    setSongs(prev => prev.filter(s => s.status !== DownloadStatus.COMPLETED));
  };

  const handleClearAll = () => {
    if(window.confirm("Are you sure you want to clear the entire queue? This cannot be undone.")) {
        setSongs([]);
        setCurrentPage(1);
    }
  };

  const retryDownload = (id: string) => {
    updateSongStatus(id, DownloadStatus.PENDING);
  };

  const downloadShellScript = () => {
    const script = generateCurlScript(songs);
    const blob = new Blob([script], { type: 'text/x-sh' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'download_suno_songs.sh';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadColabNotebook = () => {
    const notebook = generateColabNotebook(songs);
    const blob = new Blob([notebook], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Suno_Backup_to_Drive.ipynb';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Pagination Logic
  const totalPages = Math.ceil(songs.length / SONGS_PER_PAGE);
  
  const currentSongs = useMemo(() => {
    const start = (currentPage - 1) * SONGS_PER_PAGE;
    return songs.slice(start, start + SONGS_PER_PAGE);
  }, [songs, currentPage]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 font-sans selection:bg-rose-500/30">
      
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-rose-900/20">
              <Music2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Archive Master</h1>
              <p className="text-xs text-zinc-500">Part of the oXa Records AI Master Suite</p>
            </div>
          </div>
          <div className="flex gap-4">
            <a href="https://oxarecords.ca" target="_blank" rel="noopener noreferrer" className="text-zinc-600 hover:text-white transition-colors">
              <Globe className="w-5 h-5" />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        
        <InputSection onSongsParsed={handleSongsParsed} />

        {songs.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-4">
               <div className="flex items-baseline gap-3">
                 <h2 className="text-lg font-semibold text-white">Queue</h2>
                 <span className="text-sm text-zinc-500">{songs.length} tracks total</span>
               </div>
               <button 
                onClick={handleClearAll}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 hover:bg-red-950/30 px-3 py-1.5 rounded-md transition-colors"
               >
                 <Trash2 className="w-3 h-3" /> Clear Queue
               </button>
            </div>

            <ProcessingQueue 
              songs={songs} 
              updateSongStatus={updateSongStatus}
              onClearCompleted={handleClearCompleted}
              onGenerateScript={() => setShowExportModal(true)}
            />

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 my-6">
                    <button 
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 disabled:opacity-50 hover:bg-zinc-800"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="text-sm text-zinc-400">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button 
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 disabled:opacity-50 hover:bg-zinc-800"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {currentSongs.map(song => (
                <SongCard key={song.id} song={song} onRetry={retryDownload} />
              ))}
            </div>

            {/* Bottom Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-8">
                    <button 
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 disabled:opacity-50 hover:bg-zinc-800"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="text-sm text-zinc-400">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button 
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 disabled:opacity-50 hover:bg-zinc-800"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            )}
          </>
        )}

        {songs.length === 0 && (
            <div className="text-center py-24 border-2 border-dashed border-zinc-800 rounded-3xl bg-zinc-900/30 flex flex-col items-center justify-center">
                <div className="p-4 bg-zinc-900/80 rounded-2xl mb-6 shadow-xl border border-zinc-800">
                    <Terminal className="w-12 h-12 text-emerald-500" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Start Your Archive</h3>
                <p className="text-zinc-400 max-w-lg mx-auto mb-8 text-lg">
                    Your queue is currently empty. To begin, click the <strong className="text-emerald-400">Get Script (V9)</strong> button in the section above.
                </p>
                <div className="text-sm text-zinc-500 bg-zinc-900/50 px-6 py-3 rounded-full border border-zinc-800 flex items-center gap-2">
                    <span>Step 1: Get Script</span> 
                    <span className="text-zinc-600">→</span>
                    <span>Step 2: Run in Console</span>
                    <span className="text-zinc-600">→</span>
                    <span>Step 3: Paste JSON</span>
                </div>
            </div>
        )}
      </main>

      {/* Export Options Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-3xl w-full shadow-2xl relative">
            
             <div className="mb-6">
                <h3 className="text-2xl font-bold text-white mb-2">Export / Backup Options</h3>
                <p className="text-zinc-400">Choose how you want to download your {songs.length} tracks.</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {/* Option 1: Cloud Backup */}
                 <div className="bg-gradient-to-br from-indigo-900/30 to-purple-900/30 border border-indigo-500/30 rounded-xl p-5 hover:border-indigo-500/50 transition-colors group">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-3 bg-indigo-500/20 rounded-lg text-indigo-300 group-hover:bg-indigo-500/30 transition-colors">
                            <Cloud className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-indigo-100">Backup to Google Drive</h4>
                            <span className="text-[10px] uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full">Recommended</span>
                        </div>
                    </div>
                    <p className="text-sm text-zinc-400 mb-6 h-12">
                        Generates a Python notebook that runs in <strong>Google Colab</strong>. Saves files directly to Drive using Google's cloud (0% local bandwidth).
                    </p>
                    <button 
                        onClick={downloadColabNotebook}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2"
                    >
                        <FileCode className="w-4 h-4" />
                        Download .ipynb Notebook
                    </button>
                    
                    <div className="mt-4 p-3 bg-indigo-950/40 rounded-lg border border-indigo-500/20 text-xs text-indigo-200/80 space-y-2">
                        <p className="font-semibold text-indigo-200">Instructions:</p>
                        <ol className="list-decimal pl-4 space-y-1">
                            <li>Go to <a href="https://colab.research.google.com" target="_blank" rel="noreferrer" className="underline hover:text-white">colab.research.google.com</a></li>
                            <li>Click the <strong>Upload</strong> tab and select the downloaded <code>.ipynb</code> file.</li>
                            <li>In the menu, click <strong>Runtime</strong> &rarr; <strong>Run all</strong>.</li>
                            <li>Follow the prompt to authorize Google Drive access.</li>
                        </ol>
                    </div>
                 </div>

                 {/* Option 2: Local Script */}
                 <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors group">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-3 bg-zinc-800 rounded-lg text-zinc-300 group-hover:bg-zinc-700 transition-colors">
                            <Terminal className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-zinc-100">Local Shell Script</h4>
                            <span className="text-[10px] uppercase tracking-wider bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">Classic</span>
                        </div>
                    </div>
                    <p className="text-sm text-zinc-400 mb-6 h-12">
                        Generates a <code>.sh</code> script using <code>curl</code>. Run this in your terminal to download files to your local hard drive sequentially.
                    </p>
                    <button 
                        onClick={downloadShellScript}
                        className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg font-medium border border-zinc-700 flex items-center justify-center gap-2"
                    >
                        <HardDrive className="w-4 h-4" />
                        Download .sh Script
                    </button>
                    <p className="text-xs text-center text-zinc-500 mt-2">Run with: <code>bash download_suno_songs.sh</code></p>
                 </div>
             </div>
             
             <div className="mt-8 flex justify-end">
                 <button 
                   onClick={() => setShowExportModal(false)}
                   className="px-6 py-2 text-zinc-400 hover:text-white transition-colors"
                 >
                    Close
                 </button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;