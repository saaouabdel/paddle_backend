Paddle webhook backend (simple)

Files:
- server.js         : Express app receiving Paddle webhooks and exposing /api/check-status
- package.json      : Node dependencies and start script
- vercel.json       : Vercel config (deploy as a Node server)
- .env.example      : Environment variable examples
- users.json        : Simple JSON file used for storage (created/updated automatically)

Important notes (please read)
1) Persistence on Vercel
   Vercel functions have an ephemeral filesystem — files written at runtime (like users.json) are not guaranteed to persist across deployments or cold starts.
   For reliable persistent storage use Render, Railway, Heroku, or a managed DB (Supabase, MongoDB Atlas, etc.).
   The code provided uses a JSON file for simple persistence and will work best on Render or a normal VPS. On Vercel it may appear to work but can lose data.

2) Quick start (Render recommended)
   - Create a Render (https://render.com) Web Service or use a small VPS.
   - Push this repo to GitHub.
   - In Render, create a new Web Service connected to the repo and set the build/start command to:
       npm install && npm start
   - Configure Paddle webhook URL to: https://<your-deploy>/api/webhook

3) Vercel deployment (ephemeral storage warning)
   - You can deploy to Vercel by uploading this project or connecting repo.
   - Add environment variables in Vercel dashboard if needed.
   - Deploy. Your endpoints will be at https://<your-project>.vercel.app/api/webhook and /api/check-status
   - Remember: file-based storage may not persist on Vercel. For production, use a DB.

4) Using with your Chrome extension
   - From extension, call:
       GET https://<your-deploy>/api/check-status?email=user@example.com
     If response { active: true } -> unlock pro features.
   - In Paddle dashboard, configure webhook URL to:
       https://<your-deploy>/api/webhook
     Subscribe to these events: subscription_created, subscription_payment_succeeded, subscription_cancelled, subscription_payment_failed

5) Replace placeholders / secure your webhook
   - For production, verify Paddle signatures or use a shared secret to ensure the webhook is genuine.
   - The code currently accepts webhooks and trusts email in the payload. This is simple but not cryptographically verified.
   - To verify signatures, add verification using Paddle public key (see Paddle docs).

If you'd like, I can also:
- Provide a version that uses a small hosted database (Supabase) so data persists reliably.
- Generate a GitHub repo and deploy to Render for you (requires account access).
