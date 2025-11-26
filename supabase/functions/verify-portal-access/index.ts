import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { token } = await req.json();

    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Access token is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for unrestricted access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify token and get project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select(`
        id,
        title,
        description,
        status,
        stage,
        due_date,
        created_at,
        updated_at
      `)
      .eq('access_token', token)
      .single();

    if (projectError || !project) {
      console.error('Project lookup failed:', projectError);
      return new Response(
        JSON.stringify({ error: 'Invalid access token' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update last accessed timestamp
    await supabase
      .from('projects')
      .update({ last_accessed_at: new Date().toISOString() })
      .eq('id', project.id);

    // Get messages for this project
    const { data: messages } = await supabase
      .from('messages')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: true });

    // Get feedback for this project
    const { data: feedback } = await supabase
      .from('feedback')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: false });

    // Get files for this project
    const { data: files } = await supabase
      .from('files')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: false });

    console.log('Portal access granted for project:', project.id);

    return new Response(
      JSON.stringify({
        project,
        messages: messages || [],
        feedback: feedback || [],
        files: files || [],
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in verify-portal-access:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});