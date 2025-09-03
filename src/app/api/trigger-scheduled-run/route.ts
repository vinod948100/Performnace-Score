/**
 * @fileoverview API endpoint to be triggered by a Cloud Function to run scheduled tests.
 * This endpoint fetches all pages from a sitemap and runs Lighthouse tests for each one.
 */
import { NextResponse } from 'next/server';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { SiteKey } from '@/lib/types';
import { extractSitemapUrls } from '@/ai/flows/sitemap-flow';
import { runLighthouseTest } from '@/ai/flows/run-lighthouse-flow';

export async function POST(request: Request) {
  // 1. Authenticate the request to ensure it's coming from our Cloud Function
  const authHeader = request.headers.get('Authorization');
  const expectedSecret = `Bearer ${process.env.FUNCTION_SECRET}`;

  if (!authHeader || authHeader !== expectedSecret) {
    console.warn('Unauthorized attempt to trigger scheduled run.');
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  // Set a longer timeout for this serverless function, as it runs many tests.
  const longTimeoutRequest = request as any;
  if (longTimeoutRequest.setMaxDuration) {
    longTimeoutRequest.setMaxDuration(540); // 9 minutes, to match the cloud function timeout
  }

  try {
    const { siteKey }: { siteKey: SiteKey } = await request.json();
    if (!siteKey) {
      return NextResponse.json({ message: 'Missing siteKey in request body.' }, { status: 400 });
    }

    console.log(`Scheduled run TRIGGERED for site: ${siteKey}`);
    const pages = await extractSitemapUrls(siteKey);
    console.log(`Found ${pages.length} pages for ${siteKey} to test.`);
    
    if (pages.length === 0) {
      return NextResponse.json({ message: `No pages found for site ${siteKey}. Ending run.` });
    }
    
    // Run tests in parallel with a concurrency limit to avoid overwhelming the API
    const concurrency = 5;
    let successCount = 0;
    let failureCount = 0;

    for (let i = 0; i < pages.length; i += concurrency) {
        const batch = pages.slice(i, i + concurrency);
        console.log(`Processing batch of ${batch.length} pages...`);
        const promises = batch.map(async (page) => {
            try {
                console.log(`Running scheduled test for: ${page.url}`);
                const lighthouseData = await runLighthouseTest({ url: page.url });
                
                if (lighthouseData) {
                    const performanceData = {
                      reportPath: page.reportPath,
                      url: page.url,
                      application: page.applicationId,
                      lastUpdated: new Date().toISOString(),
                      timestamp: new Date().toISOString(),
                      ...lighthouseData,
                    };
                    await addDoc(collection(db, 'performance-reports'), performanceData);
                    console.log(`Successfully saved scheduled report for ${page.url}`);
                    successCount++;
                } else {
                    console.error(`Scheduled Lighthouse test returned no data for ${page.url}, skipping save.`);
                    failureCount++;
                }
            } catch (pageError) {
                console.error(`An error occurred while processing page ${page.url} for site ${siteKey}`, pageError);
                failureCount++;
            }
        });
        await Promise.all(promises);
    }

    const summaryMessage = `Scheduled run for ${siteKey} completed. Successful tests: ${successCount}, Failed tests: ${failureCount}.`;
    console.log(summaryMessage);
    return NextResponse.json({ message: summaryMessage });

  } catch (error: any) {
    console.error(`API Error in trigger-scheduled-run:`, error);
    return NextResponse.json({ message: error.message || 'An unknown internal server error occurred.' }, { status: 500 });
  }
}
