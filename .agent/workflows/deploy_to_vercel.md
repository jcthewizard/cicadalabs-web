---
description: Deploy the application to Vercel
---

1. Login to Vercel (if not already logged in)
   - Run `npx vercel login`
   - Follow the instructions in the terminal to authenticate.

2. Deploy the project
   - Run `npx vercel`
   - Follow the prompts:
     - Set up and deploy? [Y/n] -> Y
     - Which scope? -> Select your account/team
     - Link to existing project? [y/N] -> N (unless you already created one)
     - What’s your project’s name? -> (Accept default or type a name)
     - In which directory is your code located? -> ./ (Accept default)
     - Want to modify these settings? [y/N] -> N (usually defaults are fine for Next.js)

3. Production Deployment (Optional)
   - Once you are happy with the preview, deploy to production:
   - Run `npx vercel --prod`
