# Google-Cloud-App
A React/Vite finance single-page app that integrates Google OIDC authentication.

## Google sign-in setup

1. Open the Google Cloud Console.
2. Create or select an OAuth 2.0 Web application client.
3. Add your local origin, for example `http://localhost:3000`.
4. Copy the client ID and create a `.env.local` file in the project root with:

```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

5. Restart the Vite server after adding the environment variable.

The app uses Google Identity Services for the OIDC sign-in flow and fetches your profile data from Google’s `openidconnect.googleapis.com/v1/userinfo` endpoint.
