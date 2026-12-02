const dotenv = require('dotenv');

// Load .env.local first (populated by `neon deploy` / `neon env pull` when .env does not exist),
// then fall back to .env for any remaining variables. Existing process.env values always take precedence.
dotenv.config({ path: '.env.local' });
dotenv.config();
