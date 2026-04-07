export interface LyricLine {
  time: number;
  text: string;
}

export const fetchLyrics = async (title: string, artist: string): Promise<LyricLine[] | null> => {
  try {
    const query = encodeURIComponent(`${title} ${artist}`);
    const response = await fetch(`https://lrclib.net/api/search?q=${query}`);
    const data = await response.json();

    if (data && data.length > 0) {
      // Find the best match that actually has synced lyrics
      const match = data.find((track: any) => track.syncedLyrics);
      if (match && match.syncedLyrics) {
        return parseLRC(match.syncedLyrics);
      }
    }
    return null;
  } catch (error) {
    console.error('Error fetching lyrics:', error);
    return null;
  }
};

const parseLRC = (lrcString: string): LyricLine[] => {
  const lines = lrcString.split('\n');
  const parsedLyrics: LyricLine[] = [];
  const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2})\]/;

  lines.forEach((line) => {
    const match = timeRegex.exec(line);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const milliseconds = parseInt(match[3], 10);
      const timeInSeconds = minutes * 60 + seconds + milliseconds / 100;
      const text = line.replace(timeRegex, '').trim();
      
      if (text) {
        parsedLyrics.push({
          time: timeInSeconds,
          text
        });
      }
    }
  });

  return parsedLyrics;
};
