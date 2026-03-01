import { createClient } from '@supabase/supabase-js'
import prompts from '../data/prompts.json'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function seed() {
  console.log(`Seeding ${prompts.length} prompts...`)

  const { error } = await supabase
    .from('prompt_runs')
    .insert(prompts)

  if (error) {
    console.error('Seed failed:', error.message)
    process.exit(1)
  }

  console.log('Seeded successfully!')
  process.exit(0)
}

seed()