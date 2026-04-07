const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');

const app = express();
app.use(cors());
app.use(express.json());

// Simple in-memory cache — YouTube signed URLs expire in ~6 hours
const cache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function getCached(videoId) {
  const entry = cache.get(videoId);
  if (entry && Date.now() - entry.ts < CACHE_TTL_MS) {
    console.log(`[cache hit] ${videoId}`);
    return entry.url;
  }
  return null;
}

function setCached(videoId, url) {
  cache.set(videoId, { url, ts: Date.now() });
}

// Helper to retrieve the raw URL
const getAudioUrl = (videoId) => {
  return new Promise((resolve, reject) => {
    const cached = getCached(videoId);
    if (cached) return resolve(cached);

    const cmd = `python -m yt_dlp -f 140 --get-url "https://www.youtube.com/watch?v=${videoId}"`;
    require('child_process').exec(cmd, { timeout: 20000 }, (err, stdout) => {
      if (err) return reject(err);
      const audioUrl = stdout.trim().split('\n').find(line => line.startsWith('http'));
      if (!audioUrl) return reject(new Error('No URL returned'));
      setCached(videoId, audioUrl);
      resolve(audioUrl);
    });
  });
};

// GET /api/audio/:videoId — Returns the custom stream proxy URL instead of raw Google URL
app.get('/api/audio/:videoId', (req, res) => {
  const { videoId } = req.params;
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return res.status(400).json({ error: 'Invalid video ID' });
  }
  // Instruct frontend to use our local streaming proxy to prevent YouTube throttling Mobile IPs!
  const audioUrl = `http://${req.headers.host}/api/stream/${videoId}`;
  res.json({ audioUrl });
});

const fetch = require('node-fetch');

// GET /api/stream/:videoId — Seamlessly acts as a Reverse Proxy with perfect HTTP Byte Range support
app.get('/api/stream/:videoId', async (req, res) => {
  const { videoId } = req.params;

  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return res.status(400).send('Invalid video ID');
  }

  try {
    const rawUrl = await getAudioUrl(videoId);
    
    // Pass along the range header iOS explicitly demands
    const headers = { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0' };
    if (req.headers.range) {
      headers['Range'] = req.headers.range;
    }

    const response = await fetch(rawUrl, { headers });

    // iOS crucially needs exact Headers mapping (Content-Length, Content-Range, Content-Type, Accept-Ranges)
    res.status(response.status);
    
    const forwardHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges'];
    forwardHeaders.forEach(h => {
      if (response.headers.has(h)) {
        res.setHeader(h, response.headers.get(h));
      }
    });

    response.body.pipe(res);

    req.on('close', () => {
      // Cleanly destroys socket if mobile client skips song
      if (typeof response.body.destroy === 'function') response.body.destroy();
    });

  } catch (error) {
    console.error(`[Stream Error]`, error);
    if (!res.headersSent) res.status(500).send('Streaming error');
  }
});

// GET /api/youtube/* — Secure Reverse Proxy for YouTube Data API to bypass Web CORS and Referrer Blocks
app.get('/api/youtube/*', async (req, res) => {
  const path = req.params[0];
  const queryString = new URLSearchParams(req.query).toString();
  const url = `https://www.googleapis.com/youtube/v3/${path}?${queryString}`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('YouTube Proxy Error:', error);
    res.status(500).json({ error: error.message });
  }
});

const ytSearch = require('yt-search');

app.get('/api/search', async (req, res) => {
  try {
    const query = req.query.q;
    const r = await ytSearch(query);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/playlist/:playlistId', async (req, res) => {
  try {
    const list = await ytSearch({ listId: req.params.playlistId });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 5000;
// Listen on all interfaces so the phone can reach it over LAN
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\nSoundStream backend running on http://0.0.0.0:${PORT}`);
  console.log(`From your phone use: http://10.0.0.207:${PORT}`);
  console.log(`Health check: http://10.0.0.207:${PORT}/health\n`);
});
