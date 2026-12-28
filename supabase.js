
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "rxhlhxvoluweuqumkdmu";
const SUPABASE_KEY = "sb_publishable_YZrF_eA3mZjMbZ_bFza4sg_4mgbyVuy                    ";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
