const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

async function resolveChannelId(input: string): Promise<string | null> {
  // Already a channel ID
  if (input.startsWith('UC') && input.length > 20) {
    return input;
  }

  // Handle format: @OberonProject or https://www.youtube.com/@OberonProject
  let handle = input;
  if (handle.includes('youtube.com/')) {
    const match = handle.match(/@([^/?\s]+)/);
    if (match) handle = `@${match[1]}`;
  }
  if (!handle.startsWith('@')) handle = `@${handle}`;

  try {
    // Fetch the channel page to extract channel ID
    const response = await fetch(`https://www.youtube.com/${handle}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    const html = await response.text();

    // Look for channel ID in meta tags or page source
    const patterns = [
      /\"externalId\":\"(UC[^\"]+)\"/,
      /channel_id=(UC[^&\"]+)/,
      /\"channelId\":\"(UC[^\"]+)\"/,
      /<meta\s+itemprop="channelId"\s+content="(UC[^"]+)"/,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) return match[1];
    }
  } catch (err) {
    console.error('Error resolving handle:', err);
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { channelId } = await req.json();

    if (!channelId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Channel ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const resolvedId = await resolveChannelId(channelId);
    if (!resolvedId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Could not resolve channel ID' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${resolvedId}`;
    const response = await fetch(feedUrl);

    if (!response.ok) {
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to fetch YouTube feed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const xml = await response.text();

    const entries: any[] = [];
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;

    while ((match = entryRegex.exec(xml)) !== null && entries.length < 6) {
      const entry = match[1];
      const videoId = entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/)?.[1] || '';
      const title = entry.match(/<title>(.*?)<\/title>/)?.[1] || '';
      const published = entry.match(/<published>(.*?)<\/published>/)?.[1] || '';
      const thumbnail = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;

      entries.push({
        videoId,
        title: title.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
        published,
        thumbnail,
      });
    }

    return new Response(
      JSON.stringify({ success: true, videos: entries, channelId: resolvedId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Internal error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
