import React, { useEffect, useState, useCallback, useRef } from 'react';
import { SongDownloadState, DownloadStatus, ProcessingStats } from '../types';
import { downloadBlob, sanitizeFilename } from '../utils/downloadUtils';
import { X, RefreshCw, Download, CloudCog, Pause } from 'lucide-react';

interface ProcessingQueueProps {
  songs: SongDownloadState[];
  updateSongStatus: (id: string, status: DownloadStatus, errorMessage?: string) => void;
  onClearCompleted: () => void;
  onGenerateScript: () => void;
}

// Stable concurrency limit
const CONCURRENT_LIMIT = 5;

export const ProcessingQueue: React.FC<ProcessingQueueProps> = ({ 
  songs, 
  updateSongStatus,
  onClearCompleted,
  onGenerateScript
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Refs to ensure the async workers always see the latest state without closure staleness
  const songsRef = useRef(songs);
  songsRef.current = songs; 

  const isProcessingRef = useRef(isProcessing);
  isProcessingRef.current = isProcessing;

  const activeWorkersRef = useRef(0);
  // Track IDs locally to prevent multiple workers grabbing the same pending song before status updates propagate
  const processingIdsRef = useRef(new Set<string>());

  const processNext = useCallback(async () => {
      // If stopped, kill this worker thread
      if (!isProcessingRef.current) {
          activeWorkersRef.current = Math.max(0, activeWorkersRef.current - 1);
          return;
      }

      // Find next pending song that isn't locked by another worker
      const nextSong = songsRef.current.find(s => 
          s.status === DownloadStatus.PENDING && 
          !processingIdsRef.current.has(s.id)
      );

      if (!nextSong) {
          // No work available right now
          activeWorkersRef.current = Math.max(0, activeWorkersRef.current - 1);
          // If all workers have exited, ensure state reflects stopped
          if (activeWorkersRef.current === 0) {
              setIsProcessing(false);
          }
          return;
      }

      // Lock the song immediately
      processingIdsRef.current.add(nextSong.id);
      
      // Update UI to DOWNLOADING
      updateSongStatus(nextSong.id, DownloadStatus.DOWNLOADING);

      try {
        const response = await fetch(nextSong.audioUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        
        const ext = nextSong.audioUrl.toLowerCase().endsWith('.wav') ? '.wav' : '.mp3';
        downloadBlob(blob, `${sanitizeFilename(nextSong.title)}${ext}`);
        
        updateSongStatus(nextSong.id, DownloadStatus.COMPLETED);
      } catch (err: any) {
        console.error(`Failed to download ${nextSong.title}`, err);
        updateSongStatus(nextSong.id, DownloadStatus.ERROR, err.message || "Network Error");
      } finally {
        // Release lock
        processingIdsRef.current.delete(nextSong.id);
        
        // Continue worker thread
        // Use timeout to break recursion stack
        setTimeout(() => processNext(), 50);
      }
  }, [updateSongStatus]); 

  const triggerQueue = useCallback(() => {
      const current = activeWorkersRef.current;
      const needed = CONCURRENT_LIMIT - current;
      
      if (needed > 0) {
          for(let i=0; i<needed; i++) {
              activeWorkersRef.current++;
              processNext();
          }
      }
  }, [processNext]);

  // Watch for processing start
  useEffect(() => {
    if (isProcessing) {
        triggerQueue();
    }
  }, [isProcessing, triggerQueue]);

  // Stats derivation
  const stats: ProcessingStats = {
    total: songs.length,
    completed: songs.filter(s => s.status === DownloadStatus.COMPLETED).length,
    failed: songs.filter(s => s.status === DownloadStatus.ERROR).length,
    inProgress: songs.filter(s => s.status === DownloadStatus.DOWNLOADING || s.status === DownloadStatus.PENDING).length,
  };

  const progressPercentage = stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100);

  const startQueue = () => {
    // Reset any IDLE or ERROR items to PENDING so they get picked up
    songs.forEach(s => {
      if (s.status === DownloadStatus.IDLE || s.status === DownloadStatus.ERROR) {
        updateSongStatus(s.id, DownloadStatus.PENDING);
      }
    });
    setIsProcessing(true);
  };

  const stopQueue = () => {
    setIsProcessing(false);
  };

  return (
    <div className="sticky top-4 z-20 bg-zinc-900/90 backdrop-blur-md border border-zinc-700/50 rounded-xl p-4 shadow-2xl mb-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Progress Section */}
        <div className="flex-1 w-full">
          <div className="flex justify-between text-xs uppercase tracking-wider text-zinc-400 mb-2">
            <span>Progress ({stats.completed}/{stats.total})</span>
            <span>{progressPercentage}%</span>
          </div>
          <div className="h-3 bg-zinc-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-300 ease-out relative"
              style={{ width: `${progressPercentage}%` }}
            >
              {isProcessing && (
                <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]" />
              )}
            </div>
          </div>
          <div className="flex gap-4 mt-2 text-xs">
            {stats.failed > 0 && <span className="text-red-400 flex items-center gap-1"><X className="w-3 h-3"/> {stats.failed} Failed</span>}
            <span className="text-zinc-500">{stats.inProgress} Active</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {!isProcessing ? (
             <button
               onClick={startQueue}
               disabled={stats.total === 0 || stats.completed === stats.total}
               className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium shadow-lg shadow-emerald-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
             >
               <Download className="w-4 h-4" />
               {stats.completed > 0 && stats.completed < stats.total ? "Resume" : "Download All"}
             </button>
          ) : (
            <button
               onClick={stopQueue}
               className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-medium shadow-lg shadow-amber-900/20 transition-colors"
             >
               <Pause className="w-4 h-4" />
               Pause
             </button>
          )}

          <button
            onClick={onGenerateScript}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg font-medium border border-zinc-700 transition-colors"
            title="Export Options"
          >
            <CloudCog className="w-4 h-4" />
            <span className="hidden sm:inline">Export / Backup</span>
          </button>
          
          {stats.completed > 0 && (
             <button
             onClick={onClearCompleted}
             className="p-2 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-colors"
             title="Clear Completed"
           >
             <RefreshCw className="w-4 h-4" />
           </button>
          )}
        </div>
      </div>
    </div>
  );
};