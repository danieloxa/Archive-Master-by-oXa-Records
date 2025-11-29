import React from 'react';
import { SongDownloadState, DownloadStatus } from '../types';
import { Play, Download, Check, AlertTriangle, Music, Loader2 } from 'lucide-react';

interface SongCardProps {
  song: SongDownloadState;
  onRetry: (id: string) => void;
}

export const SongCard: React.FC<SongCardProps> = ({ song, onRetry }) => {
  const getStatusColor = () => {
    switch (song.status) {
      case DownloadStatus.COMPLETED: return 'border-emerald-500/50 bg-emerald-950/10';
      case DownloadStatus.ERROR: return 'border-red-500/50 bg-red-950/10';
      case DownloadStatus.DOWNLOADING: return 'border-rose-500/50 bg-zinc-800';
      default: return 'border-zinc-800 hover:border-zinc-700 bg-zinc-900';
    }
  };

  return (
    <div className={`
      relative group flex flex-col p-4 rounded-xl border transition-all duration-300
      ${getStatusColor()}
    `}>
      <div className="flex gap-4 items-start">
        {/* Thumbnail / Icon */}
        <div className="w-16 h-16 rounded-lg bg-zinc-950 flex-shrink-0 overflow-hidden relative border border-zinc-800">
          {song.imageUrl ? (
            <img src={song.imageUrl} alt={song.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-700">
              <Music className="w-6 h-6" />
            </div>
          )}
          
          {/* Status Overlay Icon */}
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            {song.status === DownloadStatus.DOWNLOADING ? (
                 <Loader2 className="w-6 h-6 text-white animate-spin" />
            ) : song.status === DownloadStatus.COMPLETED ? (
                 <Check className="w-6 h-6 text-emerald-400" />
            ) : song.status === DownloadStatus.ERROR ? (
                 <AlertTriangle className="w-6 h-6 text-red-400" />
            ) : (
                <Play className="w-6 h-6 text-white fill-white" />
            )}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-zinc-100 truncate pr-6" title={song.title}>
            {song.title}
          </h3>
          <p className="text-xs text-zinc-500 mt-1 truncate font-mono">
            {new URL(song.audioUrl).pathname.split('/').pop()}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {song.metadata && (
               <span className="text-[10px] uppercase tracking-wider bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full truncate max-w-[120px]">
                 {song.metadata}
               </span>
            )}
            {song.status === DownloadStatus.ERROR && (
                <span className="text-xs text-red-400 truncate max-w-[150px]">
                    {song.errorMessage}
                </span>
            )}
             {song.status === DownloadStatus.COMPLETED && (
                <span className="text-xs text-emerald-500 font-medium">Saved</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="absolute top-4 right-4">
        {song.status === DownloadStatus.ERROR && (
           <button 
             onClick={() => onRetry(song.id)}
             className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-full text-zinc-300 transition-colors"
             title="Retry"
           >
             <AlertTriangle className="w-4 h-4" />
           </button>
        )}
      </div>
    </div>
  );
};
