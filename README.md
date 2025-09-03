# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Running Lighthouse Tests

This application uses the Google PageSpeed Insights API to run Lighthouse tests. To use it, you must obtain a free API key from the [Google Cloud Console](https://console.cloud.google.com/apis/credentials) and add it to the `.env` file as `PAGESPEED_API_KEY`.

## Scheduled Tests Configuration

The application uses a Cloud Function to trigger scheduled tests. For this to work, you must configure two environment variables in the `.env` file:

1.  `FUNCTION_SECRET`: This is a secure password that you create yourself. It prevents outsiders from being able to trigger your tests. It should be a long, random, and unpredictable string. You can use a password generator or run a command like `openssl rand -base64 32` in your terminal to create a strong secret. **Important**: You must use the full output of this command, including any special characters like `/` or `=`, as your secret.

2.  `NEXT_PUBLIC_APP_URL`: This is the publicly accessible URL of your deployed Next.js application. After you deploy your app to Firebase App Hosting, you will get a default URL like `https://your-project-id.web.app` or `https://your-app-name.apphosting.dev`. This is the URL you should use here. The Cloud Function needs this URL to call back into your application to run the tests.

**Important**: After setting these values in your `.env` file for local testing, you must also set them as environment variables for your deployed Cloud Function in the Google Cloud Console. This ensures the deployed function can also access them.
