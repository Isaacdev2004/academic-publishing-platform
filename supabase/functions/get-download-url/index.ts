import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const service = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { bucket, path, bookId, resourceType } = (await req.json()) as {
      bucket: string;
      path: string;
      bookId?: string;
      resourceType?: 'book' | 'article' | 'training';
    };

    if (!bucket || !path) return jsonResponse({ error: 'bucket and path required' }, 400);

    const { data: profile } = await service
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = profile?.role === 'admin';

    if (bucket === 'book-files' && bookId && !isAdmin) {
      const { data: purchase } = await service
        .from('order_items')
        .select('id, orders!inner(user_id, status)')
        .eq('book_id', bookId)
        .eq('orders.user_id', user.id)
        .in('orders.status', ['paid', 'delivered'])
        .maybeSingle();

      const { data: book } = await service
        .from('books')
        .select('author_id')
        .eq('id', bookId)
        .single();

      const isAuthor = book?.author_id === user.id;
      if (!purchase && !isAuthor) {
        return jsonResponse({ error: 'Purchase required to download this book' }, 403);
      }
    }

    if (bucket === 'public-assets' || bucket === 'training-files') {
      const { data } = service.storage.from(bucket).getPublicUrl(path);
      return jsonResponse({ url: data.publicUrl });
    }

    const { data: signed, error } = await service.storage
      .from(bucket)
      .createSignedUrl(path, 3600);

    if (error) throw error;
    return jsonResponse({ url: signed.signedUrl });
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Download failed' },
      400
    );
  }
});
