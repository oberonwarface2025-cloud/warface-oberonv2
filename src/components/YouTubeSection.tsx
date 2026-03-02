import { useState, useEffect } from "react";
import { Youtube, Play, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

interface Video {
  videoId: string;
  title: string;
  published: string;
  thumbnail: string;
}

const YouTubeSection = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [channelId, setChannelId] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChannelAndVideos = async () => {
      // Get channel ID from settings
      const { data: settings } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "youtube_channel_id")
        .single();

      if (!settings?.value) {
        setLoading(false);
        return;
      }

      setChannelId(settings.value);

      try {
        const { data, error } = await supabase.functions.invoke("fetch-youtube-videos", {
          body: { channelId: settings.value },
        });

        if (data?.success && data.videos) {
          setVideos(data.videos);
        }
      } catch (err) {
        console.error("Error fetching YouTube videos:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchChannelAndVideos();
  }, []);

  if (loading || videos.length === 0) return null;

  return (
    <section className="py-16 bg-card/30 border-y border-border/30">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold flex items-center gap-3">
            <Youtube className="w-6 h-6 text-red-500" />
            Últimos Vídeos
          </h2>
          {channelId && (
            <a
              href={`https://www.youtube.com/channel/${channelId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-red-500 text-sm font-semibold flex items-center gap-1 hover:gap-2 transition-all"
            >
              Ver canal <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.slice(0, 6).map((video) => (
            <Card
              key={video.videoId}
              className="overflow-hidden group cursor-pointer border-border/50 hover:border-red-500/50 transition-all"
              onClick={() => setSelectedVideo(video.videoId)}
            >
              <div className="relative aspect-video bg-muted">
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center">
                    <Play className="w-7 h-7 text-white fill-white ml-1" />
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-red-500 transition-colors">
                  {video.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-2">
                  {new Date(video.published).toLocaleDateString("pt-BR")}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Video Player Modal */}
      <Dialog open={!!selectedVideo} onOpenChange={() => setSelectedVideo(null)}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-background border-red-500/30">
          <DialogTitle className="sr-only">Vídeo do YouTube</DialogTitle>
          <div className="relative aspect-video">
            {selectedVideo && (
              <iframe
                src={`https://www.youtube.com/embed/${selectedVideo}?autoplay=1`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default YouTubeSection;
