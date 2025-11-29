export interface SunoSong {
  id: string;
  title: string;
  audioUrl: string;
  imageUrl?: string;
  metadata?: string; // Tags, prompts, etc.
  createdAt?: string;
}

export enum DownloadStatus {
  IDLE = 'IDLE',
  PENDING = 'PENDING',
  DOWNLOADING = 'DOWNLOADING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface SongDownloadState extends SunoSong {
  status: DownloadStatus;
  progress: number; // 0 to 100
  errorMessage?: string;
  localBlobUrl?: string;
}

export interface ProcessingStats {
  total: number;
  completed: number;
  failed: number;
  inProgress: number;
}
