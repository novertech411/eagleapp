# Eagle Eye Mobile

Expo (React Native) app for clinicians: sign in, register a patient, capture retinal images,
and see the AI screening result. It uses the same Supabase project and accounts as the web app.

```
[Phone] ──Supabase (auth, patients, examinations, retinal-images bucket)
   └──POST /api/analyze (Bearer token)──> [Next.js web app] ──> [Inference server]
```

The phone never calls the inference server directly. It uploads images to Supabase, then asks the
web app's `/api/analyze` route to run the analysis, so the claim/lock logic and saved results are
the same as on the web. Sign-off and the PDF report stay on the web app.

## Run it

Requires Node 20+ (`nvm use 22`).

```bash
npm install
cp .env.example .env.local   # then fill in the values
npx expo start               # scan the QR code with Expo Go
```

For local development, run the web app so the phone can reach it:
`cd ../eagle-eye && pnpm dev -H 0.0.0.0`, and set `EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:3000/login`.

## Layout

```
src/app/            Screens (Expo Router)
  _layout.tsx       Session provider + signed-in / signed-out route guards
  login.tsx         Email + password sign-in
  index.tsx         Recent examinations
  new.tsx           Patient details, disease, capture right/left eye, consent, submit
  results/[id].tsx  Runs/polls the analysis and shows the result
src/lib/
  supabase.ts       Supabase client (session stored with expo-sqlite localStorage)
  examinations.ts   Creates patient + examination, uploads images, lists/loads examinations
  api.ts            Calls the web app's /api/analyze with the user's access token
  images.ts         Camera/gallery capture, resized and re-encoded as JPEG (strips EXIF/GPS)
  types.ts          Copied from the web app's lib/supabase/types.ts and lib/ai-result.ts
```

## Checks

```bash
npm run typecheck
npx expo-doctor
```

## Release

Run these commands from the mobile app directory using Node 22.

```bash
./scripts/push-to-github.sh
./scripts/build-apk.sh https://app.example.com/login
```

Replace the example URL with the public HTTPS URL of the deployed Next.js app, including
`/login`. Testers' phones cannot reach your laptop's LAN address, and Android release
builds block plain HTTP.

Deploy the Next.js web app and inference server publicly for scan analysis. The phone
calls the web app, which calls the inference server. Sign-in and the report list only
need Supabase. Use the public Supabase URL and anon key in `.env.local` for the APK build.
Keep server secrets out of that file.

iOS distribution is out of scope and requires a paid Apple Developer account.
