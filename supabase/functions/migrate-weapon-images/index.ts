import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { weapons } = await req.json();

    if (!weapons || !Array.isArray(weapons) || weapons.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No weapons provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${weapons.length} weapons for image migration`);

    const results: { id: string; success: boolean; newUrl?: string; error?: string }[] = [];

    for (const weapon of weapons) {
      try {
        const { id, image_url, name } = weapon;

        if (!image_url) {
          results.push({ id, success: false, error: 'No image URL' });
          continue;
        }

        // Skip if already local (contains supabase storage URL)
        if (image_url.includes(supabaseUrl)) {
          results.push({ id, success: true, newUrl: image_url });
          continue;
        }

        console.log(`Downloading image for: ${name}`);

        // Download the image from external URL
        const imageResponse = await fetch(image_url);
        
        if (!imageResponse.ok) {
          console.error(`Failed to fetch image for ${name}: ${imageResponse.status}`);
          results.push({ id, success: false, error: `HTTP ${imageResponse.status}` });
          continue;
        }

        const contentType = imageResponse.headers.get('content-type') || 'image/png';
        const imageBlob = await imageResponse.blob();
        const imageBuffer = await imageBlob.arrayBuffer();

        // Generate unique filename
        const extension = contentType.includes('jpeg') || contentType.includes('jpg') ? 'jpg' : 
                         contentType.includes('gif') ? 'gif' : 
                         contentType.includes('webp') ? 'webp' : 'png';
        const fileName = `weapons/${id}.${extension}`;

        console.log(`Uploading ${fileName} (${imageBuffer.byteLength} bytes)`);

        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('site-assets')
          .upload(fileName, imageBuffer, {
            contentType,
            upsert: true
          });

        if (uploadError) {
          console.error(`Upload error for ${name}:`, uploadError);
          results.push({ id, success: false, error: uploadError.message });
          continue;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('site-assets')
          .getPublicUrl(fileName);

        const newUrl = urlData.publicUrl;

        // Update weapon in database
        const { error: updateError } = await supabase
          .from('weapons')
          .update({ 
            image_url: newUrl, 
            updated_at: new Date().toISOString() 
          })
          .eq('id', id);

        if (updateError) {
          console.error(`Database update error for ${name}:`, updateError);
          results.push({ id, success: false, error: updateError.message });
          continue;
        }

        console.log(`Successfully migrated: ${name}`);
        results.push({ id, success: true, newUrl });

      } catch (error) {
        console.error(`Error processing weapon ${weapon.id}:`, error);
        results.push({ 
          id: weapon.id, 
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    console.log(`Migration complete: ${successful} successful, ${failed} failed`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        results,
        summary: { successful, failed, total: weapons.length }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in migrate-weapon-images:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
