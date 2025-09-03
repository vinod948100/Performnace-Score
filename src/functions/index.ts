/**
 * @fileoverview Cloud Functions for running scheduled Lighthouse tests.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
admin.initializeApp();
const db = admin.firestore();

// Helper to check if a schedule is due
const isScheduleDue = (schedule: admin.firestore.DocumentData, now: Date): boolean => {
  const { time, frequency, lastRun, timezone } = schedule;
  if (!time || !timezone) return false;

  const [scheduledHour, scheduledMinute] = time.split(':').map(Number);
  
  // Convert current time to the scheduled timezone
  const nowInTimezone = new Date(now.toLocaleString('en-US', { timeZone: timezone }));

  // Check if it's past the scheduled time of day in the timezone
  if (nowInTimezone.getHours() < scheduledHour || (nowInTimezone.getHours() === scheduledHour && nowInTimezone.getMinutes() < scheduledMinute)) {
    return false; // Not yet time today
  }

  const lastRunDate = new Date(lastRun);
  
  // Check based on frequency
  if (frequency === 'daily') {
    // Check if last run was more than 23 hours ago to prevent same-day re-runs
    const twentyThreeHoursAgo = new Date(now.getTime() - 23 * 60 * 60 * 1000);
    if (lastRunDate > twentyThreeHoursAgo) {
      return false;
    }
    return true;
  } else if (frequency === 'weekly') {
    // Check if last run was more than 6 days ago (run on the same day of week)
    const sixDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    if (lastRunDate > sixDaysAgo || nowInTimezone.getDay() !== new Date(lastRunDate.toLocaleString('en-US', { timeZone: timezone })).getDay()) {
      return false;
    }
    return true;
  } else if (frequency === 'monthly') {
    // Check if last run was in a previous month
    const lastRunInTimezone = new Date(lastRunDate.toLocaleString('en-US', { timeZone: timezone }));
    if (lastRunInTimezone.getMonth() === nowInTimezone.getMonth() && lastRunInTimezone.getFullYear() === nowInTimezone.getFullYear()) {
      return false;
    }
    return true;
  }
  
  // Default: unsupported frequency
  return false;
};

export const scheduledTestRunner = functions.runWith({
  timeoutSeconds: 540, // 9 minutes, max for reliability
  memory: '1GB'
}).pubsub.schedule('every 5 minutes').onRun(async (context) => {
  console.log('Checking for scheduled tests to run...');
  const schedulesRef = db.collection('schedules');
  const schedulesSnapshot = await schedulesRef.get();
  if (schedulesSnapshot.empty) {
    console.log("No schedules found in the database.");
    return null;
  }
  const now = new Date();
  for (const doc of schedulesSnapshot.docs) {
    const schedule = doc.data();
    const siteKey = schedule.site;
    console.log(`Checking schedule for site: ${siteKey} scheduled at ${schedule.time} ${schedule.timezone}.`);
    if (isScheduleDue(schedule, now)) {
      console.log(`Time match for ${siteKey}. Triggering tests via API call.`);
      try {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL;
        if (!appUrl) {
            console.error('FATAL: NEXT_PUBLIC_APP_URL environment variable is not set. Cannot trigger scheduled run.');
            continue; // Skip this schedule if the URL isn't set
        }
        const functionSecret = process.env.FUNCTION_SECRET;
        if (!functionSecret) {
            console.error('FATAL: FUNCTION_SECRET environment variable is not set. Cannot make secure call to API.');
            continue; // Skip this schedule if the secret isn't set
        }
        // Trigger the test run by calling the dedicated API endpoint
        const response = await fetch(`${appUrl}/api/trigger-scheduled-run`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${functionSecret}`
            },
            body: JSON.stringify({ siteKey }),
        });
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Error triggering scheduled run for ${siteKey}. API responded with status: ${response.status}. Body: ${errorText}`);
        } else {
            const result = await response.json();
            console.log(`Successfully triggered run for ${siteKey}. API Message: ${result.message}`);
            // IMPORTANT: Update lastRun timestamp to prevent re-running immediately
            await schedulesRef.doc(siteKey).update({ lastRun: now.toISOString() });
            console.log(`Updated lastRun timestamp for ${siteKey} to ${now.toISOString()}`);
        }
      } catch (error) {
        console.error(`Error in scheduled run for ${siteKey}:`, error);
      }
    }
  }
  return null;
});