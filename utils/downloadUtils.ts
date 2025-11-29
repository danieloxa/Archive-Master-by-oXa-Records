export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const sanitizeFilename = (name: string): string => {
  return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
};

export const generateCurlScript = (songs: { title: string; audioUrl: string }[]): string => {
  let script = "#!/bin/bash\n# Suno Bulk Download Script\n\nmkdir -p suno_downloads\ncd suno_downloads\n\n";
  songs.forEach((song) => {
    const filename = `${sanitizeFilename(song.title)}.mp3`;
    script += `echo "Downloading ${song.title}..."\n`;
    script += `curl -L "${song.audioUrl}" -o "${filename}"\n`;
  });
  script += `\necho "All downloads complete!"`;
  return script;
};

export const generateColabNotebook = (songs: { title: string; audioUrl: string; metadata?: string }[]): string => {
  const songDataStr = JSON.stringify(songs.map(s => ({
    title: sanitizeFilename(s.title),
    url: s.audioUrl,
    tags: s.metadata || ""
  })), null, 2);

  const notebook = {
    "cells": [
      {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
          "# 🎵 Suno to Google Drive Backup\n",
          "Run this notebook to save your Suno tracks directly to Google Drive.\n",
          "This runs on Google's cloud servers, saving your local bandwidth."
        ]
      },
      {
        "cell_type": "code",
        "execution_count": null,
        "metadata": {},
        "outputs": [],
        "source": [
          "# 1. Mount Google Drive\n",
          "from google.colab import drive\n",
          "drive.mount('/content/drive')\n",
          "\n",
          "import os\n",
          "import requests\n",
          "from concurrent.futures import ThreadPoolExecutor\n",
          "from tqdm.notebook import tqdm\n",
          "\n",
          "# CONFIGURATION\n",
          "DEST_FOLDER = \"/content/drive/MyDrive/Suno_Backup\"\n",
          "os.makedirs(DEST_FOLDER, exist_ok=True)\n",
          "print(f\"✅ Saving to: {DEST_FOLDER}\")"
        ]
      },
      {
        "cell_type": "code",
        "execution_count": null,
        "metadata": {},
        "outputs": [],
        "source": [
          "# 2. Load Song Data\n",
          `songs = ${songDataStr}\n`,
          "\n",
          "print(f\"Loaded {len(songs)} songs to process.\")"
        ]
      },
      {
        "cell_type": "code",
        "execution_count": null,
        "metadata": {},
        "outputs": [],
        "source": [
          "# 3. Download Runner\n",
          "def download_song(song):\n",
          "    try:\n",
          "        ext = \".wav\" if song['url'].lower().endswith('.wav') else \".mp3\"\n",
          "        filename = f\"{song['title']}{ext}\"\n",
          "        path = os.path.join(DEST_FOLDER, filename)\n",
          "        \n",
          "        if os.path.exists(path) and os.path.getsize(path) > 1000:\n",
          "            return \"Skipped (Exists)\"\n",
          "            \n",
          "        response = requests.get(song['url'], stream=True)\n",
          "        if response.status_code == 200:\n",
          "            with open(path, 'wb') as f:\n",
          "                for chunk in response.iter_content(1024):\n",
          "                    f.write(chunk)\n",
          "            return \"Downloaded\"\n",
          "        else:\n",
          "            return f\"Error {response.status_code}\"\n",
          "    except Exception as e:\n",
          "        return f\"Failed: {str(e)}\"\n",
          "\n",
          "# Run with 8 threads for speed\n",
          "results = []\n",
          "with ThreadPoolExecutor(max_workers=8) as executor:\n",
          "    list(tqdm(executor.map(download_song, songs), total=len(songs), unit=\"song\"))\n",
          "    \n",
          "print(\"🎉 Backup Complete! Check your Google Drive folder.\")"
        ]
      }
    ],
    "metadata": {
      "kernelspec": {
        "display_name": "Python 3",
        "language": "python",
        "name": "python3"
      },
      "language_info": {
        "codemirror_mode": {
          "name": "ipython",
          "version": 3
        },
        "file_extension": ".py",
        "mimetype": "text/x-python",
        "name": "python",
        "nbconvert_exporter": "python",
        "pygments_lexer": "ipython3",
        "version": "3.8.0"
      }
    },
    "nbformat": 4,
    "nbformat_minor": 4
  };

  return JSON.stringify(notebook, null, 2);
};