import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function sha256(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { electionId } = await req.json();

    if (!electionId) {
      return new Response(
        JSON.stringify({ error: "electionId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseClient = await createClient(supabaseUrl, supabaseKey);

    const { data: blocks, error } = await supabaseClient
      .from("blockchain_blocks")
      .select("*")
      .eq("election_id", electionId)
      .order("block_index", { ascending: true });

    if (error) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!blocks || blocks.length === 0) {
      return new Response(
        JSON.stringify({ valid: true, details: [], message: "No blocks found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const details: { blockIndex: number; status: "valid" | "invalid"; reason?: string }[] = [];

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];

      if (i === 0) {
        // Genesis block validation
        const expectedHash = await sha256(`${electionId}0genesis`);
        if (block.current_hash !== expectedHash) {
          details.push({ blockIndex: block.block_index, status: "invalid", reason: "Genesis hash mismatch" });
        } else {
          details.push({ blockIndex: block.block_index, status: "valid" });
        }
        continue;
      }

      // Check previous hash link
      if (block.previous_hash !== blocks[i - 1].current_hash) {
        details.push({
          blockIndex: block.block_index,
          status: "invalid",
          reason: "Previous hash mismatch - chain broken",
        });
        continue;
      }

      // Recompute hash
      const dataStr = JSON.stringify({
        election_id: block.election_id,
        vote_id: block.vote_id,
        block_index: block.block_index,
        timestamp: block.timestamp,
        previous_hash: block.previous_hash,
        block_data: block.block_data,
      });
      const computedHash = await sha256(dataStr);

      if (computedHash !== block.current_hash) {
        details.push({
          blockIndex: block.block_index,
          status: "invalid",
          reason: "Hash mismatch - block modified",
        });
      } else {
        details.push({ blockIndex: block.block_index, status: "valid" });
      }
    }

    const valid = details.every((d) => d.status === "valid");

    return new Response(
      JSON.stringify({ valid, details, totalBlocks: blocks.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function createClient(url: string, key: string) {
  const { createClient } = await import("npm:@supabase/supabase-js@2");
  return createClient(url, key);
}
