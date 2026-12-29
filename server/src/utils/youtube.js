const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts an 11-character YouTube video ID from any standard YouTube URL or raw ID.
 */
export function extractYoutubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const value = input.trim();

  if (YT_ID_REGEX.test(value)) return value;

  try {
    const normalized = value.startsWith('http') ? value : `https://${value}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && YT_ID_REGEX.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && YT_ID_REGEX.test(vParam)) return vParam;

      const parts = url.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => ['embed', 'shorts', 'live', 'v'].includes(p));
      if (markerIdx !== -1 && parts[markerIdx + 1] && YT_ID_REGEX.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    // Fall through to regex fallback
  }

  const fallback = value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
  return fallback ? fallback[1] : null;
}

export function getYoutubeThumbnails(youtubeId) {
  if (!youtubeId) return { thumbnail: '', backdrop: '' };
  return {
    thumbnail: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    backdrop: `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`,
    watchUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
    embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
  };
}

/**
 * Resolves metadata for a YouTube URL or ID via YouTube's public oEmbed endpoint.
 */
export async function resolveYoutubeUrl(input) {
  const youtubeId = extractYoutubeId(input);
  if (!youtubeId) {
    throw new Error('Invalid YouTube URL or video ID. Please provide a valid youtube.com or youtu.be link.');
  }

  const thumbs = getYoutubeThumbnails(youtubeId);
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(thumbs.watchUrl)}&format=json`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(oembedUrl, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      return {
        youtubeId,
        watchUrl: thumbs.watchUrl,
        embedUrl: thumbs.embedUrl,
        title: data.title || '',
        author: data.author_name || '',
        thumbnail: data.thumbnail_url || thumbs.thumbnail,
        backdrop: thumbs.backdrop,
        oembedVerified: true,
      };
    }
  } catch {
    // Return fallback thumbnails even if oEmbed times out
  } finally {
    clearTimeout(timer);
  }

  return {
    youtubeId,
    watchUrl: thumbs.watchUrl,
    embedUrl: thumbs.embedUrl,
    title: '',
    author: '',
    thumbnail: thumbs.thumbnail,
    backdrop: thumbs.backdrop,
    oembedVerified: false,
  };
}
